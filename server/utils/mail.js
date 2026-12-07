import crypto from "crypto";
import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

/**
 * Sends a verification OTP email via the Brevo transactional email API.
 */
export const sendEmail = async (to, subject, otp) => {
  if (!process.env.BREVO_API_KEY || !process.env.BREVO_SENDER_EMAIL) {
    throw new Error("Email service is not configured.");
  }

  try {
    await axios.post(
      "https://api.brevo.com/v3/smtp/email",
      {
        sender: {
          name: "Taskly",
          email: process.env.BREVO_SENDER_EMAIL,
        },
        to: [{ email: to }],
        subject,
        htmlContent: `
          <div style="font-family: Inter, Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #ede9fe; border-radius: 12px;">
            <h2 style="color: #7e22ce; margin-top: 0;">Taskly Email Verification</h2>
            <p style="color: #374151; font-size: 14px;">Use the verification code below to verify your Taskly account:</p>
            <div style="margin: 20px 0; padding: 14px; background: #faf5ff; border: 1px dashed #c084fc; border-radius: 10px; text-align: center;">
              <span style="font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #581c87;">${otp}</span>
            </div>
            <p style="color: #6b7280; font-size: 13px; margin-bottom: 0;">This code expires in <strong>10 minutes</strong>. If you did not request this, you can safely ignore this email.</p>
          </div>
        `,
      },
      {
        headers: {
          "api-key": process.env.BREVO_API_KEY,
          "Content-Type": "application/json",
          accept: "application/json",
        },
        timeout: 10000,
      }
    );
  } catch (error) {
    const status = error.response?.status;
    console.error(`❌ Brevo email delivery failed${status ? ` (HTTP ${status})` : ""}`);
    throw new Error("Failed to send verification email.");
  }
};

/**
 * Generates a cryptographically secure 6-digit numeric OTP string.
 */
export const generateOtp = () => {
  return crypto.randomInt(100000, 1000000).toString();
};
