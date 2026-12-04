import { hasItems, meetsMinimum } from '../eligibility';
import { PROMO_CODES } from '../promoCodes';

describe('[pricing] - hasItems (single definition of "empty", DR-03, DR-05)', () => {
  test('an empty list has no items', () => {
    expect(hasItems([])).toBe(false);
  });

  test('a product with a positive quantity counts as an item', () => {
    expect(hasItems([{ quantity: 1 }])).toBe(true);
    expect(hasItems([{ quantity: 3 }])).toBe(true);
  });

  test('a product with quantity 0 does not count (no floor in decreaseProductQuantity)', () => {
    expect(hasItems([{ quantity: 0 }])).toBe(false);
    expect(hasItems([{ quantity: 0 }, { quantity: 0 }])).toBe(false);
  });

  test('one product with quantity is enough', () => {
    expect(hasItems([{ quantity: 0 }, { quantity: 2 }])).toBe(true);
  });

  test('a negative quantity does not count', () => {
    expect(hasItems([{ quantity: -1 }])).toBe(false);
  });
});

describe('[pricing] - meetsMinimum (inclusive, pre-discount Subtotal, D-11, D-12)', () => {
  test('a rule with no minimum is always met', () => {
    expect(meetsMinimum(PROMO_CODES.SAVE10, 1)).toBe(true);
    expect(meetsMinimum(PROMO_CODES.FREESHIP, 0)).toBe(true);
  });

  test('FLAT5 needs 3000 cents: 2999 fails, 3000 passes, 3001 passes', () => {
    expect(meetsMinimum(PROMO_CODES.FLAT5, 2999)).toBe(false);
    expect(meetsMinimum(PROMO_CODES.FLAT5, 3000)).toBe(true);
    expect(meetsMinimum(PROMO_CODES.FLAT5, 3001)).toBe(true);
  });

  test('an injected minimum is respected', () => {
    const rule = {
      type: 'percentage',
      percentage: 10,
      minimumSubtotalCents: 5000,
    } as const;
    expect(meetsMinimum(rule, 4999)).toBe(false);
    expect(meetsMinimum(rule, 5000)).toBe(true);
  });
});
