import { ICartProduct } from 'models';
import { calculateDiscount } from './discount';
import { PROMO_CODES } from './promoCodes';
import { calculateShipping } from './shipping';
import { computeSubtotalCents } from './subtotal';
import { PromoCodeConfig, PromoCodeId } from './types';

type BreakdownItem = Pick<
  ICartProduct,
  'price' | 'quantity' | 'isFreeShipping'
>;

export interface IBreakdown {
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  totalCents: number;
  appliedCode: PromoCodeId | null;
}

// Itemized pricing in integer cents (REQ-05, D-23):
// Total = Subtotal - Discount + Shipping.
//
// The "never below shipping, never negative" guarantee (AC-08, P-05, DR-10)
// lives in one place: calculateDiscount caps the discount at the Subtotal, so
// Subtotal - Discount >= 0 and Total >= Shipping >= 0 by construction. It is
// deliberately not repeated here.
export const calculateBreakdown = (
  items: BreakdownItem[],
  code: PromoCodeId | null,
  rules: PromoCodeConfig = PROMO_CODES
): IBreakdown => {
  const subtotalCents = computeSubtotalCents(items);
  const discountCents = calculateDiscount(code, subtotalCents, rules);
  // Shipping reads the pre-discount Subtotal (D-07).
  // Only lines that are actually bought count: a quantity-0 line is not in the
  // order, so it neither adds shipping to an empty cart nor takes free shipping
  // away (R-01, DR-05). An empty list ships for $0.00.
  const shippingCents = calculateShipping(
    items.filter((item) => item.quantity > 0),
    code,
    subtotalCents
  );

  return {
    subtotalCents,
    discountCents,
    shippingCents,
    totalCents: subtotalCents - discountCents + shippingCents,
    appliedCode: code,
  };
};
