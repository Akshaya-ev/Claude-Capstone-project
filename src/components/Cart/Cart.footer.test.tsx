import { act, fireEvent, screen, within } from '@testing-library/react';
import { ICartProduct } from 'models';
import { CartProvider, useCart } from 'contexts/cart-context';
import { mockCartProducts } from 'utils/test/mocks';
import { renderWithThemeProvider } from 'utils/test/test-utils';

import Cart from '.';

const product = (id: number, price: number, quantity = 1): ICartProduct => ({
  ...mockCartProducts[0],
  id,
  price,
  quantity,
  isFreeShipping: false,
});

// Test-only controls: open the cart and change it, one product per button.
const Controls = ({ items }: { items: ICartProduct[] }) => {
  const { openCart, addProduct, removeProduct } = useCart();
  return (
    <>
      <button onClick={openCart}>open cart</button>
      {items.map((item) => (
        <span key={item.id}>
          <button onClick={() => addProduct(item)}>add {item.id}</button>
          <button onClick={() => removeProduct(item)}>drop {item.id}</button>
        </span>
      ))}
    </>
  );
};

const setup = (items: ICartProduct[] = []) =>
  renderWithThemeProvider(
    <CartProvider>
      <Controls items={items} />
      <Cart />
    </CartProvider>
  );

const click = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }));
const open = () => click('open cart');
const row = (name: string | RegExp) =>
  within(screen.getByRole('group', { name }));

describe('[components] - Cart footer (promo code and pricing breakdown)', () => {
  describe('closed cart', () => {
    test('renders no promo or breakdown markup outside the open cart (DR-06)', () => {
      setup([product(1, 50)]);
      expect(screen.queryByLabelText('Promo code')).not.toBeInTheDocument();
      expect(
        screen.queryByRole('group', { name: 'Pricing breakdown' })
      ).not.toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  describe('open cart with items (REQ-01, REQ-05, AC-01)', () => {
    test('shows the promo input, Apply and the four breakdown rows', () => {
      setup([product(1, 50)]);
      click('add 1');
      open();

      expect(screen.getByLabelText('Promo code')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Apply' })).toBeInTheDocument();
      ['Subtotal', 'Discount', 'Shipping', 'Total'].forEach((name) => {
        expect(screen.getByRole('group', { name })).toBeInTheDocument();
      });
      expect(row('Subtotal').getByText('$50.00')).toBeInTheDocument();
      expect(row('Shipping').getByText('$5.00')).toBeInTheDocument();
      expect(row('Total').getByText('$55.00')).toBeInTheDocument();
    });

    test('the Subtotal appears once: the old SUBTOTAL block is gone', () => {
      setup([product(1, 50)]);
      click('add 1');
      open();
      expect(screen.getAllByText(/^subtotal$/i)).toHaveLength(1);
    });

    test('the promo section sits above the breakdown (D-22)', () => {
      setup([product(1, 50)]);
      click('add 1');
      open();

      const promoInput = screen.getByLabelText('Promo code');
      const breakdown = screen.getByRole('group', {
        name: 'Pricing breakdown',
      });
      // DOCUMENT_POSITION_FOLLOWING (4): the breakdown comes after the input.
      expect(
        // eslint-disable-next-line no-bitwise
        promoInput.compareDocumentPosition(breakdown) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
    });

    test('Checkout keeps its autoFocus and the input does not steal it', () => {
      setup([product(1, 50)]);
      click('add 1');
      open();
      expect(screen.getByRole('button', { name: 'Checkout' })).toHaveFocus();
      expect(screen.getByLabelText('Promo code')).not.toHaveFocus();
    });

    test('the existing installment hint is still shown (T-16 changes its base)', () => {
      setup([product(1, 50)]);
      click('add 1');
      open();
      expect(screen.getByText(/OR UP TO 9 x/)).toBeInTheDocument();
    });
  });

  describe('open empty cart (D-21, AC-01)', () => {
    test('hides the promo input and Apply but keeps the breakdown and the alert region', () => {
      setup();
      open();

      expect(screen.queryByLabelText('Promo code')).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Apply' })
      ).not.toBeInTheDocument();
      expect(screen.getByRole('alert')).toBeInTheDocument();
      ['Subtotal', 'Discount', 'Shipping', 'Total'].forEach((name) => {
        expect(row(name).getByText('$0.00')).toBeInTheDocument();
      });
    });
  });

  describe('the breakdown follows the applied code (AC-02, AC-07, D-17)', () => {
    test('SAVE10 on $50.00 shows a $5.00 discount and the code name', () => {
      setup([product(1, 50)]);
      click('add 1');
      open();

      fireEvent.change(screen.getByLabelText('Promo code'), {
        target: { value: 'SAVE10' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

      expect(row('Discount (SAVE10)').getByText('−$5.00')).toBeTruthy();
      expect(row('Total').getByText('$50.00')).toBeTruthy();
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Promo code "SAVE10" applied successfully.'
      );
    });

    test('emptying the cart returns the Discount to $0.00 and shows the D-36 message', () => {
      setup([product(1, 50)]);
      click('add 1');
      open();
      fireEvent.change(screen.getByLabelText('Promo code'), {
        target: { value: 'SAVE10' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

      click('drop 1');

      expect(row('Discount').getByText('$0.00')).toBeInTheDocument();
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Promo code removed because the cart is empty.'
      );
    });
  });

  describe('auto-height footer with matching space below the products (OQ-24)', () => {
    const OLD_FIXED_FOOTER = 200;
    const originalObserver = (window as any).ResizeObserver;
    let heightSpy: jest.SpyInstance;

    afterEach(() => {
      heightSpy?.mockRestore();
      (window as any).ResizeObserver = originalObserver;
    });

    const spacerHeight = () =>
      screen.getByTestId('cart-footer-spacer').style.height;

    test('adds no extra space when the footer is no taller than the old fixed 200px', () => {
      // jsdom measures 0, which is at most the old fixed height.
      setup([product(1, 50)]);
      click('add 1');
      open();
      expect(spacerHeight()).toBe('0px');
    });

    test('adds the difference when the footer is taller than the 200px the products already leave', () => {
      heightSpy = jest
        .spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
        .mockReturnValue(360);
      setup([product(1, 50)]);
      click('add 1');
      open();
      expect(spacerHeight()).toBe(`${360 - OLD_FIXED_FOOTER}px`);
    });

    test('follows the footer when it resizes, for example a long message wrapping', () => {
      let notify: () => void = () => {};
      const observe = jest.fn();
      const disconnect = jest.fn();
      (window as any).ResizeObserver = class {
        constructor(callback: () => void) {
          notify = callback;
        }
        observe = observe;
        disconnect = disconnect;
      };
      let height = 260;
      heightSpy = jest
        .spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
        .mockImplementation(() => height);

      setup([product(1, 50)]);
      click('add 1');
      open();
      expect(observe).toHaveBeenCalledTimes(1);
      expect(spacerHeight()).toBe('60px');

      height = 410;
      act(() => notify());
      expect(spacerHeight()).toBe('210px');
    });

    test('stops observing when the cart closes', () => {
      const disconnect = jest.fn();
      (window as any).ResizeObserver = class {
        observe = jest.fn();
        disconnect = disconnect;
      };
      setup([product(1, 50)]);
      click('add 1');
      open();
      fireEvent.click(screen.getByText('X'));
      expect(disconnect).toHaveBeenCalled();
    });
  });
});
