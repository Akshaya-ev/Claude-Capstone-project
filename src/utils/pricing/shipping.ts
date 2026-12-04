import { ICartProduct } from 'models';
import { PromoCodeId } from './types';

type ShippingItem = Pick<ICartProduct, 'isFreeShipping'>;

// D-05: flat fee $5.00. D-06, D-08: free at a Subtotal of $100.00 or more.
export const FLAT_SHIPPING_CENTS = 500;
export const FREE_SHIPPING_THRESHOLD_CENTS = 10000;

// Shipping in cents. Any one free-shipping condition makes it $0.00 (D-09):
// all items flagged isFreeShipping, FREESHIP active, or the pre-discount
// Subtotal meets the threshold (D-07, inclusive per D-08).
export const calculateShipping = (
  items: ShippingItem[],
  code: PromoCodeId | null,
  subtotalCents: number
): number => {
  // Explicit rule: an empty cart has no shipping. Do not rely on every()
  // being vacuously true for [] (DR-03).
  if (items.length === 0) return 0;

  const allItemsShipFree = items.every((item) => item.isFreeShipping);
  const freeShippingCode = code === 'FREESHIP';
  const thresholdMet = subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS;

  return allItemsShipFree || freeShippingCode || thresholdMet
    ? 0
    : FLAT_SHIPPING_CENTS;
};
