/** Philippine mobile: 09XXXXXXXXX, +639XXXXXXXXX, or 639XXXXXXXXX */
const PH_PHONE_PATTERNS = [
  /^09\d{9}$/,
  /^\+639\d{9}$/,
  /^639\d{9}$/,
];

export function sanitizePhoneInput(value: string): string {
  let next = value.replace(/[^\d+\s-]/g, '');
  if (next.includes('+')) {
    next = '+' + next.replace(/\+/g, '').replace(/[^\d\s-]/g, '');
  }
  return next;
}

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/[\s-]/g, '');
}

export function isValidPhilippinePhone(phone: string): boolean {
  const normalized = normalizePhoneDigits(phone.trim());
  if (!normalized) return false;
  return PH_PHONE_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function getPhoneValidationError(phone: string): string | null {
  const trimmed = phone.trim();
  if (!trimmed) {
    return 'Phone number is required.';
  }
  if (/[a-zA-Z]/.test(trimmed)) {
    return 'Phone number must contain numbers only.';
  }
  if (!isValidPhilippinePhone(trimmed)) {
    return 'Enter a valid Philippine mobile number (e.g. 09XXXXXXXXX or +639XXXXXXXXX).';
  }
  return null;
}

export function sanitizeGpaInput(value: string): string {
  if (value === '') return '';
  let next = value.replace(/[^\d.]/g, '');
  const parts = next.split('.');
  if (parts.length > 2) {
    next = `${parts[0]}.${parts.slice(1).join('')}`;
  }
  return next;
}

export function isValidGpa(gpa: string): boolean {
  const trimmed = gpa.trim();
  if (!trimmed) return false;
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return false;
  const value = Number(trimmed);
  if (Number.isNaN(value)) return false;
  return value >= 0 && value <= 5;
}

export function getGpaValidationError(gpa: string): string | null {
  const trimmed = gpa.trim();
  if (!trimmed) {
    return 'Please enter a valid GPA.';
  }
  if (/[a-zA-Z]/.test(trimmed)) {
    return 'Please enter a valid GPA.';
  }
  if (!isValidGpa(trimmed)) {
    return 'Please enter a valid GPA between 0.00 and 5.00.';
  }
  return null;
}
