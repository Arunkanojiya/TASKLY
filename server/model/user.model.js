import mongoose, { Schema } from "mongoose";
import { validateEmail } from "../utils/emailValidation.js";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      validate: {
        validator: (value) => validateEmail(value).isValid,
        message: "Please enter a valid email address",
      },
    },
    password: { type: String, required: true },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    blocked: { type: Boolean, default: false },
    otpHash: { type: String, default: undefined },
    otpExpiry: { type: Date, default: undefined },
    otpLastSentAt: { type: Date, default: undefined },
    otpRequestCount: { type: Number, default: 0 },
    otpWindowStart: { type: Date, default: undefined },
    isVerified: { type: Boolean, default: false },
    // Automatically expires unverified accounts after 24h; cleared upon verification
    unverifiedExpiresAt: { type: Date, default: undefined },
  },
  { timestamps: true }
);

// Partial TTL index ensures MongoDB only removes unverified accounts whose expiry has passed
userSchema.index(
  { unverifiedExpiresAt: 1 },
  {
    expireAfterSeconds: 0,
    partialFilterExpression: { isVerified: false },
  }
);

export const User = mongoose.model("User", userSchema);
