import { ICartProduct } from 'models';
import { PromoRule } from './types';

// The single definition of "the cart has items" (DR-03, DR-05). A product with
// quantity 0 does not count: decreaseProductQuantity has no floor, so a
// quantity-0 line can exist. The promo UI, reconcileCode and the breakdown
// should all use this, never a separate check.
export const hasItems = (items: Pick<ICartProduct, 'quantity'>[]): boolean =>
  items.some((item) => item.quantity > 0);

// Minimum spend, in cents, checked against the pre-discount Subtotal and
// inclusive (D-11, D-12). A rule with no minimum is always met.
export const meetsMinimum = (rule: PromoRule, subtotalCents: number): boolean =>
  rule.minimumSubtotalCents === undefined ||
  subtotalCents >= rule.minimumSubtotalCents;
