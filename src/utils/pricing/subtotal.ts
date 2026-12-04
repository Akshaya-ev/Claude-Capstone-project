import { ICartProduct } from 'models';

type SubtotalItem = Pick<ICartProduct, 'price' | 'quantity'>;

// Each unit price is converted to cents once, then multiplied by the integer
// quantity (DR-01). Every eligibility check and the displayed Subtotal use this
// value, never the float `total.totalPrice`.
export const computeSubtotalCents = (items: SubtotalItem[]): number =>
  items.reduce(
    (sum, item) => sum + Math.round(item.price * 100) * item.quantity,
    0
  );
