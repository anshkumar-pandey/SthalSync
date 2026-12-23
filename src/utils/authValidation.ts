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

export interface CountryDialCodeOption {
  code: string;
  iso: string;
  label: string;
  minDigits: number;
  maxDigits: number;
  placeholder: string;
}

export const SUPPORTED_COUNTRY_CODES: CountryDialCodeOption[] = [
  { code: '+91', iso: 'IN', label: 'India (+91)', minDigits: 10, maxDigits: 10, placeholder: '98230 00000' },
  { code: '+1', iso: 'US', label: 'US / Canada (+1)', minDigits: 10, maxDigits: 10, placeholder: '415 555 0100' },
  { code: '+44', iso: 'GB', label: 'United Kingdom (+44)', minDigits: 10, maxDigits: 10, placeholder: '7700 900077' },
  { code: '+971', iso: 'AE', label: 'UAE (+971)', minDigits: 9, maxDigits: 9, placeholder: '50 123 4567' },
  { code: '+65', iso: 'SG', label: 'Singapore (+65)', minDigits: 8, maxDigits: 8, placeholder: '9123 4567' },
  { code: '+61', iso: 'AU', label: 'Australia (+61)', minDigits: 9, maxDigits: 9, placeholder: '412 345 678' },
  { code: '+49', iso: 'DE', label: 'Germany (+49)', minDigits: 10, maxDigits: 11, placeholder: '151 23456789' },
  { code: '+81', iso: 'JP', label: 'Japan (+81)', minDigits: 10, maxDigits: 10, placeholder: '90 1234 5678' },
];

export function normalizeNationalMobile(value: string): string {
  return value.replace(/\D/g, '');
}

export function formatE164Phone(countryCode: string, nationalNumber: string): string {
  const digits = normalizeNationalMobile(nationalNumber);
  if (!digits) return '';
  return `${countryCode}${digits}`;
}

export function splitE164Phone(rawValue: string | null | undefined): {
  countryCode: string;
  nationalNumber: string;
} {
  if (!rawValue) {
    return { countryCode: '+91', nationalNumber: '' };
  }
  const compact = rawValue.replace(/[\s\-()]+/g, '').trim();
  const sortedByLength = [...SUPPORTED_COUNTRY_CODES].sort(
    (a, b) => b.code.length - a.code.length
  );
  for (const option of sortedByLength) {
    if (compact.startsWith(option.code)) {
      return {
        countryCode: option.code,
        nationalNumber: compact.slice(option.code.length).replace(/\D/g, ''),
      };
    }
  }
  return {
    countryCode: '+91',
    nationalNumber: compact.replace(/^\+91/, '').replace(/\D/g, ''),
  };
}

export function validateCountryMobile(
  countryCode: string,
  nationalNumber: string,
  required = true
): string | null {
  const digits = normalizeNationalMobile(nationalNumber);
  if (!digits) {
    return required ? 'Mobile number is required for OTP verification.' : null;
  }

  if (countryCode === '+91') {
    if (!/^[6-9]\d{9}$/.test(digits)) {
      return 'Enter a valid 10-digit Indian mobile number starting with 6–9.';
    }
    return null;
  }

  const country = SUPPORTED_COUNTRY_CODES.find((c) => c.code === countryCode);
  if (country) {
    if (digits.length < country.minDigits || digits.length > country.maxDigits) {
      return `Enter a valid ${country.iso} mobile number (${country.minDigits}${
        country.minDigits === country.maxDigits ? '' : `–${country.maxDigits}`
      } digits).`;
    }
  } else if (digits.length < 7 || digits.length > 14) {
    return 'Enter a valid international mobile number.';
  }

  const fullLength = `${countryCode}${digits}`.length;
  if (fullLength > 16) {
    return 'Mobile number exceeds international E.164 length limit.';
  }
  return null;
}

export function validateOtpCode(value: string): string | null {
  const digits = value.replace(/\D/g, '');
  if (!digits) return 'Enter the 6-digit SMS verification code.';
  if (!/^\d{6}$/.test(digits)) {
    return 'Verification OTP must be exactly 6 digits.';
  }
  return null;
}

export function validateMobile(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Mobile number is required.';
  }
  const { countryCode, nationalNumber } = splitE164Phone(trimmed);
  if (trimmed.startsWith('+')) {
    return validateCountryMobile(countryCode, nationalNumber, true);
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
