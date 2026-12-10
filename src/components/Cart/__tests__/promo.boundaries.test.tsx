import { fireEvent, screen, within } from '@testing-library/react';
import { ICartProduct } from 'models';
import { CartProvider, useCart } from 'contexts/cart-context';
import { mockCartProducts } from 'utils/test/mocks';
import { renderWithThemeProvider } from 'utils/test/test-utils';

import Cart from '..';

// Boundary values through the real cart and the real quantity-change flow:
// FLAT5 at 3000 / 2999 cents (D-12, DR-04) and free shipping at 9999 / 10000
// cents (D-07, D-08), on multi-line carts with non-integer-dollar prices (DR-01).

// Real skus (they have cart images); each product needs its own.
const SKUS: Record<number, number> = {
  1: 10547961582846888,
  2: 10686354557628304,
  3: 11033926921508488,
};

const product = (id: number, price: number, quantity = 1): ICartProduct => ({
  ...mockCartProducts[0],
  id,
  sku: SKUS[id],
  price,
  quantity,
  isFreeShipping: false,
});

const Controls = ({ items }: { items: ICartProduct[] }) => {
  const {
    openCart,
    addProduct,
    increaseProductQuantity,
    decreaseProductQuantity,
  } = useCart();
  return (
    <>
      <button onClick={openCart}>open cart</button>
      {items.map((item) => (
        <span key={item.id}>
          <button onClick={() => addProduct(item)}>add {item.id}</button>
          <button onClick={() => increaseProductQuantity(item)}>
            more {item.id}
          </button>
          <button onClick={() => decreaseProductQuantity(item)}>
            less {item.id}
          </button>
        </span>
      ))}
    </>
  );
};

const click = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }));
const row = (name: string | RegExp) =>
  within(screen.getByRole('group', { name }));
const subtotal = () => row('Subtotal').getByText(/\$/).textContent;
const discount = () => row(/^Discount/).getByText(/\$/).textContent;
const shipping = () => row('Shipping').getByText(/\$/).textContent;
const total = () => row('Total').getByText(/\$/).textContent;
const message = () => screen.getByRole('alert');
const isApplied = () =>
  screen.queryByRole('group', { name: 'Applied promo code' }) !== null;
