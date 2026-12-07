import React, { useState } from "react";
import { toast } from "react-toastify";
import { Mail, Lock, Eye, EyeOff, ArrowRight, Loader2 } from "lucide-react";
import OtpVerification from "./OtpVerification";
import AuthLayout from "./AuthLayout";
import { validateEmail } from "../utils/emailValidation";

const API_URL = "https://taskly-1i5r.onrender.com/api/users";

const Login = ({ onSubmit, onSwitchMode }) => {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [emailError, setEmailError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [otpRequired, setOtpRequired] = useState(false);
  const [userId, setUserId] = useState(null);
  const [otpEmail, setOtpEmail] = useState("");
  const [initialCooldown, setInitialCooldown] = useState(60);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    const emailCheck = validateEmail(formData.email);
    if (!emailCheck.isValid) {
      setEmailError(emailCheck.error);
      toast.error(emailCheck.error);
      return;
    }
    if (!formData.password) {
      toast.error("Password is required.");
      return;
    }

    setEmailError("");
    setLoading(true);

    const normalizedEmail = emailCheck.email;

    try {
      const res = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: normalizedEmail,
          password: formData.password,
        }),
      });
      const data = await res.json();

      // If user not verified → trigger OTP verification flow
      if (
        res.status === 403 &&
        (data.requiresVerification || data.message === "Please verify your email first")
      ) {
        const targetEmail = data.email || normalizedEmail;
        if (data.userId) setUserId(data.userId);
        setOtpEmail(targetEmail);

        const otpRes = await fetch(`${API_URL}/resend-otp`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: targetEmail, userId: data.userId }),
        });
        const otpData = await otpRes.json().catch(() => ({}));

        if (otpRes.ok) {
          toast.info("Please verify your email. A new OTP has been sent!");
          setInitialCooldown(otpData.cooldownSeconds || 60);
          setOtpRequired(true);
        } else if (otpRes.status === 429) {
          toast.info(
            otpData.message ||
              "Please verify your email using the OTP already sent to you."
          );
          setInitialCooldown(otpData.retryAfterSeconds || 60);
          setOtpRequired(true);
        } else {
          toast.error(otpData.message || "Could not send verification OTP.");
        }
        return;
      }

      if (!res.ok) {
        toast.error(data.message || "Login failed!");
        return;
      }

      if (data.success && data.token) {
        toast.success("Login successful!");
        onSubmit({ user: data.user, token: data.token });
      } else {
        toast.error(data.message || "Login failed!");
      }
    } catch {
      toast.error("Server error. Try again later.");
    } finally {
      setLoading(false);
    }
  };

  if (otpRequired) {
    return (
      <OtpVerification
        userId={userId}
        email={otpEmail || formData.email.trim().toLowerCase()}
        initialCooldown={initialCooldown}
        onBack={() => setOtpRequired(false)}
        onVerified={async () => {
          // Auto-login after OTP verification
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
              toast.success("Login successful!");
              onSubmit({ user: data.user, token: data.token });
            } else {
              toast.error(data.message || "Login failed after OTP");
            }
          } catch {
            toast.error("Server error after OTP");
          }
        }}
      />
    );
  }

  return (
    <AuthLayout mode="login" onSwitchMode={onSwitchMode}>
      <div className="space-y-1.5 text-center sm:text-left">
        <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
          Welcome back
        </h2>
        <p className="text-sm text-gray-500">
          Enter your credentials to access your Taskly dashboard.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="space-y-4">
          {/* Email Field */}
          <div className="space-y-1.5">
            <label
              htmlFor="login-email"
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
                id="login-email"
                type="email"
                name="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={handleChange}
                onBlur={handleEmailBlur}
                autoComplete="email"
                aria-invalid={Boolean(emailError)}
                className="w-full bg-transparent text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none"
                required
              />
            </div>
            {emailError && (
              <p role="alert" className="text-xs text-rose-600 font-medium">
                {emailError}
              </p>
            )}
          </div>

          {/* Password Field */}
          <div className="space-y-1.5">
            <label
              htmlFor="login-password"
              className="block text-xs font-semibold uppercase tracking-wider text-gray-600"
            >
              Password
            </label>
            <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl border border-purple-100 bg-purple-50/30 hover:bg-white hover:border-purple-200 focus-within:bg-white focus-within:border-purple-500 focus-within:ring-4 focus-within:ring-purple-500/10 transition-all duration-200">
              <Lock className="w-4 h-4 text-purple-500 shrink-0" />
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleChange}
                autoComplete="current-password"
                className="w-full bg-transparent text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none"
                required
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
              <span>Signing in...</span>
            </>
          ) : (
            <>
              <span>Sign In to Workspace</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </>
          )}
        </button>

        {/* Switch Mode Footer */}
        <p className="text-center text-sm text-gray-600 pt-1">
          New to Taskly?{" "}
          <button
            type="button"
            onClick={onSwitchMode}
            className="text-purple-600 font-semibold hover:text-fuchsia-600 hover:underline transition-colors cursor-pointer"
          >
            Create a free account
          </button>
        </p>
      </form>
    </AuthLayout>
  );
};

export default Login;
