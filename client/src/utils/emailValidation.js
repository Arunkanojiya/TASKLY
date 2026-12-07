/**
 * Trims whitespace and converts an email string to lowercase.
 */
export const normalizeEmail = (email) =>
  typeof email === "string" ? email.trim().toLowerCase() : "";

const LOCAL_PART_REGEX = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i;
const DOMAIN_LABEL_REGEX = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
const TLD_REGEX = /^[a-z]{2,}$/i;

/**
 * Validates email structure on the frontend without blocking valid domains (e.g. example.com).
 * Note: Format validation only checks syntax; mailbox ownership is verified via OTP.
 */
export const validateEmail = (rawEmail) => {
  const email = normalizeEmail(rawEmail);

  if (!email) {
    return { isValid: false, email, error: "Email address is required." };
  }

  if (email.length > 254 || /\s/.test(email)) {
    return { isValid: false, email, error: "Please enter a valid email address." };
  }

  const parts = email.split("@");
  if (parts.length !== 2) {
    return { isValid: false, email, error: "Please enter a valid email address." };
  }

  const [localPart, domain] = parts;

  if (
    !localPart ||
    localPart.length > 64 ||
    localPart.startsWith(".") ||
    localPart.endsWith(".") ||
    localPart.includes("..") ||
    !LOCAL_PART_REGEX.test(localPart)
  ) {
    return { isValid: false, email, error: "Please enter a valid email address." };
  }

  if (!domain || domain.startsWith(".") || domain.endsWith(".") || domain.includes("..")) {
    return { isValid: false, email, error: "Please enter a valid email address." };
  }

  const labels = domain.split(".");
  if (labels.length < 2) {
    return { isValid: false, email, error: "Please enter a valid email address (e.g. name@example.com)." };
  }

  const allLabelsValid = labels.every((label) => DOMAIN_LABEL_REGEX.test(label));
  const tldValid = TLD_REGEX.test(labels[labels.length - 1]);

  if (!allLabelsValid || !tldValid) {
    return { isValid: false, email, error: "Please enter a valid email address." };
  }

  return { isValid: true, email, error: null };
};
