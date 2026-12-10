import {
  calculateBreakdown,
  computeSubtotalCents,
  hasItems,
  reconcileCode,
  validateCode,
  validationMessage,
} from 'utils/pricing';
import { useCartContext } from './CartContextProvider';

// Promo behavior for the cart: apply, remove, and the derived breakdown.
// Every rule lives in utils/pricing; this hook only connects it to the context.
const usePromoCode = () => {
  const {
    products,
    appliedPromoCode,
    setAppliedPromoCode,
    promoMessage,
    setPromoMessage,
  } = useCartContext();

  const itemsPresent = hasItems(products);
  const subtotalCents = computeSubtotalCents(products);

  // Derived layer (DR-04): the provider effect removes an ineligible code, but
  // only after a render. This keeps a stale code from showing a discount for
  // that one frame. It uses the same reconcileCode, cents Subtotal and
  // hasItems as the effect, so the two can never disagree.
  const effectiveCode =
    appliedPromoCode &&
    reconcileCode(appliedPromoCode, subtotalCents, itemsPresent)
      ? appliedPromoCode
      : null;

  const breakdown = calculateBreakdown(products, effectiveCode);

  const applyPromoCode = (raw: string) => {
    // The input is hidden for an empty cart (D-21) and Apply is disabled for
    // empty input (D-18). Both are no-ops with no message, as a safety net.
    if (!itemsPresent || raw.trim() === '') return;

    const result = validateCode(raw, subtotalCents);

    if (result.valid) {
      // A new valid code replaces the current one (REQ-04, AC-05).
      setAppliedPromoCode(result.code);
    }
    // A rejected code leaves the previous code active (D-33, AC-03).
    // Message: success for a valid code, otherwise not valid or the shortfall.
    setPromoMessage(validationMessage(result));
  };

  const removePromoCode = () => {
    setAppliedPromoCode(null);
    setPromoMessage(null);
  };

  return {
    appliedPromoCode: effectiveCode,
    promoMessage,
    breakdown,
    applyPromoCode,
    removePromoCode,
  };
};

export default usePromoCode;
