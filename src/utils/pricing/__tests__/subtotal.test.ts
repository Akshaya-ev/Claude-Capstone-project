import { mockCartProducts } from 'utils/test/mocks';
import { computeSubtotalCents } from '../subtotal';

const item = (price: number, quantity: number) => ({ price, quantity });

describe('[pricing] - computeSubtotalCents', () => {
  test('returns 0 for an empty cart', () => {
    expect(computeSubtotalCents([])).toBe(0);
  });

  test('matches the existing mock cart total of 50.05 as integer cents', () => {
    expect(computeSubtotalCents(mockCartProducts)).toBe(5005);
  });

  test('always returns an integer number of cents', () => {
    const cents = computeSubtotalCents(mockCartProducts);
    expect(Number.isInteger(cents)).toBe(true);
  });

  test('converts each unit price once, then multiplies by integer quantity', () => {
    expect(computeSubtotalCents([item(10.9, 3)])).toBe(3270);
    expect(computeSubtotalCents([item(0.1, 3), item(0.2, 1)])).toBe(50);
  });

  test('is not thrown off by float error that a plain float sum has', () => {
    // 0.1 + 0.2 is 0.30000000000000004 as a float sum.
    expect(computeSubtotalCents([item(0.1, 1), item(0.2, 1)])).toBe(30);
  });

  test('lands exactly on the 3000 and 10000 cent boundaries (DR-01)', () => {
    // 10.9 + 13.25 + 5.85 = 30.00 exactly in cents.
    expect(
      computeSubtotalCents([item(10.9, 1), item(13.25, 1), item(5.85, 1)])
    ).toBe(3000);
    // 25.9 x 2 + 22.5 x 1 + 25.7 = 100.00
    expect(
      computeSubtotalCents([item(25.9, 2), item(22.5, 1), item(25.7, 1)])
    ).toBe(10000);
  });

  test('handles quantity 0 as no contribution', () => {
    expect(computeSubtotalCents([item(10.9, 0)])).toBe(0);
  });
});
