import { act, renderHook } from '@testing-library/react-hooks';
import { ICartProduct } from 'models';
import { FC, PropsWithChildren, StrictMode } from 'react';
import { mockCartProducts } from 'utils/test/mocks';
import { CartProvider, useCartContext } from '../CartContextProvider';
import useCartProducts from '../useCartProducts';

const DEFAULT_PRICE = 10;

const product = (
  id: number,
  price: number,
  quantity = 1,
  isFreeShipping = false
): ICartProduct => ({
  ...mockCartProducts[0],
  id,
  price,
  quantity,
  isFreeShipping,
});

// Real provider, real cart actions, plus the promo state under test.
const useHarness = () => ({ ...useCartContext(), ...useCartProducts() });

const setup = (strict = false) => {
  const wrapper: FC<PropsWithChildren> = ({ children }) =>
    strict ? (
      <StrictMode>
        <CartProvider>{children}</CartProvider>
      </StrictMode>
    ) : (
      <CartProvider>{children}</CartProvider>
    );
  return renderHook(() => useHarness(), { wrapper });
};

type Harness = ReturnType<typeof setup>;

const add = (view: Harness, p: ICartProduct) =>
  act(() => {
    view.result.current.addProduct(p);
  });

// What usePromoCode.applyPromoCode will do (T-12): set the code and message.
const applyCode = (view: Harness, code: 'SAVE10' | 'FLAT5' | 'FREESHIP') =>
  act(() => {
    view.result.current.setAppliedPromoCode(code);
    view.result.current.setPromoMessage(
      `Promo code "${code}" applied successfully.`
    );
  });

const D15 = (code: string) =>
  `Promo code "${code}" was removed because the cart no longer meets the eligibility requirements.`;
const D36 = 'Promo code removed because the cart is empty.';

