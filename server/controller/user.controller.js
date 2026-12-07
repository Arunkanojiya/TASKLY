import { User } from "../model/user.model.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { generateOtp, sendEmail } from "../utils/mail.js";
import { normalizeEmail, validateEmail } from "../utils/emailValidation.js";

const BCRYPT_SALT_ROUNDS = 10;
const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
const UNVERIFIED_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds between OTP requests
const OTP_RATE_WINDOW_MS = 60 * 60 * 1000; // 1 hour window
const OTP_MAX_REQUESTS_PER_WINDOW = 5;

const checkOtpRateLimit = (user, now = Date.now()) => {
  if (user.otpLastSentAt) {
    const elapsed = now - new Date(user.otpLastSentAt).getTime();
    if (elapsed < OTP_RESEND_COOLDOWN_MS) {
      const retryAfterSeconds = Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsed) / 1000);
      return {
        limited: true,
        retryAfterSeconds,
        message: `Please wait ${retryAfterSeconds}s before requesting another OTP.`,
      };
    }
  }

  if (user.otpWindowStart) {
    const windowElapsed = now - new Date(user.otpWindowStart).getTime();
    if (
      windowElapsed < OTP_RATE_WINDOW_MS &&
      (user.otpRequestCount || 0) >= OTP_MAX_REQUESTS_PER_WINDOW
    ) {
      const retryAfterSeconds = Math.ceil((OTP_RATE_WINDOW_MS - windowElapsed) / 1000);
      return {
        limited: true,
        retryAfterSeconds,
        message: "Too many OTP requests. Please try again later.",
      };
    }
  }

  return { limited: false };
};

const applyOtpState = async (user, now = Date.now()) => {
  const otp = generateOtp();
  const otpHash = await bcrypt.hash(otp, BCRYPT_SALT_ROUNDS);

  const windowStartMs = user.otpWindowStart ? new Date(user.otpWindowStart).getTime() : 0;
  const inActiveWindow = windowStartMs && now - windowStartMs < OTP_RATE_WINDOW_MS;

  user.otpHash = otpHash;
  user.otpExpiry = new Date(now + OTP_EXPIRY_MS);
  user.otpLastSentAt = new Date(now);
  user.otpWindowStart = inActiveWindow ? user.otpWindowStart : new Date(now);
  user.otpRequestCount = inActiveWindow ? (user.otpRequestCount || 0) + 1 : 1;

  return otp;
};

