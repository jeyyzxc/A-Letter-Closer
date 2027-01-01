// Practical email & passphrase-friendly password validation rules
// Shared identically between server enforcement and real-time client feedback.

export const LEGAL_VERSION = "2027-01-01";
export const LEGAL_LAST_UPDATED = "January 1, 2027";
export const LEGAL_CONTACT_EMAIL = "jeromesanchezregoya@gmail.com";

export const AUTH_POLICY = {
  emailMax: 254,
  emailLocalMax: 64,
  passwordMin: 8,
  passwordMax: 128,
  maxFailedAttempts: 5,
  maxActiveSessions: 5,
};

function hasControlChars(value) {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 32 || code === 127) return true;
  }
  return false;
}

function hasControlOrEdgeSpace(value) {
  return value !== value.trim() || hasControlChars(value);
}

/**
 * Normalize an email address for canonical storage and case-insensitive lookup.
 */
export function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

/**
 * Validate email syntax, length bounds, and safe characters (RFC 5321/5322 practical).
 */
export function validateEmail(raw) {
  if (typeof raw !== "string") {
    return "Enter a valid email address (e.g., juandelacruz@example.com).";
  }
  const email = raw.trim();
  if (!email) {
    return "Enter your email address.";
  }
  if (hasControlChars(email) || /\s/.test(email)) {
    return "Email address cannot contain spaces.";
  }
  if (email.length > AUTH_POLICY.emailMax) {
    return `Email address must be ${AUTH_POLICY.emailMax} characters or fewer.`;
  }

  const parts = email.split("@");
  if (parts.length !== 2) {
    return "Enter a valid email address (e.g., juandelacruz@example.com).";
  }
  const [local, domain] = parts;
  if (!local || !domain) {
    return "Enter a valid email address (e.g., juandelacruz@example.com).";
  }
  if (local.length > AUTH_POLICY.emailLocalMax) {
    return `The part before @ must be ${AUTH_POLICY.emailLocalMax} characters or fewer.`;
  }
  if (
    local.startsWith(".") ||
    local.endsWith(".") ||
    local.includes("..") ||
    !/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local)
  ) {
    return "Enter a valid email address (e.g., juandelacruz@example.com).";
  }
  if (
    domain.startsWith(".") ||
    domain.endsWith(".") ||
    domain.includes("..") ||
    !domain.includes(".")
  ) {
    return "Enter a valid email address (e.g., juandelacruz@example.com).";
  }

  const labels = domain.split(".");
  for (const label of labels) {
    if (
      !label ||
      label.length > 63 ||
      !/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/.test(label)
    ) {
      return "Enter a valid email address (e.g., juandelacruz@example.com).";
    }
  }
  const tld = labels[labels.length - 1];
  if (!/^[a-zA-Z]{2,63}$/.test(tld)) {
    return "Enter a valid email address (e.g., juandelacruz@example.com).";
  }

  return null;
}

/**
 * Lightweight strength evaluator & enforced-rule checklist for account creation.
 */
export function evaluatePassword(password = "") {
  const safe = typeof password === "string" ? password : "";
  const cleanChars = !hasControlOrEdgeSpace(safe);
  const checks = {
    length:
      safe.length >= AUTH_POLICY.passwordMin &&
      safe.length <= AUTH_POLICY.passwordMax &&
      cleanChars,
    caseMix: /[a-z]/.test(safe) && /[A-Z]/.test(safe),
    number: /[0-9]/.test(safe),
    symbol: /[^a-zA-Z0-9\s]/.test(safe),
  };

  const allMet =
    checks.length && checks.caseMix && checks.number && checks.symbol;
  const passed =
    Number(checks.length) +
    Number(checks.caseMix) +
    Number(checks.number) +
    Number(checks.symbol);

  let score = 0;
  if (safe.length > 0) {
    if (!allMet) {
      score = passed >= 3 && checks.length ? 2 : 1;
    } else {
      score = safe.length >= 12 ? 4 : 3;
    }
  }

  const labels = ["", "Weak", "Fair", "Strong", "Very strong"];

  return {
    checks,
    score,
    label: labels[score],
    allMet,
  };
}

/**
 * Shared client & server password validator for account creation.
 */
export function validateNewPassword(password) {
  if (typeof password !== "string" || hasControlOrEdgeSpace(password)) {
    return "Password cannot start or end with spaces.";
  }
  if (password.length < AUTH_POLICY.passwordMin) {
    return `Password must be at least ${AUTH_POLICY.passwordMin} characters.`;
  }
  if (password.length > AUTH_POLICY.passwordMax) {
    return `Password must be ${AUTH_POLICY.passwordMax} characters or fewer.`;
  }
  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password)) {
    return "Include both uppercase and lowercase letters.";
  }
  if (!/[0-9]/.test(password)) {
    return "Include at least one number.";
  }
  if (!/[^a-zA-Z0-9\s]/.test(password)) {
    return "Include at least one special character (e.g., !@#$%).";
  }
  return null;
}

export function passwordErrors(
  { currentPassword, newPassword, confirmPassword },
  hasPassword,
) {
  const errors = {};
  if (
    hasPassword &&
    (typeof currentPassword !== "string" ||
      !currentPassword ||
      currentPassword.length > AUTH_POLICY.passwordMax ||
      currentPassword.includes("\0"))
  ) {
    errors.currentPassword = "Enter your current password.";
  }
  const policyError = validateNewPassword(newPassword);
  if (!newPassword) errors.newPassword = "Enter a new password.";
  else if (policyError) errors.newPassword = policyError;
  else if (hasPassword && newPassword === currentPassword)
    errors.newPassword = "Choose a password different from your current one.";

  if (!confirmPassword) errors.confirmPassword = "Confirm your new password.";
  else if (confirmPassword !== newPassword)
    errors.confirmPassword = "Passwords do not match.";
  return errors;
}
