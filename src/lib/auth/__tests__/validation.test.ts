import { describe, expect, it } from 'vitest';
import {
  normalizeEmail,
  validateEmail,
  validatePassword,
  validateLoginPassword,
  validateSignup,
  normalizeGeorgianPhone,
  validateGeorgianPhone,
  PASSWORD_MIN,
  PASSWORD_MAX,
} from '../validation';

describe('auth validation', () => {
  describe('normalizeEmail', () => {
    it('trims and lowercases', () => {
      expect(normalizeEmail('  Player@Quizball.IO  ')).toBe('player@quizball.io');
    });
  });

  describe('validateEmail', () => {
    it('rejects malformed addresses', () => {
      expect(validateEmail('not-an-email')).toBe('authValidation.emailInvalid');
    });
  });

  describe('phone validation', () => {
    it('normalizes Georgian mobile formats', () => {
      expect(normalizeGeorgianPhone('+995 577 123 456')).toBe('+995577123456');
      expect(normalizeGeorgianPhone('995577123456')).toBe('+995577123456');
      expect(normalizeGeorgianPhone('577123456')).toBe('+995577123456');
    });

    it('requires a Georgian mobile number', () => {
      expect(validateGeorgianPhone('')).toBe('authValidation.phoneRequired');
      expect(validateGeorgianPhone('+12025550123')).toBe('authValidation.phoneInvalidGeorgian');
      expect(validateGeorgianPhone('+995322123456')).toBe('authValidation.phoneInvalidGeorgian');
      expect(validateGeorgianPhone('+995577123456')).toBeNull();
    });
  });

  describe('validatePassword', () => {
    it(`rejects shorter than ${PASSWORD_MIN}`, () => {
      expect(validatePassword('a'.repeat(PASSWORD_MIN - 1))).toBe('authValidation.passwordTooShort');
    });
    it(`accepts exactly ${PASSWORD_MIN}`, () => {
      expect(validatePassword('a'.repeat(PASSWORD_MIN))).toBeNull();
    });
    it(`rejects longer than ${PASSWORD_MAX}`, () => {
      expect(validatePassword('a'.repeat(PASSWORD_MAX + 1))).toBe('authValidation.passwordTooLong');
    });
  });

  describe('validateLoginPassword', () => {
    it('only requires non-empty (no length rules)', () => {
      expect(validateLoginPassword('short')).toBeNull();
      expect(validateLoginPassword('')).toBe('authValidation.passwordRequired');
    });
  });

  describe('composite validators', () => {
    it('validateSignup enforces full password + confirm', () => {
      expect(validateSignup('player@quizball.io', 'short', 'nope')).toEqual({
        password: 'authValidation.passwordTooShort',
        confirmPassword: 'authValidation.passwordMismatch',
      });
    });
  });
});
