import {
  calculateShipping,
  FLAT_SHIPPING_CENTS,
  FREE_SHIPPING_THRESHOLD_CENTS,
} from '../shipping';

const free = { isFreeShipping: true };
const paid = { isFreeShipping: false };

describe('[pricing] - shipping constants', () => {
  test('flat fee is $5.00 and the free-shipping threshold is $100.00 (D-05, D-06)', () => {
    expect(FLAT_SHIPPING_CENTS).toBe(500);
    expect(FREE_SHIPPING_THRESHOLD_CENTS).toBe(10000);
  });
});

describe('[pricing] - calculateShipping', () => {
  describe('items flagged isFreeShipping (AC-06)', () => {
    test('is $0.00 when every item is flagged isFreeShipping', () => {
      expect(calculateShipping([free, free], null, 5000)).toBe(0);
    });

    test('is the flat fee for a mixed cart below the threshold', () => {
      expect(calculateShipping([free, paid], null, 5000)).toBe(500);
    });

    test('is the flat fee when no item is flagged', () => {
      expect(calculateShipping([paid, paid], null, 5000)).toBe(500);
    });
  });

  describe('FREESHIP code (AC-06)', () => {
    test('is $0.00 regardless of the items', () => {
      expect(calculateShipping([paid], 'FREESHIP', 2000)).toBe(0);
      expect(calculateShipping([free, paid], 'FREESHIP', 2000)).toBe(0);
    });

    test('other codes do not change shipping', () => {
      expect(calculateShipping([paid], 'SAVE10', 5000)).toBe(500);
      expect(calculateShipping([paid], 'FLAT5', 5000)).toBe(500);
    });
  });

  describe('free-shipping threshold, inclusive, pre-discount Subtotal (D-07, D-08)', () => {
    test('99.99 pays shipping', () => {
      expect(calculateShipping([paid], null, 9999)).toBe(500);
    });

    test('exactly 100.00 ships free', () => {
      expect(calculateShipping([paid], null, 10000)).toBe(0);
    });

    test('above 100.00 ships free', () => {
      expect(calculateShipping([paid], null, 10001)).toBe(0);
    });

    test('a discount does not change whether the threshold is met', () => {
      // $105.00 pre-discount with SAVE10 (net $94.50) still ships free (D-07).
      expect(calculateShipping([paid], 'SAVE10', 10500)).toBe(0);
      expect(calculateShipping([paid], 'FLAT5', 10000)).toBe(0);
    });
  });

  describe('any one free-shipping condition is enough (D-09)', () => {
    test('threshold met on a mixed cart', () => {
      expect(calculateShipping([free, paid], null, 12000)).toBe(0);
    });

    test('FREESHIP on a cart below the threshold with paid items', () => {
      expect(calculateShipping([free, paid], 'FREESHIP', 1000)).toBe(0);
    });

    test('all items free below the threshold and with a non-shipping code', () => {
      expect(calculateShipping([free], 'SAVE10', 1000)).toBe(0);
    });
  });

  describe('empty cart (DR-03)', () => {
    test('is $0.00 by an explicit rule, not only because every() is vacuously true', () => {
      expect(calculateShipping([], null, 0)).toBe(0);
    });

    test('is $0.00 for an empty cart with a code too', () => {
      expect(calculateShipping([], 'SAVE10', 0)).toBe(0);
      expect(calculateShipping([], 'FREESHIP', 0)).toBe(0);
    });
  });
});
