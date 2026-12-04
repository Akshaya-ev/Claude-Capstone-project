import { fireEvent, screen } from '@testing-library/react';
import { ICartProduct } from 'models';
import { CartProvider, useCart } from 'contexts/cart-context';
import { mockCartProducts } from 'utils/test/mocks';
import { renderWithThemeProvider } from 'utils/test/test-utils';

import Cart from '.';

// T-16: the Checkout confirmation and the installment hint use the final Total
// (REQ-08, AC-08, P-07; decisions D-38 to D-41).

const product = (
  id: number,
  price: number,
  installments = 9,
  isFreeShipping = false
): ICartProduct => ({
  ...mockCartProducts[0],
  id,
  price,
  installments,
  isFreeShipping,
  quantity: 1,
});

const Controls = ({ items }: { items: ICartProduct[] }) => {
  const { openCart, addProduct } = useCart();
  return (
    <>
      <button onClick={openCart}>open cart</button>
      {items.map((item) => (
        <button key={item.id} onClick={() => addProduct(item)}>
          add {item.id}
        </button>
      ))}
    </>
  );
};

const openWith = (...items: ICartProduct[]) => {
  renderWithThemeProvider(
    <CartProvider>
      <Controls items={items} />
      <Cart />
    </CartProvider>
  );
  items.forEach((item) =>
    fireEvent.click(screen.getByRole('button', { name: `add ${item.id}` }))
  );
  fireEvent.click(screen.getByRole('button', { name: 'open cart' }));
};

const applyCode = (text: string) => {
  fireEvent.change(screen.getByLabelText('Promo code'), {
    target: { value: text },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
};
const checkout = () =>
  fireEvent.click(screen.getByRole('button', { name: 'Checkout' }));

describe('[components] - Cart checkout and installment hint (T-16)', () => {
  let alertSpy: jest.SpyInstance;

  beforeEach(() => {
    alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {});
  });

  afterEach(() => {
    alertSpy.mockRestore();
  });

  describe('Checkout confirmation (AC-08, D-38)', () => {
    test('without a code it shows the Total including shipping', () => {
      openWith(product(1, 50));
      checkout();
      expect(alertSpy).toHaveBeenCalledTimes(1);
      expect(alertSpy).toHaveBeenCalledWith('Checkout - Total: $55.00');
    });

    test('with SAVE10 it shows the Total after the discount', () => {
      openWith(product(1, 50));
      applyCode('SAVE10');
      checkout();
      expect(alertSpy).toHaveBeenCalledWith('Checkout - Total: $50.00');
    });

    test('with FREESHIP it shows the Total without shipping', () => {
      openWith(product(1, 50));
      applyCode('FREESHIP');
      checkout();
      expect(alertSpy).toHaveBeenCalledWith('Checkout - Total: $50.00');
    });

    test('after Remove it returns to the undiscounted Total', () => {
      openWith(product(1, 50));
      applyCode('SAVE10');
      fireEvent.click(
        screen.getByRole('button', { name: 'Remove promo code SAVE10' })
      );
      checkout();
      expect(alertSpy).toHaveBeenCalledWith('Checkout - Total: $55.00');
    });

    test('lists no Discount or Shipping lines (D-38)', () => {
      openWith(product(1, 50));
      applyCode('SAVE10');
      checkout();
      const text = alertSpy.mock.calls[0][0] as string;
      expect(text).not.toMatch(/discount|shipping|subtotal/i);
    });

    test('an empty cart keeps the existing message', () => {
      openWith();
      checkout();
      expect(alertSpy).toHaveBeenCalledWith('Add some product in the cart!');
    });
  });

  describe('installment hint (P-07, D-39, D-40, D-41)', () => {
    test('with no code it is based on the Total including shipping (D-41)', () => {
      openWith(product(1, 50)); // Total $55.00 / 9 = 6.111 -> $6.11
      expect(screen.getByText('OR UP TO 9 x $ 6.11')).toBeInTheDocument();
    });

    test('with SAVE10 it is based on the discounted Total', () => {
      openWith(product(1, 50));
      applyCode('SAVE10'); // Total $50.00 / 9 = 5.555 -> $5.56
      expect(screen.getByText('OR UP TO 9 x $ 5.56')).toBeInTheDocument();
    });

    test('it goes back when the code is removed', () => {
      openWith(product(1, 50));
      applyCode('SAVE10');
      fireEvent.click(
        screen.getByRole('button', { name: 'Remove promo code SAVE10' })
      );
      expect(screen.getByText('OR UP TO 9 x $ 6.11')).toBeInTheDocument();
    });

    test('uses the largest installment count in the cart', () => {
      openWith(product(1, 10, 3, true), product(2, 20, 12, true));
      // Total $30.00 / 12 = $2.50
      expect(screen.getByText('OR UP TO 12 x $ 2.50')).toBeInTheDocument();
    });

    test('rounds a tie half up in integer cents, not by toFixed (OQ-22, D-40)', () => {
      // $0.09 / 2 = 4.5 cents. Half up is $0.05; (0.045).toFixed(2) is "0.04".
      openWith(product(1, 0.09, 2, true));
      expect(screen.getByText('OR UP TO 2 x $ 0.05')).toBeInTheDocument();
    });

    test('is not shown for an empty cart', () => {
      openWith();
      expect(screen.queryByText(/OR UP TO/)).not.toBeInTheDocument();
    });
  });
});
