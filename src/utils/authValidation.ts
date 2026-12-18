export type PasswordStrengthLabel = 'EMPTY' | 'WEAK' | 'FAIR' | 'GOOD' | 'STRONG';

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: PasswordStrengthLabel;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateRequiredText(value: string, fieldLabel: string): string | null {
  if (!value.trim()) {
    return `${fieldLabel} is required.`;
  }
  return null;
}

export function validateEmail(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Email address is required.';
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function validateMobile(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Mobile number is required.';
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) {
    return 'Enter a valid mobile number (7–15 digits).';
  }
  return null;
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  if (!password) {
    return { score: 0, label: 'EMPTY' };
  }
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  const clamped = Math.max(1, Math.min(4, score)) as 1 | 2 | 3 | 4;
  const labels: Record<1 | 2 | 3 | 4, PasswordStrengthLabel> = {
    1: 'WEAK',
    2: 'FAIR',
    3: 'GOOD',
    4: 'STRONG',
  };
  return { score: clamped, label: labels[clamped] };
}

export function validatePasswordRequirement(
  password: string,
  mode: 'register' | 'login' = 'register'
): string | null {
  if (!password) {
    return 'Password is required.';
  }
  if (mode === 'login') {
    if (password.length < 6) {
      return 'Password must be at least 6 characters.';
    }
    return null;
  }
  if (password.length < 8) {
    return 'Password must be at least 8 characters.';
  }
  if (!(/[A-Za-z]/.test(password) && /[0-9]/.test(password))) {
    return 'Include at least one letter and one number.';
  }
  return null;
}
