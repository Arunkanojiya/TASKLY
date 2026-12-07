import validator from "validator";

/**
 * Trims whitespace and converts an email string to lowercase.
 */
export const normalizeEmail = (email) =>
  typeof email === "string" ? email.trim().toLowerCase() : "";

/**
 * Validates email format (without restricting valid domains like example.com).
 * Note: Format validation only checks structure; ownership requires OTP verification.
 */
export const validateEmail = (email) => {
  const normalized = normalizeEmail(email);

  if (!normalized) {
    return {
      isValid: false,
      email: normalized,
      error: "Email address is required",
    };
  }

  const isValid = validator.isEmail(normalized, {
    allow_display_name: false,
    require_tld: true,
    allow_ip_domain: false,
    domain_specific_validation: false,
  });

  if (!isValid) {
    return {
      isValid: false,
      email: normalized,
      error: "Please enter a valid email address",
    };
  }

  return {
    isValid: true,
    email: normalized,
    error: null,
  };
};
