import type { Settings } from './types';

// Any script (English, Tamil…) but no digits or symbols. Avoids \p{L} for older JS engines.
const NAME_RE = /^[^\s0-9!@#$%^&*()_+=[\]{};:"\\|,<>/?~`.'-][^0-9!@#$%^&*()_+=[\]{};:"\\|,<>/?~`]*$/;
const ROLL_RE = /^[A-Z0-9][A-Z0-9/-]*$/;

export const cleanName = (s: string) => s.replace(/\s+/g, ' ').trim();
export const cleanRoll = (s: string) => s.replace(/\s+/g, '').toUpperCase();

export function nameError(raw: string): string | null {
  const v = cleanName(raw);
  if (!v) return 'Enter your name';
  if (v.length < 2) return 'Name is too short';
  if (v.length > 60) return 'Name is too long';
  if (!NAME_RE.test(v)) return 'Use letters only (spaces, dots allowed)';
  return null;
}

export function rollError(raw: string): string | null {
  const v = cleanRoll(raw);
  if (!v) return 'Enter your roll number';
  if (v.length < 3) return 'Roll number is too short';
  if (v.length > 20) return 'Roll number is too long';
  if (!ROLL_RE.test(v)) return 'Use letters and numbers only';
  return null;
}

/** A student must give a valid name and roll number before using the app. */
export function isRegistered(s: Settings): boolean {
  return nameError(s.studentName) === null && rollError(s.rollNo) === null;
}

export function firstName(name: string): string {
  return cleanName(name).split(' ')[0] ?? '';
}
