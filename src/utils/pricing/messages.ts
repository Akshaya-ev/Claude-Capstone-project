import formatPrice from '../formatPrice';
import { PromoCodeId } from './types';
import { ValidationResult } from './validateCode';

// Every user-facing promo string lives here, in one place (R-09).
// `{CODE}` is always the canonical uppercase name (D-35, A-05).

// D-14
export const successMessage = (code: PromoCodeId): string =>
  `Promo code "${code}" applied successfully.`;

// D-15: the code no longer meets its eligibility requirements.
export const ineligibleRemovalMessage = (code: PromoCodeId): string =>
  `Promo code "${code}" was removed because the cart no longer meets the eligibility requirements.`;

// D-36: exact text, no code name.
export const emptyCartRemovalMessage = (): string =>
  'Promo code removed because the cart is empty.';

// D-17: an empty cart gets the D-36 text, any other removal gets D-15.
export const removalMessage = (
  code: PromoCodeId,
  itemsPresent: boolean
): string =>
  itemsPresent ? ineligibleRemovalMessage(code) : emptyCartRemovalMessage();

// AC-03: exact text, no trailing period.
export const notValidMessage = (): string => 'Promo code is not valid';

// AC-04, D-16: the exact shortfall, two decimals, no space after the symbol.
// The shortfall is whole cents, so cents / 100 has at most two decimals and
// formatPrice (toFixed(2)) prints it exactly.
export const shortfallMessage = (
  shortfallCents: number,
  currencyFormat: string = '$'
): string =>
  `Add ${currencyFormat}${formatPrice(
    shortfallCents / 100,
    'USD'
  )} more to use this code`;

// Message for the result of validateCode.
export const validationMessage = (result: ValidationResult): string => {
  if (result.valid) return successMessage(result.code);
  if (result.reason === 'below_minimum') {
    return shortfallMessage(result.shortfallCents);
  }
  return notValidMessage();
};
