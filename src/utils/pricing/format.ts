import formatPrice from '../formatPrice';

// Whole cents to display text: the currency symbol, no space, two decimals
// (D-16, D-22), through the existing formatPrice so display rules stay in one
// place. A whole-cent value divided by 100 has at most two decimals, so
// toFixed(2) prints it exactly.
export const formatCents = (
  cents: number,
  currencyFormat: string = '$',
  currencyId: string = 'USD'
): string => `${currencyFormat}${formatPrice(cents / 100, currencyId)}`;
