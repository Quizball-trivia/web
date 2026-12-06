import { describe, expect, it } from 'vitest';
import {
  applyNumericPadKey,
  numericPadKeyFromKeyboard,
  parsePadText,
  precisionFromStep,
  type NumericPadKey,
} from '../numericPadInput';

const whole = { precision: 0, maxIntegerDigits: 8 };
const oneDecimal = { precision: 1, maxIntegerDigits: 8 };

const type = (keys: NumericPadKey[], limits = whole) => keys.reduce((text, key) => applyNumericPadKey(text, key, limits), '');

describe('applyNumericPadKey', () => {
  it('drops a leading zero instead of keeping "07"', () => {
    expect(type(['0', '7'])).toBe('7');
    expect(type(['0', '0'])).toBe('0');
  });

  it('ignores the decimal key on whole-number questions', () => {
    expect(type(['8', '5', '.', '5'])).toBe('855');
  });

  it('allows one decimal point and no more decimals than the precision', () => {
    expect(type(['8', '5', '.', '5', '5'], oneDecimal)).toBe('85.5');
    expect(type(['8', '.', '.', '5'], oneDecimal)).toBe('8.5');
  });
});

describe('parsePadText', () => {
  it('reads nothing typed as no guess', () => {
    expect(parsePadText('')).toBeNull();
    expect(parsePadText('.')).toBeNull();
  });

  it('reads a trailing decimal point as the whole number', () => {
    expect(parsePadText('12.')).toBe(12);
    expect(parsePadText('85.5')).toBe(85.5);
  });
});

describe('numericPadKeyFromKeyboard', () => {
  it('maps digits, both decimal separators and editing keys', () => {
    expect(numericPadKeyFromKeyboard('4')).toBe('4');
    expect(numericPadKeyFromKeyboard(',')).toBe('.');
    expect(numericPadKeyFromKeyboard('.')).toBe('.');
    expect(numericPadKeyFromKeyboard('Backspace')).toBe('backspace');
    expect(numericPadKeyFromKeyboard('Escape')).toBe('clear');
    expect(numericPadKeyFromKeyboard('a')).toBeNull();
  });
});

describe('precisionFromStep', () => {
  it('derives decimals from the question step', () => {
    expect(precisionFromStep(1)).toBe(0);
    expect(precisionFromStep(500)).toBe(0);
    expect(precisionFromStep(0.1)).toBe(1);
    expect(precisionFromStep(0.25)).toBe(2);
    expect(precisionFromStep(0)).toBe(0);
  });
});
