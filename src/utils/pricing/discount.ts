import { PROMO_CODES } from './promoCodes';
import { PromoCodeConfig, PromoCodeId } from './types';

// Percentage of an integer cent amount, rounded half up to a whole cent
// (D-13). Integer math only: avoids binary float errors at exact .5 values.
export const percentOfCents = (cents: number, percentage: number): number =>
  Math.floor((cents * percentage + 50) / 100);

// Discount in cents for the applied code, never above the Subtotal and never
// negative (AC-08, P-05). The minimum-spend rule is NOT checked here: it is
// owned by validateCode and reconcileCode. `rules` can be injected so a 100% or
// oversized rule can be tested without changing PROMO_CODES.
export const calculateDiscount = (
  code: PromoCodeId | null,
  subtotalCents: number,
  rules: PromoCodeConfig = PROMO_CODES
): number => {
  if (!code) return 0;

  const rule = rules[code];
  let discount = 0;

  if (rule.type === 'percentage') {
    discount = percentOfCents(subtotalCents, rule.percentage);
  } else if (rule.type === 'fixed') {
    discount = rule.amountCents;
  }

  return Math.max(0, Math.min(discount, subtotalCents));
};
