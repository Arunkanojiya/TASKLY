import React, { useRef, useState } from "react";
import { toast } from "react-toastify";
import { ShieldCheck, ArrowLeft, ArrowRight, Loader2, Mail } from "lucide-react";
import AuthLayout from "./AuthLayout";

const API_URL = "https://taskly-1i5r.onrender.com/api/users";
const OTP_LENGTH = 6;

const OtpVerification = ({ userId, email, onVerified, onBack }) => {
  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(""));
  const [loading, setLoading] = useState(false);
  const inputRefs = useRef([]);

  const otp = digits.join("");

  const handleDigitChange = (index, value) => {
    const cleaned = value.replace(/\D/g, "");
    if (!cleaned) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    // Handle typing or autofill of multiple digits starting at index
    const chars = cleaned.slice(0, OTP_LENGTH - index).split("");
    setDigits((prev) => {
      const next = [...prev];
      chars.forEach((char, offset) => {
        next[index + offset] = char;
      });
      return next;
    });

    const nextIndex = Math.min(index + chars.length, OTP_LENGTH - 1);
    inputRefs.current[nextIndex]?.focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);
    if (!pasted) return;

    const next = Array(OTP_LENGTH).fill("");
    pasted.split("").forEach((char, i) => {
      next[i] = char;
    });
    setDigits(next);

    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!otp || otp.length < OTP_LENGTH) {
      return toast.error("Please enter the 6-digit OTP");
    }
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/verify-otp-register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, otp }),
      });
      const data = await res.json();

      if (res.ok) {
        toast.success(data.message || "OTP verified!");
        onVerified();
      } else {
        toast.error(data.message || "Invalid OTP");
      }
    } catch {
      toast.error("Server error, try again later");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout mode="otp">
      <div className="space-y-3 text-center">
        <div className="mx-auto w-12 h-12 rounded-2xl bg-gradient-to-br from-fuchsia-500/15 to-purple-500/20 border border-purple-200 flex items-center justify-center text-purple-600">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">
            Verify your email
          </h2>
          <p className="text-sm text-gray-500">
            We sent a 6-digit verification code to
          </p>
          <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-700 bg-purple-50 border border-purple-100 px-3 py-1 rounded-full">
            <Mail className="w-3.5 h-3.5" />
            <span>{email}</span>
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 6-Digit OTP Inputs */}
        <div className="space-y-2">
          <div
            className="grid grid-cols-6 gap-2 sm:gap-2.5"
            onPaste={handlePaste}
          >
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={OTP_LENGTH}
                value={digit}
                onChange={(e) => handleDigitChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                aria-label={`OTP digit ${index + 1}`}
                autoFocus={index === 0}
                className="w-full h-12 sm:h-13 text-center text-lg font-bold text-gray-900 rounded-xl border border-purple-200 bg-purple-50/40 focus:bg-white focus:border-purple-500 focus:ring-4 focus:ring-purple-500/15 focus:outline-none transition-all duration-200"
              />
            ))}
          </div>
          <p className="text-center text-xs text-gray-400">
            Tip: You can paste your 6-digit code directly into any box
          </p>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-fuchsia-600 via-purple-600 to-indigo-600 text-white text-sm font-semibold shadow-lg shadow-purple-500/25 hover:shadow-xl hover:shadow-purple-500/35 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] disabled:opacity-60 disabled:pointer-events-none transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer group"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Verifying code...</span>
            </>
          ) : (
            <>
              <span>Verify &amp; Continue</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </>
          )}
        </button>

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="w-full py-2 text-xs font-semibold text-gray-500 hover:text-purple-600 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to edit email</span>
          </button>
        )}
      </form>
    </AuthLayout>
  );
};

export default OtpVerification;