const applyCode = (text: string) => {
  fireEvent.change(screen.getByLabelText('Promo code'), {
    target: { value: text },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
};

const openWith = (...items: ICartProduct[]) => {
  renderWithThemeProvider(
    <CartProvider>
      <Controls items={items} />
      <Cart />
    </CartProvider>
  );
  items.forEach((item) => click(`add ${item.id}`));
  click('open cart');
};

describe('[boundaries] - promo code through the real cart', () => {
  describe('FLAT5 minimum on entry (D-12, AC-04)', () => {
    test('a multi-line float cart of exactly $30.00 accepts FLAT5', () => {
      // 10.90 + 13.25 + 5.85, each line a different price.
      openWith(product(1, 10.9), product(2, 13.25), product(3, 5.85));
      expect(subtotal()).toBe('$30.00');

      applyCode('FLAT5');

      expect(isApplied()).toBe(true);
      expect(discount()).toBe('−$5.00');
    });

    test('one cent less ($29.99) rejects FLAT5 with a $0.01 shortfall', () => {
      openWith(product(1, 10.9), product(2, 13.25), product(3, 5.84));
      expect(subtotal()).toBe('$29.99');

      applyCode('FLAT5');

      expect(isApplied()).toBe(false);
      expect(message()).toHaveTextContent('Add $0.01 more to use this code');
      expect(discount()).toBe('$0.00');
    });
  });

  describe('AC-07 re-validation through a real quantity decrease (D-12, DR-04)', () => {
    test('FLAT5 survives a decrease that lands on exactly $30.00 and is removed by the next one to $29.99', () => {
      // $29.98 + 3 x $0.01 = $30.01
      openWith(product(1, 29.98), product(2, 0.01, 3));
      expect(subtotal()).toBe('$30.01');
      applyCode('FLAT5');
      expect(isApplied()).toBe(true);

      click('less 2'); // $30.00: still eligible (inclusive)
      expect(subtotal()).toBe('$30.00');
      expect(isApplied()).toBe(true);
      expect(discount()).toBe('−$5.00');

      click('less 2'); // $29.99: no longer eligible
      expect(subtotal()).toBe('$29.99');
      expect(isApplied()).toBe(false);
      expect(discount()).toBe('$0.00');
      expect(message()).toHaveTextContent(
        'Promo code "FLAT5" was removed because the cart no longer meets the eligibility requirements.'
      );
    });

    test('the code is never shown applied against an ineligible Subtotal (DR-04)', () => {
      openWith(product(1, 29.98), product(2, 0.01, 2));
      expect(subtotal()).toBe('$30.00');
      applyCode('FLAT5');

      click('less 2');

      // Checked in the same step as the quantity change: no frame with the
      // old code and the new Subtotal.
      expect(subtotal()).toBe('$29.99');
      expect(discount()).toBe('$0.00');
      expect(isApplied()).toBe(false);
    });

    test('raising the quantity back does not bring the code back', () => {
      openWith(product(1, 29.98), product(2, 0.01, 2));
      applyCode('FLAT5');
      click('less 2');
      click('more 2');
      expect(subtotal()).toBe('$30.00');
      expect(isApplied()).toBe(false);
      expect(discount()).toBe('$0.00');
    });
  });

  describe('free-shipping threshold (D-07, D-08, AC-06)', () => {
    test('a multi-line float cart of $99.99 pays $5.00 shipping', () => {
      openWith(product(1, 19.99), product(2, 29.99), product(3, 50.01));
      expect(subtotal()).toBe('$99.99');
      expect(shipping()).toBe('$5.00');
      expect(total()).toBe('$104.99');
    });

    test('exactly $100.00 ships free', () => {
      openWith(product(1, 19.99), product(2, 29.99), product(3, 50.02));
      expect(subtotal()).toBe('$100.00');
      expect(shipping()).toBe('$0.00');
      expect(total()).toBe('$100.00');
    });

    test('a quantity change across the threshold updates Shipping at once', () => {
      // $99.99 -> one more $0.01 unit -> $100.00
      openWith(product(1, 99.99), product(2, 0.01));
      expect(subtotal()).toBe('$100.00');
      expect(shipping()).toBe('$0.00');

      click('less 2');
      expect(subtotal()).toBe('$99.99');
      expect(shipping()).toBe('$5.00');
    });

    test('$105.00 with SAVE10 still ships free: the threshold reads the pre-discount Subtotal (D-07)', () => {
      openWith(product(1, 105));
      applyCode('SAVE10');
      expect(discount()).toBe('−$10.50');
      expect(shipping()).toBe('$0.00');
      expect(total()).toBe('$94.50');
    });

    test('$100.00 with SAVE10 ships free even though the discounted amount is $90.00', () => {
      openWith(product(1, 100));
      applyCode('SAVE10');
      expect(shipping()).toBe('$0.00');
      expect(total()).toBe('$90.00');
    });
  });

  describe('SAVE10 rounding half up on odd cents (D-13)', () => {
    test('$12.34 gives a $1.23 discount', () => {
      openWith(product(1, 12.34));
      applyCode('SAVE10');
      expect(discount()).toBe('−$1.23');
      expect(total()).toBe('$16.11'); // 12.34 - 1.23 + 5.00
    });

    test('$12.35 gives a $1.24 discount', () => {
      openWith(product(1, 12.35));
      applyCode('SAVE10');
      expect(discount()).toBe('−$1.24');
      expect(total()).toBe('$16.11'); // 12.35 - 1.24 + 5.00
    });
  });
});