// ---------------------------
// SEND OTP DURING REGISTER
// ---------------------------
export const sendRegisterOtpController = async (req, res) => {
  try {
    const trimmedName = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const emailCheck = validateEmail(req.body.email);
    const normalizedEmail = emailCheck.email;
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!trimmedName || !normalizedEmail || !password) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }

    if (!emailCheck.isValid) {
      return res.status(400).json({ success: false, message: emailCheck.error });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long",
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });

    // CASE A: Account exists and is already verified
    if (existingUser && existingUser.isVerified) {
      return res.status(409).json({
        success: false,
        message: "Account already exists. Please login.",
      });
    }

    const now = Date.now();

    // CASE B: Account exists but is not yet verified -> issue fresh OTP & resend
    if (existingUser && !existingUser.isVerified) {
      const rateCheck = checkOtpRateLimit(existingUser, now);
      if (rateCheck.limited) {
        return res.status(429).json({
          success: false,
          rateLimited: true,
          retryAfterSeconds: rateCheck.retryAfterSeconds,
          message: rateCheck.message,
        });
      }

      existingUser.name = trimmedName;
      existingUser.password = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
      if (!existingUser.unverifiedExpiresAt) {
        existingUser.unverifiedExpiresAt = new Date(now + UNVERIFIED_TTL_MS);
      }

      const otp = await applyOtpState(existingUser, now);

      try {
        await sendEmail(normalizedEmail, "Verify Your Taskly Account", otp);
      } catch {
        return res.status(502).json({
          success: false,
          message: "Failed to send verification email. Please try again.",
        });
      }

      await existingUser.save();

      return res.status(200).json({
        success: true,
        status: "unverified_resent",
        message: "Your account is awaiting verification. A new OTP has been sent to your email.",
        userId: existingUser._id,
        email: existingUser.email,
        cooldownSeconds: Math.ceil(OTP_RESEND_COOLDOWN_MS / 1000),
      });
    }

    // CASE C: Brand-new unverified user
    const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
    const newUser = new User({
      name: trimmedName,
      email: normalizedEmail,
      password: hashedPassword,
      isVerified: false,
      unverifiedExpiresAt: new Date(now + UNVERIFIED_TTL_MS),
    });

    const otp = await applyOtpState(newUser, now);

    try {
      await newUser.save();
    } catch (saveError) {
      if (saveError.code === 11000) {
        return res.status(409).json({
          success: false,
          message: "An account with this email already exists. Please try again or login.",
        });
      }
      throw saveError;
    }

    try {
      await sendEmail(normalizedEmail, "Verify Your Taskly Account", otp);
    } catch {
      // Remove unverified record if initial email delivery failed so user isn't stuck
      await User.deleteOne({ _id: newUser._id }).catch(() => {});
      return res.status(502).json({
        success: false,
        message: "Failed to send verification email. Please try again.",
      });
    }

    return res.status(201).json({
      success: true,
      status: "otp_sent",
      message: "OTP sent successfully!",
      userId: newUser._id,
      email: newUser.email,
      cooldownSeconds: Math.ceil(OTP_RESEND_COOLDOWN_MS / 1000),
    });
  } catch (error) {
    console.error("Send Register OTP Error:", error.message);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ---------------------------
// VERIFY REGISTER OTP
// ---------------------------
export const verifyRegisterOtpController = async (req, res) => {
  try {
    const hasEmail = req.body.email !== undefined && req.body.email !== null && String(req.body.email).trim() !== "";
    const emailCheck = validateEmail(req.body.email);
    const normalizedEmail = emailCheck.email;
    const { userId } = req.body;
    const submittedOtp = typeof req.body.otp === "string" || typeof req.body.otp === "number"
      ? String(req.body.otp).trim()
      : "";

    if ((!normalizedEmail && !userId) || !submittedOtp) {
      return res.status(400).json({ success: false, message: "Email and OTP are required" });
    }

    if (hasEmail && !emailCheck.isValid) {
      return res.status(400).json({ success: false, message: emailCheck.error });
    }

    if (!/^\d{6}$/.test(submittedOtp)) {
      return res.status(400).json({ success: false, message: "Please enter a valid 6-digit OTP" });
    }

    const user = normalizedEmail
      ? await User.findOne({ email: normalizedEmail })
      : await User.findById(userId);

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (user.isVerified) {
      return res.status(400).json({
        success: false,
        message: "Account is already verified. Please login.",
      });
    }

    if (!user.otpHash || !user.otpExpiry) {
      return res.status(400).json({
        success: false,
        expired: true,
        message: "No active OTP found. Please request a new OTP.",
      });
    }

    if (new Date(user.otpExpiry).getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        expired: true,
        message: "OTP has expired. Please request a new OTP.",
      });
    }

    const isOtpValid = await bcrypt.compare(submittedOtp, user.otpHash);
    if (!isOtpValid) {
      return res.status(400).json({ success: false, message: "Invalid OTP" });
    }

    await User.findByIdAndUpdate(user._id, {
      $set: { isVerified: true },
      $unset: {
        otpHash: 1,
        otpExpiry: 1,
        otpLastSentAt: 1,
        otpRequestCount: 1,
        otpWindowStart: 1,
        unverifiedExpiresAt: 1,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Account verified successfully!",
      userId: user._id,
    });
  } catch (error) {
    console.error("Verify OTP Error:", error.message);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ---------------------------
// RESEND OTP (UNVERIFIED ONLY)
// ---------------------------
export const resendOtpController = async (req, res) => {
  try {
    const hasEmail = req.body.email !== undefined && req.body.email !== null && String(req.body.email).trim() !== "";
    const emailCheck = validateEmail(req.body.email);
    const normalizedEmail = emailCheck.email;
    const { userId } = req.body;

    if (!normalizedEmail && !userId) {
      return res.status(400).json({ success: false, message: "Email is required" });
    }

    if (hasEmail && !emailCheck.isValid) {
      return res.status(400).json({ success: false, message: emailCheck.error });
    }

    const user = normalizedEmail
      ? await User.findOne({ email: normalizedEmail })
      : await User.findById(userId);

    if (!user) {
      return res.status(404).json({ success: false, message: "Account not found" });
    }

    if (user.isVerified) {
      return res.status(400).json({
        success: false,
        message: "Account is already verified. Please login.",
      });
    }

    const now = Date.now();
    const rateCheck = checkOtpRateLimit(user, now);
    if (rateCheck.limited) {
      return res.status(429).json({
        success: false,
        rateLimited: true,
        retryAfterSeconds: rateCheck.retryAfterSeconds,
        message: rateCheck.message,
      });
    }

    const otp = await applyOtpState(user, now);

    try {
      await sendEmail(user.email, "Your New Taskly Verification OTP", otp);
    } catch {
      return res.status(502).json({
        success: false,
        message: "Failed to send verification email. Please try again.",
      });
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "A new OTP has been sent to your email.",
      cooldownSeconds: Math.ceil(OTP_RESEND_COOLDOWN_MS / 1000),
    });
  } catch (error) {
    console.error("Resend OTP Error:", error.message);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ---------------------------
// LOGIN
// ---------------------------
export const loginController = async (req, res) => {
  try {
    const emailCheck = validateEmail(req.body.email);
    const normalizedEmail = emailCheck.email;
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!normalizedEmail || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    if (!emailCheck.isValid) {
      return res.status(400).json({ success: false, message: emailCheck.error });
    }

    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (user.blocked) {
      return res.status(403).json({
        success: false,
        message: "Your account has been blocked by the admin.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: "Invalid credentials" });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        requiresVerification: true,
        userId: user._id,
        email: user.email,
        message: "Please verify your email first",
      });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error("Login Error:", error.message);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getCurrentUserController = async (req, res) => {
  try {
    const Id = req.user?.id;
    if (!Id) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const user = await User.findById(Id).select("_id name email role");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    return res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Get Current User Error:", error.message);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const updateProfileController = async (req, res) => {
  try {
    const trimmedName = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const emailCheck = validateEmail(req.body.email);
    const normalizedEmail = emailCheck.email;

    if (!trimmedName || !normalizedEmail) {
      return res.status(400).json({ success: false, message: "Name and email are required" });
    }

    if (!emailCheck.isValid) {
      return res.status(400).json({ success: false, message: emailCheck.error });
    }

    const exists = await User.findOne({ email: normalizedEmail, _id: { $ne: req.user.id } });
    if (exists) {
      return res.status(400).json({ success: false, message: "Email already in use" });
    }
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { name: trimmedName, email: normalizedEmail },
      { new: true }
    ).select("name email");
    return res.status(200).json({ success: true, message: "Profile updated", user });
  } catch {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const updatePasswordController = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword || newPassword.length < 8) {
      return res.status(400).json({ success: false, message: "Invalid details" });
    }
    const user = await User.findById(req.user.id).select("+password");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: "Old password is incorrect" });
    }
    user.password = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
    await user.save();
    return res.status(200).json({ success: true, message: "Password updated successfully" });
  } catch {
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};
