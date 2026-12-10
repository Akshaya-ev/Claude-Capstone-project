import { meetsMinimum } from './eligibility';
import { normalizeCode } from './normalizeCode';
import { PROMO_CODES } from './promoCodes';
import { PromoCodeConfig, PromoCodeId } from './types';

export type ValidationResult =
  | { valid: true; code: PromoCodeId }
  | { valid: false; reason: 'not_found' }
  | { valid: false; reason: 'below_minimum'; shortfallCents: number };

// Validates an entered code against the pre-discount Subtotal (REQ-02).
// - Matching ignores case and surrounding spaces; the returned code is the
//   canonical uppercase name (D-35).
// - Unknown, empty or whitespace-only input is `not_found` (AC-03). The UI
//   disables Apply for empty input (D-18); this is a defensive fallback.
// - A code below its minimum is `below_minimum` with the exact shortfall in
//   cents (AC-04, D-11, D-12, D-16). The message text is built elsewhere (T-09).
// Expiry is not supported (D-02, D-32).
export const validateCode = (
  raw: string,
  subtotalCents: number,
  rules: PromoCodeConfig = PROMO_CODES
): ValidationResult => {
  const normalized = normalizeCode(raw);

  // Own-property check, so names such as "constructor" are never codes.
  if (!Object.prototype.hasOwnProperty.call(rules, normalized)) {
    return { valid: false, reason: 'not_found' };
  }

  const code = normalized as PromoCodeId;
  const rule = rules[code];

  if (!meetsMinimum(rule, subtotalCents)) {
    return {
      valid: false,
      reason: 'below_minimum',
      // meetsMinimum is false only when a minimum is defined.
      shortfallCents: (rule.minimumSubtotalCents as number) - subtotalCents,
    };
  }

  return { valid: true, code };
};
