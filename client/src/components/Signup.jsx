import React, { useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  Check,
} from "lucide-react";
import OtpVerification from "./OtpVerification";
import AuthLayout from "./AuthLayout";
import { validateEmail } from "../utils/emailValidation";

const API_URL = "https://taskly-1i5r.onrender.com/api/users";

const getPasswordStrength = (password) => {
  const checks = {
    length: password.length >= 8,
    case: /[a-z]/.test(password) && /[A-Z]/.test(password),
    specialOrDigit: /[\d\W]/.test(password),
  };

  let score = 0;
  if (password.length > 0) score += 1;
  if (checks.length) score += 1;
  if (checks.case) score += 1;
  if (checks.specialOrDigit) score += 1;

  const meta = [
    { label: "", color: "bg-gray-200", text: "text-gray-400" },
    { label: "Weak", color: "bg-rose-500", text: "text-rose-600" },
    { label: "Fair", color: "bg-amber-500", text: "text-amber-600" },
    { label: "Good", color: "bg-purple-500", text: "text-purple-600" },
    { label: "Strong", color: "bg-emerald-500", text: "text-emerald-600" },
  ][score];

  return { score, checks, ...meta };
};

const Signup = ({ onSubmit, onSwitchMode }) => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [emailError, setEmailError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [otpRequired, setOtpRequired] = useState(false);
  const [userId, setUserId] = useState(null);
  const [otpEmail, setOtpEmail] = useState("");
  const [initialCooldown, setInitialCooldown] = useState(60);

  const strength = useMemo(
    () => getPasswordStrength(formData.password),
    [formData.password],
  );

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === "email" && emailError) {
      const check = validateEmail(value);
      setEmailError(check.isValid ? "" : check.error);
    }
  };

  const handleEmailBlur = () => {
    if (!formData.email.trim()) return;
    const check = validateEmail(formData.email);
    setEmailError(check.isValid ? "" : check.error);
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    if (!formData.name.trim()) {
      toast.error("Full name is required.");
      return;
    }

    const emailCheck = validateEmail(formData.email);
    if (!emailCheck.isValid) {
      setEmailError(emailCheck.error);
      toast.error(emailCheck.error);
      return;
    }

    if (formData.password.length < 6) {
      toast.error("Password must be at least 6 characters long.");
      return;
    }

    setEmailError("");
    setLoading(true);

    const normalizedEmail = emailCheck.email;

    try {
      const res = await fetch(`${API_URL}/send-otp-register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name.trim(),
          email: normalizedEmail,
          password: formData.password,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        if (data.status === "unverified_resent") {
          toast.info(
            data.message ||
              "Your account is awaiting verification. A new OTP has been sent to your email."
          );
        } else {
          toast.success(data.message || "OTP sent successfully!");
        }
        setUserId(data.userId);
        setOtpEmail(data.email || normalizedEmail);
        setInitialCooldown(data.cooldownSeconds || 60);
        setOtpRequired(true);
      } else {
        toast.error(data.message || "Signup failed!");
      }
    } catch (err) {
      console.error("Signup Error:", err);
      toast.error("Server error. Try again later.");
    } finally {
      setLoading(false);
    }
  };

  // Show OTP verification form if required
  if (otpRequired) {
    return (
      <OtpVerification
        userId={userId}
        email={otpEmail || formData.email.trim().toLowerCase()}
        initialCooldown={initialCooldown}
        onBack={() => setOtpRequired(false)}
        onVerified={async () => {
          // Obtain a real JWT token immediately after email verification
          try {
            const res = await fetch(`${API_URL}/login`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                email: otpEmail || formData.email.trim().toLowerCase(),
                password: formData.password,
              }),
            });
            const data = await res.json();
            if (res.ok && data.success && data.token) {
              toast.success("Account verified and signed in!");
              onSubmit({ user: data.user, token: data.token });
            } else {
              toast.info("Account verified! Please sign in.");
              onSwitchMode?.();
            }
          } catch {
            toast.info("Account verified! Please sign in.");
            onSwitchMode?.();
          }
        }}
      />
    );
  }

  return (
    <AuthLayout mode="signup" onSwitchMode={onSwitchMode}>
      <div className="space-y-1.5 text-center sm:text-left">
        <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
          Create your account
        </h2>
        <p className="text-sm text-gray-500">
          Set up your personal workspace in less than a minute.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="space-y-4">
          {/* Full Name Field */}
          <div className="space-y-1.5">
            <label
              htmlFor="signup-name"
              className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
            >
              Full Name
            </label>
            <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl border border-purple-100 bg-purple-50/30 hover:bg-white hover:border-purple-200 focus-within:bg-white focus-within:border-purple-500 focus-within:ring-4 focus-within:ring-purple-500/10 transition-all duration-200">
              <User className="w-4 h-4 text-purple-500 shrink-0" />
              <input
                id="signup-name"
                type="text"
                name="name"
                placeholder="Alex Morgan"
                value={formData.name}
                onChange={handleChange}
                className="w-full bg-transparent text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none"
                required
                autoComplete="name"
              />
            </div>
          </div>

          {/* Email Field */}
          <div className="space-y-1.5">
            <label
              htmlFor="signup-email"
              className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
            >
              Email Address
            </label>
            <div
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border bg-purple-50/30 hover:bg-white focus-within:bg-white focus-within:ring-4 transition-all duration-200 ${
                emailError
                  ? "border-rose-300 focus-within:border-rose-500 focus-within:ring-rose-500/10"
                  : "border-purple-100 hover:border-purple-200 focus-within:border-purple-500 focus-within:ring-purple-500/10"
              }`}
            >
              <Mail
                className={`w-4 h-4 shrink-0 ${
                  emailError ? "text-rose-500" : "text-purple-500"
                }`}
              />
              <input
                id="signup-email"
                type="email"
                name="email"
                placeholder="alex@example.com"
                value={formData.email}
                onChange={handleChange}
                onBlur={handleEmailBlur}
                aria-invalid={Boolean(emailError)}
                className="w-full bg-transparent text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none"
                required
                autoComplete="email"
              />
            </div>
            {emailError && (
              <p role="alert" className="text-xs text-rose-600 font-medium">
                {emailError}
              </p>
            )}
          </div>

          {/* Password Field + Live Strength Indicator */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="signup-password"
                className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
              >
                Password
              </label>
              {strength.label && (
                <span className={`text-xs font-semibold ${strength.text}`}>
                  {strength.label}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl border border-purple-100 bg-purple-50/30 hover:bg-white hover:border-purple-200 focus-within:bg-white focus-within:border-purple-500 focus-within:ring-4 focus-within:ring-purple-500/10 transition-all duration-200">
              <Lock className="w-4 h-4 text-purple-500 shrink-0" />
              <input
                id="signup-password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Create a strong password"
                value={formData.password}
                onChange={handleChange}
                className="w-full bg-transparent text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none"
                minLength={6}
                required
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="p-1 text-gray-400 hover:text-purple-600 transition-colors cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Strength Meter Bars & Helper Chips */}
            {formData.password.length > 0 && (
              <div className="space-y-2 pt-0.5">
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4].map((step) => (
                    <div
                      key={step}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        step <= strength.score ? strength.color : "bg-gray-200"
                      }`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { ok: strength.checks.length, text: "8+ characters" },
                    { ok: strength.checks.case, text: "Upper & lowercase" },
                    {
                      ok: strength.checks.specialOrDigit,
                      text: "Number or symbol",
                    },
                  ].map((item) => (
                    <span
                      key={item.text}
                      className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border transition-colors ${
                        item.ok
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-gray-50 text-gray-500 border-gray-200"
                      }`}
                    >
                      <Check
                        className={`w-3 h-3 ${
                          item.ok ? "text-emerald-600" : "text-gray-300"
                        }`}
                      />
                      {item.text}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-fuchsia-600 via-purple-600 to-indigo-600 text-white text-sm font-semibold shadow-lg shadow-purple-500/25 hover:shadow-xl hover:shadow-purple-500/35 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] disabled:opacity-60 disabled:pointer-events-none transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer group"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Sending verification code...</span>
            </>
          ) : (
            <>
              <span>Create Free Account</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </>
          )}
        </button>

        {/* Switch Mode Footer */}
        <p className="text-center text-sm text-gray-600 pt-1">
          Already have an account?{" "}
          <button
            type="button"
            onClick={onSwitchMode}
            className="text-purple-600 font-semibold hover:text-fuchsia-600 hover:underline transition-colors cursor-pointer"
          >
            Sign in instead
          </button>
        </p>
      </form>
    </AuthLayout>
  );
};

export default Signup;
