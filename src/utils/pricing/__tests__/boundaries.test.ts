import { mockCartProducts } from 'utils/test/mocks';
import {
  calculateBreakdown,
  computeSubtotalCents,
  FLAT_SHIPPING_CENTS,
  percentOfCents,
  reconcileCode,
  validateCode,
} from '..';

// Boundary values from D-07, D-08, D-12 and D-13, checked end to end through
// the public module on carts of several float-priced lines (DR-01, DR-09).
// The single-function boundaries are also in shipping, reconcile, discount and
// validateCode tests; these tests combine them on realistic carts.

const line = (price: number, quantity = 1, isFreeShipping = false) => ({
  price,
  quantity,
  isFreeShipping,
});

// Multi-line carts with non-integer-dollar prices whose float sum could drift.
// Each is checked for its exact Subtotal in cents first.
const exactly3000 = [line(10.9), line(13.25), line(5.85)];
const justUnder3000 = [line(10.9), line(13.25), line(5.84)];
const exactly10000 = [line(19.99), line(29.99), line(50.02)];
const justUnder10000 = [line(19.99), line(29.99), line(50.01)];

describe('pricing boundaries', () => {
  test('the fixtures land exactly where they claim', () => {
    expect(computeSubtotalCents(exactly3000)).toBe(3000);
    expect(computeSubtotalCents(justUnder3000)).toBe(2999);
    expect(computeSubtotalCents(exactly10000)).toBe(10000);
    expect(computeSubtotalCents(justUnder10000)).toBe(9999);
  });

  describe('FLAT5 minimum, inclusive (D-12, AC-04)', () => {
    test('2999 cents is rejected with a one-cent shortfall', () => {
      expect(
        validateCode('FLAT5', computeSubtotalCents(justUnder3000))
      ).toEqual({ valid: false, reason: 'below_minimum', shortfallCents: 1 });
    });

    test('3000 cents is accepted', () => {
      expect(validateCode('FLAT5', computeSubtotalCents(exactly3000))).toEqual({
        valid: true,
        code: 'FLAT5',
      });
    });

    test('a $0.01 shortfall is reported exactly, not rounded to a dollar', () => {
      expect(validateCode('FLAT5', 2999)).toMatchObject({ shortfallCents: 1 });
      expect(validateCode('FLAT5', 2000)).toMatchObject({
        shortfallCents: 1000,
      });
    });
  });

  describe('AC-07 re-validation boundary (D-12, DR-04)', () => {
    test('FLAT5 is kept at 3000 and removed at 2999', () => {
      expect(
        reconcileCode('FLAT5', computeSubtotalCents(exactly3000), true)
      ).toBe(true);
      expect(
        reconcileCode('FLAT5', computeSubtotalCents(justUnder3000), true)
      ).toBe(false);
    });

    test('a quantity line that totals exactly 3000 keeps FLAT5, one unit fewer removes it', () => {
      expect(
        reconcileCode('FLAT5', computeSubtotalCents([line(15, 2)]), true)
      ).toBe(true);
      expect(
        reconcileCode('FLAT5', computeSubtotalCents([line(15, 1)]), true)
      ).toBe(false);
    });
  });

  describe('free-shipping threshold, inclusive and pre-discount (D-07, D-08, AC-06)', () => {
    test('9999 cents pays the flat shipping fee', () => {
      const breakdown = calculateBreakdown(justUnder10000, null);
      expect(breakdown.subtotalCents).toBe(9999);
      expect(breakdown.shippingCents).toBe(FLAT_SHIPPING_CENTS);
      expect(breakdown.totalCents).toBe(9999 + 500);
    });

    test('10000 cents ships free', () => {
      const breakdown = calculateBreakdown(exactly10000, null);
      expect(breakdown.subtotalCents).toBe(10000);
      expect(breakdown.shippingCents).toBe(0);
      expect(breakdown.totalCents).toBe(10000);
    });

    test('$105.00 with SAVE10 still ships free: the threshold reads the pre-discount Subtotal', () => {
      const breakdown = calculateBreakdown([line(105)], 'SAVE10');
      expect(breakdown.subtotalCents).toBe(10500);
      expect(breakdown.discountCents).toBe(1050);
      expect(breakdown.shippingCents).toBe(0);
      expect(breakdown.totalCents).toBe(9450);
    });

    test('exactly $100.00 with SAVE10 ships free although the discounted amount is $90.00', () => {
      const breakdown = calculateBreakdown(exactly10000, 'SAVE10');
      expect(breakdown.discountCents).toBe(1000);
      expect(breakdown.shippingCents).toBe(0);
      expect(breakdown.totalCents).toBe(9000);
    });

    test('9999 cents with SAVE10 pays shipping on the pre-discount amount', () => {
      const breakdown = calculateBreakdown(justUnder10000, 'SAVE10');
      expect(breakdown.shippingCents).toBe(500);
    });
  });

  describe('SAVE10 rounds half up on odd cents (D-13)', () => {
    test('1234 cents gives 123 and 1235 gives 124', () => {
      expect(percentOfCents(1234, 10)).toBe(123);
      expect(percentOfCents(1235, 10)).toBe(124);
    });

    test('the same through the breakdown', () => {
      expect(calculateBreakdown([line(12.34)], 'SAVE10').discountCents).toBe(
        123
      );
      expect(calculateBreakdown([line(12.35)], 'SAVE10').discountCents).toBe(
        124
      );
    });

    test('totals stay whole cents for odd-cent multi-line carts', () => {
      const breakdown = calculateBreakdown(
        [line(12.35, 3), line(0.07, 7)],
        'SAVE10'
      );
      const cents = [
        breakdown.subtotalCents,
        breakdown.discountCents,
        breakdown.shippingCents,
        breakdown.totalCents,
      ];
      cents.forEach((value) => {
        expect(Number.isInteger(value)).toBe(true);
        expect(value).toBeGreaterThanOrEqual(0);
      });
    });
  });

  describe('the real fixture cart (src/utils/test/mocks/cart-products.ts)', () => {
    test('10.90 + 13.25 + 25.90 is exactly 5005 cents, is mixed, and pays shipping', () => {
      const breakdown = calculateBreakdown(mockCartProducts, null);
      expect(breakdown.subtotalCents).toBe(5005);
      expect(breakdown.shippingCents).toBe(500);
      expect(breakdown.totalCents).toBe(5505);
    });

    test('FLAT5 on the fixture cart takes 500 cents off', () => {
      const breakdown = calculateBreakdown(mockCartProducts, 'FLAT5');
      expect(breakdown.discountCents).toBe(500);
      expect(breakdown.totalCents).toBe(5005);
    });
  });

  describe('never negative (AC-08)', () => {
    test('a one-cent cart with every code stays at or above zero', () => {
      (['SAVE10', 'FLAT5', 'FREESHIP'] as const).forEach((code) => {
        const breakdown = calculateBreakdown([line(0.01, 1, true)], code);
        expect(breakdown.totalCents).toBeGreaterThanOrEqual(0);
        expect(breakdown.discountCents).toBeLessThanOrEqual(
          breakdown.subtotalCents
        );
      });
    });
  });
});
