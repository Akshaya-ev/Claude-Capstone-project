import { meetsMinimum } from './eligibility';
import { PROMO_CODES } from './promoCodes';
import { PromoCodeConfig, PromoCodeId } from './types';

// Re-validation of the applied code when the cart changes (REQ-07, AC-07).
// Returns true if the code stays eligible and false if it must be removed.
//
// - No applied code: nothing to keep, false.
// - No items: removed (D-17), whatever the Subtotal says.
// - Otherwise: kept while the pre-discount Subtotal meets the code's minimum,
//   inclusive (D-12). Codes without a minimum are kept.
//
// Both the effect and the derived layer must call this with the same cents
// Subtotal from computeSubtotalCents and the same hasItems result (DR-04).
// `rules` can be injected so a minimum can be tested without changing the
// real config.
export const reconcileCode = (
  code: PromoCodeId | null,
  subtotalCents: number,
  itemsPresent: boolean,
  rules: PromoCodeConfig = PROMO_CODES
): boolean => {
  if (!code || !itemsPresent) return false;
  return meetsMinimum(rules[code], subtotalCents);
};
