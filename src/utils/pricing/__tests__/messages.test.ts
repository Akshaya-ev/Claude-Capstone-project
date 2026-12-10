import {
  emptyCartRemovalMessage,
  ineligibleRemovalMessage,
  notValidMessage,
  removalMessage,
  shortfallMessage,
  successMessage,
  validationMessage,
} from '../messages';
import { ValidationResult } from '../validateCode';

describe('[pricing] - messages', () => {
  describe('successMessage (D-14, D-35)', () => {
    test('uses the exact format with the canonical code name', () => {
      expect(successMessage('SAVE10')).toBe(
        'Promo code "SAVE10" applied successfully.'
      );
      expect(successMessage('FLAT5')).toBe(
        'Promo code "FLAT5" applied successfully.'
      );
      expect(successMessage('FREESHIP')).toBe(
        'Promo code "FREESHIP" applied successfully.'
      );
    });
  });

  describe('ineligibleRemovalMessage (D-15)', () => {
    test('uses the exact format with the canonical code name', () => {
      expect(ineligibleRemovalMessage('FLAT5')).toBe(
        'Promo code "FLAT5" was removed because the cart no longer meets the eligibility requirements.'
      );
    });
  });

  describe('emptyCartRemovalMessage (D-36)', () => {
    test('is exactly the approved text and has no code name', () => {
      expect(emptyCartRemovalMessage()).toBe(
        'Promo code removed because the cart is empty.'
      );
    });
  });

  describe('removalMessage picks D-15 or D-36', () => {
    test('an empty cart gives the D-36 text (D-17)', () => {
      expect(removalMessage('SAVE10', false)).toBe(
        'Promo code removed because the cart is empty.'
      );
    });

    test('a cart with items gives the D-15 text with the code name', () => {
      expect(removalMessage('FLAT5', true)).toBe(
        'Promo code "FLAT5" was removed because the cart no longer meets the eligibility requirements.'
      );
    });
  });

  describe('notValidMessage (AC-03)', () => {
    test('is exactly "Promo code is not valid"', () => {
      expect(notValidMessage()).toBe('Promo code is not valid');
    });
  });

  describe('shortfallMessage (AC-04, D-16)', () => {
    test('1000 cents reads "Add $10.00 more to use this code"', () => {
      expect(shortfallMessage(1000)).toBe('Add $10.00 more to use this code');
    });

    test('exact amounts and two decimals, with no space after the dollar sign', () => {
      expect(shortfallMessage(1)).toBe('Add $0.01 more to use this code');
      expect(shortfallMessage(2999)).toBe('Add $29.99 more to use this code');
      expect(shortfallMessage(3000)).toBe('Add $30.00 more to use this code');
      expect(shortfallMessage(1050)).toBe('Add $10.50 more to use this code');
    });

    test('a different currency symbol can be passed', () => {
      expect(shortfallMessage(1000, 'R$')).toBe(
        'Add R$10.00 more to use this code'
      );
    });

    test('formats every whole-cent amount from 1 to 3000 without drifting', () => {
      for (let cents = 1; cents <= 3000; cents += 1) {
        const dollars = Math.floor(cents / 100);
        const rest = String(cents % 100).padStart(2, '0');
        expect(shortfallMessage(cents)).toBe(
          `Add $${dollars}.${rest} more to use this code`
        );
      }
    });
  });

  describe('validationMessage maps a ValidationResult to its message', () => {
    test('valid gives the success message', () => {
      const result: ValidationResult = { valid: true, code: 'SAVE10' };
      expect(validationMessage(result)).toBe(
        'Promo code "SAVE10" applied successfully.'
      );
    });

    test('not_found gives the not-valid message (AC-03)', () => {
      expect(validationMessage({ valid: false, reason: 'not_found' })).toBe(
        'Promo code is not valid'
      );
    });

    test('below_minimum gives the shortfall message (AC-04)', () => {
      expect(
        validationMessage({
          valid: false,
          reason: 'below_minimum',
          shortfallCents: 1000,
        })
      ).toBe('Add $10.00 more to use this code');
    });
  });
});
