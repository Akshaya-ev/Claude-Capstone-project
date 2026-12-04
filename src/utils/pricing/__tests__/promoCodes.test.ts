import { PROMO_CODES } from '../promoCodes';

describe('[pricing] - PROMO_CODES config', () => {
  test('defines exactly the three approved codes (D-01)', () => {
    expect(Object.keys(PROMO_CODES).sort()).toEqual([
      'FLAT5',
      'FREESHIP',
      'SAVE10',
    ]);
  });

  test('SAVE10 is a 10% percentage discount', () => {
    expect(PROMO_CODES.SAVE10).toMatchObject({
      type: 'percentage',
      percentage: 10,
    });
  });

  test('FLAT5 is a fixed 500 cent discount with a 3000 cent minimum (D-01, D-12)', () => {
    expect(PROMO_CODES.FLAT5).toMatchObject({
      type: 'fixed',
      amountCents: 500,
      minimumSubtotalCents: 3000,
    });
  });

  test('FREESHIP is a free shipping code', () => {
    expect(PROMO_CODES.FREESHIP).toMatchObject({ type: 'freeShipping' });
  });

  test('SAVE10 and FREESHIP have no minimum set (OQ-10 is open)', () => {
    expect(PROMO_CODES.SAVE10.minimumSubtotalCents).toBeUndefined();
    expect(PROMO_CODES.FREESHIP.minimumSubtotalCents).toBeUndefined();
  });

  test('no code has any expiry field (D-02, OQ-11: no expiry support)', () => {
    Object.values(PROMO_CODES).forEach((rule) => {
      expect(Object.keys(rule)).not.toContain('expiresAt');
      expect(Object.keys(rule)).not.toContain('expiry');
    });
  });
});
