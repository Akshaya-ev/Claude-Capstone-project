import { mockCartProducts } from 'utils/test/mocks';
import { calculateBreakdown } from '../breakdown';
import { PROMO_CODES } from '../promoCodes';
import { PromoCodeConfig, PromoCodeId } from '../types';

const item = (price: number, quantity: number, isFreeShipping = false) => ({
  price,
  quantity,
  isFreeShipping,
});

const rulesWith = (overrides: Partial<PromoCodeConfig>): PromoCodeConfig => ({
  ...PROMO_CODES,
  ...overrides,
});

describe('[pricing] - calculateBreakdown', () => {
  describe('Total = Subtotal - Discount + Shipping (REQ-05)', () => {
    test('SAVE10 on a $50.00 mixed cart (AC-02)', () => {
      expect(calculateBreakdown([item(25, 2)], 'SAVE10')).toEqual({
        subtotalCents: 5000,
        discountCents: 500,
        shippingCents: 500,
        totalCents: 5000,
        appliedCode: 'SAVE10',
      });
    });

    test('the Total is reduced by the Discount, plus any shipping (AC-02)', () => {
      const without = calculateBreakdown([item(25, 2)], null);
      const withCode = calculateBreakdown([item(25, 2)], 'SAVE10');
      expect(without.totalCents - withCode.totalCents).toBe(500);
    });

    test('FLAT5 takes a fixed 500 cents off', () => {
      const result = calculateBreakdown([item(35, 1)], 'FLAT5');
      expect(result.subtotalCents).toBe(3500);
      expect(result.discountCents).toBe(500);
      expect(result.shippingCents).toBe(500);
      expect(result.totalCents).toBe(3500);
    });

    test('FREESHIP removes shipping and gives no money discount (AC-06)', () => {
      expect(calculateBreakdown([item(20, 1)], 'FREESHIP')).toEqual({
        subtotalCents: 2000,
        discountCents: 0,
        shippingCents: 0,
        totalCents: 2000,
        appliedCode: 'FREESHIP',
      });
    });

    test('no code: Discount is 0 and appliedCode is null', () => {
      expect(calculateBreakdown([item(20, 1)], null)).toEqual({
        subtotalCents: 2000,
        discountCents: 0,
        shippingCents: 500,
        totalCents: 2500,
        appliedCode: null,
      });
    });
  });

  describe('shipping inside the breakdown (D-07, D-09)', () => {
    test('a cart of only isFreeShipping items has no shipping (AC-06)', () => {
      const result = calculateBreakdown([item(20, 1, true)], null);
      expect(result.shippingCents).toBe(0);
      expect(result.totalCents).toBe(2000);
    });

    test('exactly $100.00 ships free and 99.99 does not (D-08)', () => {
      expect(calculateBreakdown([item(100, 1)], null).shippingCents).toBe(0);
      expect(calculateBreakdown([item(99.99, 1)], null).shippingCents).toBe(
        500
      );
    });

    test('the threshold uses the Subtotal before discount (D-07)', () => {
      // $105.00 with SAVE10: Discount 1050, net $94.50, still ships free.
      expect(calculateBreakdown([item(105, 1)], 'SAVE10')).toEqual({
        subtotalCents: 10500,
        discountCents: 1050,
        shippingCents: 0,
        totalCents: 9450,
        appliedCode: 'SAVE10',
      });
    });
  });

  describe('rounding (D-13)', () => {
    test('odd-cent Subtotal: 10% of 1234 is 123', () => {
      const result = calculateBreakdown([item(12.34, 1)], 'SAVE10');
      expect(result.discountCents).toBe(123);
      expect(result.totalCents).toBe(1234 - 123 + 500);
    });

    test('odd-cent Subtotal: 10% of 1235 is 124', () => {
      expect(calculateBreakdown([item(12.35, 1)], 'SAVE10').discountCents).toBe(
        124
      );
    });

    test('every amount is an integer number of cents', () => {
      const result = calculateBreakdown(mockCartProducts, 'SAVE10');
      Object.values({
        a: result.subtotalCents,
        b: result.discountCents,
        c: result.shippingCents,
        d: result.totalCents,
      }).forEach((value) => expect(Number.isInteger(value)).toBe(true));
    });

    test('the existing mock cart ($50.05, mixed) with SAVE10', () => {
      // Discount 5005 x 10% = 500.5 rounds half up to 501.
      expect(calculateBreakdown(mockCartProducts, 'SAVE10')).toEqual({
        subtotalCents: 5005,
        discountCents: 501,
        shippingCents: 500,
        totalCents: 5004,
        appliedCode: 'SAVE10',
      });
    });
  });

  describe('never negative; oversized discount cannot go below shipping (AC-08, P-05, DR-10)', () => {
    test('a 100% discount leaves Total equal to Shipping', () => {
      const rules = rulesWith({
        SAVE10: { type: 'percentage', percentage: 100 },
      });
      const result = calculateBreakdown([item(50, 1)], 'SAVE10', rules);
      expect(result.discountCents).toBe(5000);
      expect(result.shippingCents).toBe(500);
      expect(result.totalCents).toBe(500);
    });

    test('a 100% discount on a free-shipping cart gives a Total of $0.00', () => {
      const rules = rulesWith({
        SAVE10: { type: 'percentage', percentage: 100 },
      });
      const result = calculateBreakdown([item(50, 1, true)], 'SAVE10', rules);
      expect(result.shippingCents).toBe(0);
      expect(result.totalCents).toBe(0);
    });

    test('an over-100% rule is capped and the Total is still never negative', () => {
      const rules = rulesWith({
        SAVE10: { type: 'percentage', percentage: 250 },
      });
      const result = calculateBreakdown([item(50, 1)], 'SAVE10', rules);
      expect(result.discountCents).toBe(5000);
      expect(result.totalCents).toBe(500);
    });

    test('an oversized fixed rule is capped at the Subtotal', () => {
      const rules = rulesWith({
        FLAT5: { type: 'fixed', amountCents: 99999 },
      });
      const result = calculateBreakdown([item(40, 1, true)], 'FLAT5', rules);
      expect(result.discountCents).toBe(4000);
      expect(result.totalCents).toBe(0);
    });

    test('the Total is never negative for any code across a range of Subtotals', () => {
      const codes: Array<PromoCodeId | null> = [
        null,
        'SAVE10',
        'FLAT5',
        'FREESHIP',
      ];
      [0.01, 0.99, 4.99, 5, 29.99, 30, 99.99, 100, 250].forEach((price) => {
        codes.forEach((code) => {
          const result = calculateBreakdown([item(price, 1)], code);
          expect(result.totalCents).toBeGreaterThanOrEqual(
            result.shippingCents
          );
          expect(result.totalCents).toBeGreaterThanOrEqual(0);
        });
      });
    });
  });

  describe('empty cart', () => {
    test('has a Subtotal, Discount, Shipping and Total of zero', () => {
      expect(calculateBreakdown([], null)).toEqual({
        subtotalCents: 0,
        discountCents: 0,
        shippingCents: 0,
        totalCents: 0,
        appliedCode: null,
      });
      expect(calculateBreakdown([], 'SAVE10').totalCents).toBe(0);
      expect(calculateBreakdown([], 'FREESHIP').totalCents).toBe(0);
    });

    test('a cart whose lines are all at quantity 0 is empty too: no shipping, Total $0.00 (R-01)', () => {
      const zeroQuantity = [item(50, 0), item(20, 0, true)];
      expect(calculateBreakdown(zeroQuantity, null)).toEqual({
        subtotalCents: 0,
        discountCents: 0,
        shippingCents: 0,
        totalCents: 0,
        appliedCode: null,
      });
      expect(calculateBreakdown(zeroQuantity, 'SAVE10').totalCents).toBe(0);
    });

    test('a quantity-0 line does not change shipping for the lines that remain (R-01)', () => {
      // The remaining line is not free-shipping, so the flat fee applies. The
      // quantity-0 free-shipping line must not make the cart ship free.
      const mixed = [item(20, 1), item(5, 0, true)];
      expect(calculateBreakdown(mixed, null).shippingCents).toBe(500);
    });

    test('a quantity-0 paid line does not take free shipping away from a free-shipping line that is bought (R-01)', () => {
      const bought = [item(20, 1, true), item(15, 0, false)];
      expect(calculateBreakdown(bought, null).shippingCents).toBe(0);
    });
  });
});
