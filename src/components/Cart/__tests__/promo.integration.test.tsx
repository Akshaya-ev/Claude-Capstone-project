import { fireEvent, screen, within } from '@testing-library/react';
import { ICartProduct } from 'models';
import { CartProvider, useCart } from 'contexts/cart-context';
import { mockCartProducts } from 'utils/test/mocks';
import { renderWithThemeProvider } from 'utils/test/test-utils';

import Cart from '..';

// Integration tests for AC-01..AC-08 (requirements 7.1) and the accepted
// proposed criteria P-01..P-06. They use the real provider and the real Cart.

// Real skus (they have cart images); each product needs its own.
const SKUS: Record<number, number> = {
  1: 10547961582846888,
  2: 10686354557628304,
};

const product = (
  id: number,
  price: number,
  quantity = 1,
  isFreeShipping = false
): ICartProduct => ({
  ...mockCartProducts[0],
  id,
  sku: SKUS[id], // the sku is the React key and names the product image
  price,
  quantity,
  isFreeShipping,
});

// Test-only controls: open the cart and change it, one product per button.
const Controls = ({ items }: { items: ICartProduct[] }) => {
  const {
    openCart,
    addProduct,
    removeProduct,
    increaseProductQuantity,
    decreaseProductQuantity,
  } = useCart();
  return (
    <>
      <button onClick={openCart}>open cart</button>
      {items.map((item) => (
        <span key={item.id}>
          <button onClick={() => addProduct(item)}>add {item.id}</button>
          <button onClick={() => removeProduct(item)}>drop {item.id}</button>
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

const setup = (items: ICartProduct[]) =>
  renderWithThemeProvider(
    <CartProvider>
      <Controls items={items} />
      <Cart />
    </CartProvider>
  );

const click = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }));
const row = (name: string | RegExp) =>
  within(screen.getByRole('group', { name }));
const applyCode = (text: string) => {
  fireEvent.change(screen.getByLabelText('Promo code'), {
    target: { value: text },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
};
const message = () => screen.getByRole('alert');
const appliedGroup = () =>
  screen.queryByRole('group', { name: 'Applied promo code' });

// Adds the items and opens the cart.
const openWith = (...items: ICartProduct[]) => {
  setup(items);
  items.forEach((item) => click(`add ${item.id}`));
  click('open cart');
};

// What the shopper sees in the breakdown.
const amounts = () => ({
  subtotal: row('Subtotal').getByText(/\$/).textContent,
  discount: row(/^Discount/).getByText(/\$/).textContent,
  shipping: row('Shipping').getByText(/\$/).textContent,
  total: row('Total').getByText(/\$/).textContent,
});

describe('[integration] - promo code and pricing breakdown', () => {
  describe('AC-01: input, Apply and breakdown are visible only when the cart has items', () => {
    test('Given an item, when the cart opens, then input, Apply and breakdown show', () => {
      openWith(product(1, 50));
      expect(screen.getByLabelText('Promo code')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Apply' })).toBeInTheDocument();
      expect(
        screen.getByRole('group', { name: 'Pricing breakdown' })
      ).toBeInTheDocument();
    });

    test('Given an empty cart, then the promo input is not available', () => {
      openWith();
      expect(screen.queryByLabelText('Promo code')).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Apply' })
      ).not.toBeInTheDocument();
    });

    test('P-04: when the cart becomes empty, the input is no longer available', () => {
      openWith(product(1, 50));
      expect(screen.getByLabelText('Promo code')).toBeInTheDocument();
      click('drop 1');
      expect(screen.queryByLabelText('Promo code')).not.toBeInTheDocument();
    });
  });

  describe('AC-02: SAVE10 on a $50.00 Subtotal', () => {
    test('shows -$5.00, reduces the Total by $5.00 plus shipping, and names the code', () => {
      openWith(product(1, 50));
      expect(amounts()).toEqual({
        subtotal: '$50.00',
        discount: '$0.00',
        shipping: '$5.00',
        total: '$55.00',
      });

      applyCode('SAVE10');

      expect(amounts()).toEqual({
        subtotal: '$50.00',
        discount: '−$5.00',
        shipping: '$5.00',
        total: '$50.00',
      });
      expect(message()).toHaveTextContent(
        'Promo code "SAVE10" applied successfully.'
      );
    });

    test('P-01: the code is matched ignoring case and spaces, and shown in canonical form', () => {
      openWith(product(1, 50));
      applyCode('  save10 ');
      expect(message()).toHaveTextContent(
        'Promo code "SAVE10" applied successfully.'
      );
      expect(
        within(appliedGroup() as HTMLElement).getByText('SAVE10')
      ).toBeInTheDocument();
    });
  });

  describe('AC-03: an unknown code', () => {
    test('shows "Promo code is not valid" and leaves the amounts unchanged', () => {
      openWith(product(1, 50));
      const before = amounts();

      applyCode('ABC123');

      expect(message()).toHaveTextContent('Promo code is not valid');
      expect(amounts()).toEqual(before);
      expect(appliedGroup()).not.toBeInTheDocument();
    });
  });

  describe('AC-04: FLAT5 below its $30.00 minimum', () => {
    test('is rejected with the exact shortfall and no discount', () => {
      openWith(product(1, 20));
      const before = amounts();

      applyCode('FLAT5');

      expect(message()).toHaveTextContent('Add $10.00 more to use this code');
      expect(amounts()).toEqual(before);
      expect(appliedGroup()).not.toBeInTheDocument();
    });

    test('a non-whole-dollar shortfall is exact too (D-16)', () => {
      openWith(product(1, 29.99));
      applyCode('FLAT5');
      expect(message()).toHaveTextContent('Add $0.01 more to use this code');
    });
  });

  describe('AC-05: only one code at a time', () => {
    test('Given SAVE10, when FREESHIP is applied, then only FREESHIP is active', () => {
      openWith(product(1, 50));
      applyCode('SAVE10');
      applyCode('FREESHIP');

      const applied = within(appliedGroup() as HTMLElement);
      expect(applied.getByText('FREESHIP')).toBeInTheDocument();
      expect(applied.queryByText('SAVE10')).not.toBeInTheDocument();
      // SAVE10's discount is gone and not combined; FREESHIP removes shipping.
      expect(amounts()).toEqual({
        subtotal: '$50.00',
        discount: '$0.00',
        shipping: '$0.00',
        total: '$50.00',
      });
    });

    test('Given FLAT5, when SAVE10 is applied, then the discounts are not combined', () => {
      openWith(product(1, 50));
      applyCode('FLAT5');
      applyCode('SAVE10');
      // 10% of $50.00 only; not $5.00 + $5.00.
      expect(amounts().discount).toBe('−$5.00');
      expect(amounts().total).toBe('$50.00');
    });
  });

  describe('AC-06: shipping', () => {
    test('Given every item is free-shipping, then Shipping is $0.00', () => {
      openWith(product(1, 10, 1, true), product(2, 20, 1, true));
      expect(amounts().shipping).toBe('$0.00');
      expect(amounts().total).toBe('$30.00');
    });

    test('Given a mixed cart, then the flat fee is shown', () => {
      openWith(product(1, 10, 1, true), product(2, 20, 1, false));
      expect(amounts().shipping).toBe('$5.00');
      expect(amounts().total).toBe('$35.00');
    });

    test('Given FREESHIP, then Shipping is $0.00 whatever the items', () => {
      openWith(product(1, 20, 1, false));
      expect(amounts().shipping).toBe('$5.00');
      applyCode('FREESHIP');
      expect(amounts().shipping).toBe('$0.00');
      expect(amounts().total).toBe('$20.00');
    });
  });

  describe('AC-07: automatic removal when the cart stops qualifying', () => {
    test('Given FLAT5 on $35.00, when a line is removed and the Subtotal falls below $30.00, then the code is removed, the Discount is $0.00 and the shopper is told why (D-15)', () => {
      openWith(product(1, 20), product(2, 15));
      expect(amounts().subtotal).toBe('$35.00');
      applyCode('FLAT5');
      expect(amounts().discount).toBe('−$5.00');

      click('drop 2');

      expect(appliedGroup()).not.toBeInTheDocument();
      expect(amounts().subtotal).toBe('$20.00');
      expect(amounts().discount).toBe('$0.00');
      expect(message()).toHaveTextContent(
        'Promo code "FLAT5" was removed because the cart no longer meets the eligibility requirements.'
      );
      // The input stays available because the cart still has items.
      expect(screen.getByLabelText('Promo code')).toBeInTheDocument();
    });

    test('P-02: the same happens on a quantity decrease', () => {
      openWith(product(1, 17.5, 2));
      expect(amounts().subtotal).toBe('$35.00');
      applyCode('FLAT5');

      click('less 1');

      expect(appliedGroup()).not.toBeInTheDocument();
      expect(amounts().subtotal).toBe('$17.50');
      expect(amounts().discount).toBe('$0.00');
    });

    test('P-03: SAVE10 stays, and re-prices, while items remain', () => {
      openWith(product(1, 20), product(2, 15));
      applyCode('SAVE10');
      click('drop 2');
      expect(
        within(appliedGroup() as HTMLElement).getByText('SAVE10')
      ).toBeInTheDocument();
      expect(amounts().discount).toBe('−$2.00');
    });

    test('D-17, D-36: emptying the cart removes the code with the empty-cart message', () => {
      openWith(product(1, 50));
      applyCode('SAVE10');
      click('drop 1');
      expect(appliedGroup()).not.toBeInTheDocument();
      expect(amounts().discount).toBe('$0.00');
      expect(message()).toHaveTextContent(
        'Promo code removed because the cart is empty.'
      );
    });

    test('D-37: the removal message clears on the next cart change', () => {
      openWith(product(1, 20), product(2, 15));
      applyCode('FLAT5');
      click('drop 2');
      expect(message()).not.toBeEmptyDOMElement();
      click('more 1');
      expect(message()).toBeEmptyDOMElement();
    });
  });

  describe('a cart whose only line is at quantity 0 (R-01)', () => {
    test('shows $0.00 everywhere, no installment hint, and no promo input', () => {
      openWith(product(1, 50));
      click('less 1'); // the UI disables the minus button at 1; this is a non-UI caller

      expect(amounts()).toEqual({
        subtotal: '$0.00',
        discount: '$0.00',
        shipping: '$0.00',
        total: '$0.00',
      });
      expect(screen.queryByText(/OR UP TO/)).not.toBeInTheDocument();
      expect(screen.queryByLabelText('Promo code')).not.toBeInTheDocument();
    });
  });

  describe('AC-08: Remove and the Total', () => {
    test('Given a code, when Remove is clicked, then the breakdown reverts', () => {
      openWith(product(1, 50));
      const before = amounts();
      applyCode('SAVE10');
      expect(amounts()).not.toEqual(before);

      fireEvent.click(
        screen.getByRole('button', { name: 'Remove promo code SAVE10' })
      );

      expect(amounts()).toEqual(before);
      expect(appliedGroup()).not.toBeInTheDocument();
    });

    test('a discount on a free-shipping cart reduces the Total to Subtotal minus Discount', () => {
      openWith(product(1, 30, 1, true));
      applyCode('FLAT5');
      expect(amounts()).toEqual({
        subtotal: '$30.00',
        discount: '−$5.00',
        shipping: '$0.00',
        total: '$25.00',
      });
    });

    test('the Total is never negative, even for a one-cent cart with a discount code', () => {
      openWith(product(1, 0.01, 1, true));
      applyCode('SAVE10');
      expect(amounts().total).toBe('$0.01');
    });

    // The oversized-discount floor (100% or more) cannot be reached with the
    // shipped codes, so it is tested with injected rules in discount.test.ts
    // and breakdown.test.ts (plan T-04, T-07).

    // The Checkout confirmation (AC-08, D-38) and the installment hint on the
    // final Total (P-07, D-39 to D-41) are tested in Cart.checkout.test.tsx.
  });

  describe('P-06: a rejected code leaves the applied one active (D-33)', () => {
    test('SAVE10 stays applied after an unknown code', () => {
      openWith(product(1, 50));
      applyCode('SAVE10');
      applyCode('ABC123');
      expect(message()).toHaveTextContent('Promo code is not valid');
      expect(
        within(appliedGroup() as HTMLElement).getByText('SAVE10')
      ).toBeInTheDocument();
      expect(amounts().discount).toBe('−$5.00');
    });
  });
});
