import { installmentCents } from '..';

describe('installmentCents (D-39, D-40)', () => {
  test('divides the Total by the installments', () => {
    expect(installmentCents(9000, 9)).toBe(1000);
  });

  test('rounds half up in integer cents (D-13)', () => {
    expect(installmentCents(5500, 9)).toBe(611); // 611.11
    expect(installmentCents(5000, 9)).toBe(556); // 555.55
    expect(installmentCents(9, 2)).toBe(5); // 4.5 is a tie: up
    expect(installmentCents(101, 2)).toBe(51); // 50.5 is a tie: up
    expect(installmentCents(100, 3)).toBe(33); // 33.33
    expect(installmentCents(200, 3)).toBe(67); // 66.67
  });

  test('a single installment is the Total itself', () => {
    expect(installmentCents(1234, 1)).toBe(1234);
  });

  test('a zero Total gives zero', () => {
    expect(installmentCents(0, 9)).toBe(0);
  });

  test('returns an integer number of cents', () => {
    [1, 7, 99, 1001, 5505].forEach((cents) => {
      [1, 2, 3, 7, 9, 12].forEach((n) => {
        expect(Number.isInteger(installmentCents(cents, n))).toBe(true);
      });
    });
  });

  test('no installments gives zero rather than dividing by zero', () => {
    expect(installmentCents(5000, 0)).toBe(0);
  });
});