describe('[contexts] - cart-context promo state and re-validation', () => {
  describe('initial state', () => {
    test('starts with no applied code and no message', () => {
      const view = setup();
      expect(view.result.current.appliedPromoCode).toBeNull();
      expect(view.result.current.promoMessage).toBeNull();
    });
  });

  describe('AC-07: FLAT5 removed when the Subtotal falls below $30.00 (REQ-07, P-02)', () => {
    test('removing an item that drops $35.00 to $20.00 removes FLAT5 with the D-15 message', () => {
      const view = setup();
      const a = product(1, 20);
      const b = product(2, 15);
      add(view, a);
      add(view, b);
      applyCode(view, 'FLAT5');
      expect(view.result.current.appliedPromoCode).toBe('FLAT5');

      act(() => view.result.current.removeProduct(b));

      expect(view.result.current.appliedPromoCode).toBeNull();
      expect(view.result.current.promoMessage).toBe(D15('FLAT5'));
    });

    test('a real quantity decrease from $30.00 to $20.00 removes FLAT5', () => {
      const view = setup();
      const p = product(1, DEFAULT_PRICE, 3);
      add(view, p);
      applyCode(view, 'FLAT5');
      expect(view.result.current.appliedPromoCode).toBe('FLAT5');

      act(() => view.result.current.decreaseProductQuantity(p));

      expect(view.result.current.appliedPromoCode).toBeNull();
      expect(view.result.current.promoMessage).toBe(D15('FLAT5'));
    });
  });

  describe('boundary: exactly $30.00 keeps FLAT5 (D-12)', () => {
    test('a cart at exactly 3000 cents keeps the code and its message', () => {
      const view = setup();
      add(view, product(1, DEFAULT_PRICE, 3));
      applyCode(view, 'FLAT5');
      expect(view.result.current.appliedPromoCode).toBe('FLAT5');
      expect(view.result.current.promoMessage).toBe(
        'Promo code "FLAT5" applied successfully.'
      );
    });

    test('a float-priced cart that falls to exactly $30.00 keeps FLAT5 (DR-01)', () => {
      const view = setup();
      const third = product(3, 5.85, 2);
      add(view, product(1, 10.9));
      add(view, product(2, 13.25));
      add(view, third);
      // 10.9 + 13.25 + 5.85 x 2 is $35.85, eligible, so Apply would accept it.
      applyCode(view, 'FLAT5');
      expect(view.result.current.appliedPromoCode).toBe('FLAT5');

      // One less of the third item lands on exactly 3000 cents. These prices
      // happen to sum to exactly 30 as floats too, so this proves the boundary
      // is inclusive on realistic float prices, not float-error protection.
      // That protection is covered by the subtotal tests (for example 0.1 + 0.2).
      act(() => view.result.current.decreaseProductQuantity(third));

      expect(view.result.current.appliedPromoCode).toBe('FLAT5');
    });

    test('one cent less ($29.99) removes FLAT5 after a real quantity decrease', () => {
      const view = setup();
      const third = product(3, 5.84, 2);
      add(view, product(1, 10.9));
      add(view, product(2, 13.25));
      add(view, third);
      // $35.83 is eligible.
      applyCode(view, 'FLAT5');
      expect(view.result.current.appliedPromoCode).toBe('FLAT5');

      // 10.9 + 13.25 + 5.84 is $29.99, one cent under the minimum.
      act(() => view.result.current.decreaseProductQuantity(third));

      expect(view.result.current.appliedPromoCode).toBeNull();
      expect(view.result.current.promoMessage).toBe(D15('FLAT5'));
    });
  });

  describe('adding items keeps an eligible code (P-03)', () => {
    test('FLAT5 stays when items are added and the Subtotal rises', () => {
      const view = setup();
      add(view, product(1, 35));
      applyCode(view, 'FLAT5');
      add(view, product(2, 10));
      expect(view.result.current.appliedPromoCode).toBe('FLAT5');
    });

    test('a quantity increase keeps the code', () => {
      const view = setup();
      const p = product(1, 35);
      add(view, p);
      applyCode(view, 'FLAT5');
      act(() => view.result.current.increaseProductQuantity(p));
      expect(view.result.current.appliedPromoCode).toBe('FLAT5');
    });
  });

  describe('codes without a minimum (D-34)', () => {
    test('SAVE10 and FREESHIP stay on a tiny cart', () => {
      const view = setup();
      add(view, product(1, 0.5));
      applyCode(view, 'SAVE10');
      expect(view.result.current.appliedPromoCode).toBe('SAVE10');
      applyCode(view, 'FREESHIP');
      expect(view.result.current.appliedPromoCode).toBe('FREESHIP');
    });
  });

  describe('empty cart (D-17, D-36, DR-03)', () => {
    test('removing the last item removes the code and shows the D-36 message', () => {
      const view = setup();
      const p = product(1, 50);
      add(view, p);
      applyCode(view, 'SAVE10');

      act(() => view.result.current.removeProduct(p));

      expect(view.result.current.appliedPromoCode).toBeNull();
      expect(view.result.current.promoMessage).toBe(D36);
    });

    test('FLAT5 on an emptied cart also gets the D-36 text, not the D-15 text', () => {
      const view = setup();
      const p = product(1, 50);
      add(view, p);
      applyCode(view, 'FLAT5');
      act(() => view.result.current.removeProduct(p));
      expect(view.result.current.promoMessage).toBe(D36);
    });

    test('a product whose quantity reaches 0 counts as an empty cart', () => {
      const view = setup();
      const p = product(1, 50, 1);
      add(view, p);
      applyCode(view, 'SAVE10');

      act(() => view.result.current.decreaseProductQuantity(p));

      expect(view.result.current.products[0].quantity).toBe(0);
      expect(view.result.current.appliedPromoCode).toBeNull();
      expect(view.result.current.promoMessage).toBe(D36);
    });
  });

  describe('message lifetime (D-20, D-28, D-37)', () => {
    test('an Apply message stays until the next cart change', () => {
      const view = setup();
      add(view, product(1, 50));
      applyCode(view, 'SAVE10');
      expect(view.result.current.promoMessage).toBe(
        'Promo code "SAVE10" applied successfully.'
      );
      // Re-render without changing the cart: the message is still there.
      view.rerender();
      expect(view.result.current.promoMessage).toBe(
        'Promo code "SAVE10" applied successfully.'
      );
    });

    test('the next cart change clears an earlier message when the code stays eligible', () => {
      const view = setup();
      add(view, product(1, 50));
      applyCode(view, 'SAVE10');
      add(view, product(2, 5));
      expect(view.result.current.appliedPromoCode).toBe('SAVE10');
      expect(view.result.current.promoMessage).toBeNull();
    });

    test('an error message left in state is cleared by the next cart change', () => {
      const view = setup();
      add(view, product(1, 20));
      act(() => view.result.current.setPromoMessage('Promo code is not valid'));
      expect(view.result.current.promoMessage).toBe('Promo code is not valid');
      add(view, product(2, 5));
      expect(view.result.current.promoMessage).toBeNull();
    });

    test('a removal message stays until the next cart change, which clears it', () => {
      const view = setup();
      const a = product(1, 20);
      const b = product(2, 15);
      add(view, a);
      add(view, b);
      applyCode(view, 'FLAT5');
      act(() => view.result.current.removeProduct(b));
      expect(view.result.current.promoMessage).toBe(D15('FLAT5'));

      // Re-render without a cart change: still there.
      view.rerender();
      expect(view.result.current.promoMessage).toBe(D15('FLAT5'));

      // Next cart change clears it.
      add(view, product(3, 5));
      expect(view.result.current.promoMessage).toBeNull();
    });

    test('removing the code by hand leaves the next message to the caller', () => {
      const view = setup();
      add(view, product(1, 50));
      applyCode(view, 'SAVE10');
      act(() => {
        view.result.current.setAppliedPromoCode(null);
        view.result.current.setPromoMessage(null);
      });
      expect(view.result.current.appliedPromoCode).toBeNull();
      expect(view.result.current.promoMessage).toBeNull();
    });
  });

  describe('stability', () => {
    test('removal sets the code and message once and settles without looping', () => {
      const view = setup();
      const a = product(1, 20);
      const b = product(2, 15);
      add(view, a);
      add(view, b);
      applyCode(view, 'FLAT5');
      expect(() =>
        act(() => view.result.current.removeProduct(b))
      ).not.toThrow();
      expect(view.result.current.appliedPromoCode).toBeNull();
      expect(view.result.current.promoMessage).toBe(D15('FLAT5'));
    });

    test('behaves the same under StrictMode (idempotent effect)', () => {
      const view = setup(true);
      const a = product(1, 20);
      const b = product(2, 15);
      add(view, a);
      add(view, b);
      applyCode(view, 'FLAT5');
      act(() => view.result.current.removeProduct(b));
      expect(view.result.current.appliedPromoCode).toBeNull();
      expect(view.result.current.promoMessage).toBe(D15('FLAT5'));

      add(view, product(3, 5));
      expect(view.result.current.promoMessage).toBeNull();
    });

    test('with no applied code, a cart change leaves no message', () => {
      const view = setup();
      add(view, product(1, 10));
      expect(view.result.current.appliedPromoCode).toBeNull();
      expect(view.result.current.promoMessage).toBeNull();
    });
  });
});
