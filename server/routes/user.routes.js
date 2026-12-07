import express from "express";
import {
  getCurrentUserController,
  loginController,
  resendOtpController,
  sendRegisterOtpController,
  updatePasswordController,
  updateProfileController,
  verifyRegisterOtpController,
} from "../controller/user.controller.js";
import { authMiddleware } from "../middleware/auth.js";

const router = express.Router();

// Lightweight IP-level rate limiter for OTP endpoints (no external dependency)
const otpIpBuckets = new Map();
const IP_WINDOW_MS = 15 * 60 * 1000;
const IP_MAX_OTP_REQUESTS = 20;

const otpIpRateLimiter = (req, res, next) => {
  const ip = req.ip || req.headers["x-forwarded-for"] || "unknown";
  const now = Date.now();
  if (otpIpBuckets.size > 1000) {
    for (const [key, val] of otpIpBuckets) {
      if (now - val.windowStart >= IP_WINDOW_MS) otpIpBuckets.delete(key);
    }
  }
  const entry = otpIpBuckets.get(ip);

  if (!entry || now - entry.windowStart >= IP_WINDOW_MS) {
    otpIpBuckets.set(ip, { windowStart: now, count: 1 });
    return next();
  }

  if (entry.count >= IP_MAX_OTP_REQUESTS) {
    const retryAfterSeconds = Math.ceil((IP_WINDOW_MS - (now - entry.windowStart)) / 1000);
    return res.status(429).json({
      success: false,
      rateLimited: true,
      retryAfterSeconds,
      message: "Too many OTP requests from this network. Please try again later.",
    });
  }

  entry.count += 1;
  return next();
};

// Public routes
router.post("/send-otp-register", otpIpRateLimiter, sendRegisterOtpController);
router.post("/verify-otp-register", verifyRegisterOtpController);
router.post("/resend-otp", otpIpRateLimiter, resendOtpController);
router.post("/send-otp", otpIpRateLimiter, resendOtpController);

router.post("/login", loginController);

// Protected routes
router.get("/me", authMiddleware, getCurrentUserController);
router.put("/profile", authMiddleware, updateProfileController);
router.put("/password", authMiddleware, updatePasswordController);

export default router;
