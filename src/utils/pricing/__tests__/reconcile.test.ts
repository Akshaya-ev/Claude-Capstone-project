import { reconcileCode } from '../reconcile';
import { computeSubtotalCents } from '../subtotal';
import { PROMO_CODES } from '../promoCodes';
import { PromoCodeConfig } from '../types';

describe('[pricing] - reconcileCode (returns true when the applied code stays eligible)', () => {
  describe('FLAT5 minimum, inclusive (AC-07, D-12)', () => {
    test('is kept at exactly 3000 cents', () => {
      expect(reconcileCode('FLAT5', 3000, true)).toBe(true);
    });

    test('is removed at 2999 cents', () => {
      expect(reconcileCode('FLAT5', 2999, true)).toBe(false);
    });

    test('is kept above the minimum', () => {
      expect(reconcileCode('FLAT5', 3001, true)).toBe(true);
      expect(reconcileCode('FLAT5', 10000, true)).toBe(true);
    });

    test('AC-07: applied on a $35.00 cart, then items removed below $30.00', () => {
      expect(reconcileCode('FLAT5', 3500, true)).toBe(true);
      expect(reconcileCode('FLAT5', 2000, true)).toBe(false);
    });
  });

  describe('codes without a minimum', () => {
    test('SAVE10 and FREESHIP are kept at any Subtotal while items exist', () => {
      expect(reconcileCode('SAVE10', 1, true)).toBe(true);
      expect(reconcileCode('SAVE10', 0, true)).toBe(true);
      expect(reconcileCode('FREESHIP', 1, true)).toBe(true);
    });
  });

  describe('empty cart (D-17, DR-03)', () => {
    test('any code is removed when there are no items', () => {
      expect(reconcileCode('SAVE10', 0, false)).toBe(false);
      expect(reconcileCode('FLAT5', 0, false)).toBe(false);
      expect(reconcileCode('FREESHIP', 0, false)).toBe(false);
    });

    test('no items wins even if a stale Subtotal is still above the minimum', () => {
      expect(reconcileCode('FLAT5', 5000, false)).toBe(false);
      expect(reconcileCode('SAVE10', 5000, false)).toBe(false);
    });
  });

  describe('no applied code', () => {
    test('there is nothing to keep', () => {
      expect(reconcileCode(null, 5000, true)).toBe(false);
      expect(reconcileCode(null, 0, false)).toBe(false);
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
      expect(reconcileCode('SAVE10', 4999, true, rules)).toBe(false);
      expect(reconcileCode('SAVE10', 5000, true, rules)).toBe(true);
      expect(reconcileCode('SAVE10', 4999, true)).toBe(true);
    });
  });

  describe('uses the same cents Subtotal as everything else (DR-01, DR-04)', () => {
    const item = (price: number) => ({ price, quantity: 1 });

    test('a float-priced cart that sums to exactly $30.00 keeps FLAT5', () => {
      const cents = computeSubtotalCents([item(10.9), item(13.25), item(5.85)]);
      expect(cents).toBe(3000);
      expect(reconcileCode('FLAT5', cents, true)).toBe(true);
    });

    test('one cent less removes FLAT5', () => {
      const cents = computeSubtotalCents([item(10.9), item(13.25), item(5.84)]);
      expect(cents).toBe(2999);
      expect(reconcileCode('FLAT5', cents, true)).toBe(false);
    });
  });
});
