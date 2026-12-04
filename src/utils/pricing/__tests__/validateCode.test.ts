import { PROMO_CODES } from '../promoCodes';
import { PromoCodeConfig } from '../types';
import { validateCode } from '../validateCode';

describe('[pricing] - validateCode', () => {
  describe('unknown codes (AC-03)', () => {
    test('an unknown code is not found', () => {
      expect(validateCode('ABC123', 5000)).toEqual({
        valid: false,
        reason: 'not_found',
      });
    });

    test('an empty or whitespace-only entry is not found (defensive; the UI disables Apply, D-18)', () => {
      expect(validateCode('', 5000)).toEqual({
        valid: false,
        reason: 'not_found',
      });
      expect(validateCode('   ', 5000)).toEqual({
        valid: false,
        reason: 'not_found',
      });
    });

    test('a partial or padded-inside match is not found', () => {
      expect(validateCode('SAVE', 5000).valid).toBe(false);
      expect(validateCode('SAVE 10', 5000).valid).toBe(false);
      expect(validateCode('SAVE100', 5000).valid).toBe(false);
    });

    test('names from the object prototype are not codes', () => {
      ['constructor', 'toString', '__proto__', 'hasOwnProperty'].forEach(
        (name) => {
          expect(validateCode(name, 5000)).toEqual({
            valid: false,
            reason: 'not_found',
          });
        }
      );
    });
  });

  describe('matching ignores case and surrounding spaces (REQ-02, P-01)', () => {
    test('" save10 " is accepted as SAVE10', () => {
      expect(validateCode(' save10 ', 5000)).toEqual({
        valid: true,
        code: 'SAVE10',
      });
    });

    test('mixed case and tabs are accepted', () => {
      expect(validateCode('Flat5', 5000)).toEqual({
        valid: true,
        code: 'FLAT5',
      });
      expect(validateCode('\tfreeShip\n', 5000)).toEqual({
        valid: true,
        code: 'FREESHIP',
      });
    });

    test('the returned code is the canonical uppercase name (D-35)', () => {
      const result = validateCode('sAvE10', 5000);
      expect(result.valid && result.code).toBe('SAVE10');
    });
  });

  describe('FLAT5 minimum, inclusive, pre-discount Subtotal (AC-04, D-11, D-12)', () => {
    test('$20.00 is rejected with a $10.00 shortfall (AC-04)', () => {
      expect(validateCode('FLAT5', 2000)).toEqual({
        valid: false,
        reason: 'below_minimum',
        shortfallCents: 1000,
      });
    });

    test('2999 is rejected with an exact 1 cent shortfall (D-16)', () => {
      expect(validateCode('FLAT5', 2999)).toEqual({
        valid: false,
        reason: 'below_minimum',
        shortfallCents: 1,
      });
    });

    test('exactly 3000 is accepted', () => {
      expect(validateCode('FLAT5', 3000)).toEqual({
        valid: true,
        code: 'FLAT5',
      });
    });

    test('above 3000 is accepted', () => {
      expect(validateCode('FLAT5', 3001).valid).toBe(true);
      expect(validateCode('flat5', 10000).valid).toBe(true);
    });

    test('a zero Subtotal shows the full minimum as the shortfall', () => {
      expect(validateCode('FLAT5', 0)).toEqual({
        valid: false,
        reason: 'below_minimum',
        shortfallCents: 3000,
      });
    });

    test('a typed-with-spaces FLAT5 gets the same shortfall', () => {
      expect(validateCode('  flat5  ', 2000)).toEqual({
        valid: false,
        reason: 'below_minimum',
        shortfallCents: 1000,
      });
    });
  });

  describe('codes without a minimum (D-34)', () => {
    test('SAVE10 and FREESHIP are accepted at any Subtotal', () => {
      expect(validateCode('SAVE10', 1)).toEqual({
        valid: true,
        code: 'SAVE10',
      });
      expect(validateCode('FREESHIP', 1)).toEqual({
        valid: true,
        code: 'FREESHIP',
      });
      expect(validateCode('SAVE10', 0).valid).toBe(true);
    });
  });

  describe('injected rules', () => {
    const rules: PromoCodeConfig = {
      ...PROMO_CODES,
      SAVE10: {
        type: 'percentage',
        percentage: 10,
        minimumSubtotalCents: 5000,
      },
    };

    test('uses the injected minimum instead of PROMO_CODES', () => {
      expect(validateCode('SAVE10', 4000, rules)).toEqual({
        valid: false,
        reason: 'below_minimum',
        shortfallCents: 1000,
      });
      expect(validateCode('SAVE10', 5000, rules).valid).toBe(true);
      expect(validateCode('SAVE10', 4000).valid).toBe(true);
    });
  });
});
