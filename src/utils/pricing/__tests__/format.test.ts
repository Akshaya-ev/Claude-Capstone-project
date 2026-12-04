import { formatCents } from '../format';

describe('[pricing] - formatCents (two decimals, no space after the symbol, D-16, D-22)', () => {
  test('formats whole and fractional dollars with two decimals', () => {
    expect(formatCents(1000)).toBe('$10.00');
    expect(formatCents(1)).toBe('$0.01');
    expect(formatCents(0)).toBe('$0.00');
    expect(formatCents(12345)).toBe('$123.45');
    expect(formatCents(2999)).toBe('$29.99');
    expect(formatCents(10000)).toBe('$100.00');
  });

  test('every whole-cent amount from 0 to 3000 prints exactly', () => {
    for (let cents = 0; cents <= 3000; cents += 1) {
      const dollars = Math.floor(cents / 100);
      const rest = String(cents % 100).padStart(2, '0');
      expect(formatCents(cents)).toBe(`$${dollars}.${rest}`);
    }
  });

  test('uses the existing formatPrice, so BRL swaps the dot for a comma', () => {
    expect(formatCents(1090, 'R$', 'BRL')).toBe('R$10,90');
  });

  test('a different symbol can be passed with the default currency id', () => {
    expect(formatCents(1000, 'US$')).toBe('US$10.00');
  });
});
