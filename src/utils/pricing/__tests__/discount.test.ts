import { calculateDiscount, percentOfCents } from '../discount';
import { PROMO_CODES } from '../promoCodes';
import { PromoCodeConfig } from '../types';

describe('[pricing] - percentOfCents (round half up, D-13)', () => {
  test('10% of 1234 cents is 123 (123.4 rounds down)', () => {
    expect(percentOfCents(1234, 10)).toBe(123);
  });

  test('10% of 1235 cents is 124 (123.5 rounds up)', () => {
    expect(percentOfCents(1235, 10)).toBe(124);
  });

  test('odd-cent boundaries: 1 -> 0, 5 -> 1, 15 -> 2', () => {
    expect(percentOfCents(1, 10)).toBe(0);
    expect(percentOfCents(5, 10)).toBe(1);
    expect(percentOfCents(15, 10)).toBe(2);
  });

  test('is parameterised by the percentage, not hard-coded to 10', () => {
    expect(percentOfCents(1000, 15)).toBe(150);
    expect(percentOfCents(1000, 100)).toBe(1000);
    expect(percentOfCents(1000, 0)).toBe(0);
  });

  test('returns an integer number of cents', () => {
    expect(Number.isInteger(percentOfCents(9999, 10))).toBe(true);
  });
});

describe('[pricing] - calculateDiscount', () => {
  test('SAVE10 on a $50.00 Subtotal is 500 cents (AC-02)', () => {
    expect(calculateDiscount('SAVE10', 5000)).toBe(500);
  });

  test('SAVE10 applies to the Subtotal only and rounds half up (D-10, D-13)', () => {
    expect(calculateDiscount('SAVE10', 1234)).toBe(123);
    expect(calculateDiscount('SAVE10', 1235)).toBe(124);
  });

  test('FLAT5 is a fixed 500 cents (D-01)', () => {
    expect(calculateDiscount('FLAT5', 3000)).toBe(500);
    expect(calculateDiscount('FLAT5', 10000)).toBe(500);
  });

  test('FREESHIP gives no money discount', () => {
    expect(calculateDiscount('FREESHIP', 5000)).toBe(0);
  });

  test('no applied code gives no discount', () => {
    expect(calculateDiscount(null, 5000)).toBe(0);
  });

  test('an empty Subtotal gives no discount', () => {
    expect(calculateDiscount('SAVE10', 0)).toBe(0);
    expect(calculateDiscount('FLAT5', 0)).toBe(0);
  });

  test('eligibility (minimum spend) is not checked here, only the amount', () => {
    // validateCode / reconcileCode own the minimum rule (T-05, T-08).
    expect(calculateDiscount('FLAT5', 2000)).toBe(500);
  });

  describe('oversized discounts are capped at the Subtotal (P-05, AC-08)', () => {
    const rulesWith = (overrides: Partial<PromoCodeConfig>): PromoCodeConfig => ({
      ...PROMO_CODES,
      ...overrides,
    });

    test('an injected 100% rule discounts exactly the Subtotal', () => {
      const rules = rulesWith({
        SAVE10: { type: 'percentage', percentage: 100 },
      });
      expect(calculateDiscount('SAVE10', 4321, rules)).toBe(4321);
    });

    test('an injected over-100% rule is still capped at the Subtotal', () => {
      const rules = rulesWith({
        SAVE10: { type: 'percentage', percentage: 150 },
      });
      expect(calculateDiscount('SAVE10', 4321, rules)).toBe(4321);
    });

    test('an injected fixed rule larger than the Subtotal is capped', () => {
      const rules = rulesWith({
        FLAT5: { type: 'fixed', amountCents: 10000 },
      });
      expect(calculateDiscount('FLAT5', 3000, rules)).toBe(3000);
    });

    test('the real FLAT5 cannot exceed a tiny Subtotal either', () => {
      expect(calculateDiscount('FLAT5', 300)).toBe(300);
    });

    test('the discount is never negative', () => {
      expect(calculateDiscount('FLAT5', -100)).toBe(0);
    });
  });

  test('uses PROMO_CODES by default and an injected rule object when given', () => {
    const rules: PromoCodeConfig = {
      ...PROMO_CODES,
      SAVE10: { type: 'percentage', percentage: 20 },
    };
    expect(calculateDiscount('SAVE10', 5000)).toBe(500);
    expect(calculateDiscount('SAVE10', 5000, rules)).toBe(1000);
  });
});
