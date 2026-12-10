import { act, renderHook } from '@testing-library/react-hooks';
import { ICartProduct } from 'models';
import { FC, PropsWithChildren } from 'react';
import { mockCartProducts } from 'utils/test/mocks';
import { CartProvider } from '../CartContextProvider';
import useCart from '../useCart';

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

interface IRender {
  subtotalCents: number;
  discountCents: number;
}

const setup = () => {
  const renders: IRender[] = [];
  const wrapper: FC<PropsWithChildren> = ({ children }) => (
    <CartProvider>{children}</CartProvider>
  );
  const view = renderHook(
    () => {
      const cart = useCart();
      // Every render is recorded, so the one frame before the effect corrects
      // a stale code can be inspected (DR-04).
      renders.push({
        subtotalCents: cart.breakdown.subtotalCents,
        discountCents: cart.breakdown.discountCents,
      });
      return cart;
    },
    { wrapper }
  );
  return { view, renders };
};

type View = ReturnType<typeof setup>['view'];

const add = (view: View, p: ICartProduct) =>
  act(() => {
    view.result.current.addProduct(p);
  });

const apply = (view: View, raw: string) =>
  act(() => {
    view.result.current.applyPromoCode(raw);
  });

describe('[contexts] - cart-context usePromoCode (via useCart)', () => {
  describe('useCart exposes the promo API', () => {
    test('has apply, remove, the applied code, the message and the breakdown', () => {
      const { view } = setup();
      const cart = view.result.current;
      expect(typeof cart.applyPromoCode).toBe('function');
      expect(typeof cart.removePromoCode).toBe('function');
      expect(cart.appliedPromoCode).toBeNull();
      expect(cart.promoMessage).toBeNull();
      expect(cart.breakdown).toEqual({
        subtotalCents: 0,
        discountCents: 0,
        shippingCents: 0,
        totalCents: 0,
        appliedCode: null,
      });
    });
  });

  describe('AC-02: applying SAVE10 on a $50.00 Subtotal', () => {
    test('shows a $5.00 Discount and a Total reduced by $5.00 plus shipping, with a success message naming the code', () => {
      const { view } = setup();
      add(view, product(1, 50));
      const before = view.result.current.breakdown;

      apply(view, 'SAVE10');

      const after = view.result.current.breakdown;
      expect(view.result.current.appliedPromoCode).toBe('SAVE10');
      expect(after.discountCents).toBe(500);
      expect(after.totalCents).toBe(before.totalCents - 500);
      expect(view.result.current.promoMessage).toBe(
        'Promo code "SAVE10" applied successfully.'
      );
    });

    test('matching ignores case and surrounding spaces (P-01)', () => {
      const { view } = setup();
      add(view, product(1, 50));
      apply(view, '  save10 ');
      expect(view.result.current.appliedPromoCode).toBe('SAVE10');
      expect(view.result.current.promoMessage).toBe(
        'Promo code "SAVE10" applied successfully.'
      );
    });
  });

  describe('AC-03: an unknown code', () => {
    test('shows "Promo code is not valid" and leaves the amounts unchanged', () => {
      const { view } = setup();
      add(view, product(1, 50));
      const before = view.result.current.breakdown;

      apply(view, 'ABC123');

      expect(view.result.current.promoMessage).toBe('Promo code is not valid');
      expect(view.result.current.appliedPromoCode).toBeNull();
      expect(view.result.current.breakdown).toEqual(before);
    });
  });

  describe('AC-04: FLAT5 below its minimum', () => {
    test('$20.00 is rejected with "Add $10.00 more to use this code" and no discount', () => {
      const { view } = setup();
      add(view, product(1, 20));

      apply(view, 'FLAT5');

      expect(view.result.current.promoMessage).toBe(
        'Add $10.00 more to use this code'
      );
      expect(view.result.current.appliedPromoCode).toBeNull();
      expect(view.result.current.breakdown.discountCents).toBe(0);
    });

    test('an exact shortfall is shown for $29.99 (D-16)', () => {
      const { view } = setup();
      add(view, product(1, 29.99));
      apply(view, 'FLAT5');
      expect(view.result.current.promoMessage).toBe(
        'Add $0.01 more to use this code'
      );
    });

    test('exactly $30.00 is accepted (D-12)', () => {
      const { view } = setup();
      add(view, product(1, 10, 3));
      apply(view, 'FLAT5');
      expect(view.result.current.appliedPromoCode).toBe('FLAT5');
      expect(view.result.current.breakdown.discountCents).toBe(500);
    });
  });

  describe('AC-05, REQ-04: only one code is active', () => {
    test('SAVE10 then FREESHIP leaves only FREESHIP and no combined discount', () => {
      const { view } = setup();
      add(view, product(1, 50));
      apply(view, 'SAVE10');
      apply(view, 'FREESHIP');

      expect(view.result.current.appliedPromoCode).toBe('FREESHIP');
      expect(view.result.current.breakdown.discountCents).toBe(0);
      expect(view.result.current.breakdown.shippingCents).toBe(0);
      expect(view.result.current.promoMessage).toBe(
        'Promo code "FREESHIP" applied successfully.'
      );
    });

    test('SAVE10 then FLAT5 replaces it: the discount is $5.00, not $10.00', () => {
      const { view } = setup();
      add(view, product(1, 50));
      apply(view, 'SAVE10');
      apply(view, 'FLAT5');

      expect(view.result.current.appliedPromoCode).toBe('FLAT5');
      expect(view.result.current.breakdown.discountCents).toBe(500);
    });
  });

  describe('D-33, OQ-15: a rejected code leaves the previous one active', () => {
    test('an unknown code after SAVE10 keeps SAVE10 and its discount', () => {
      const { view } = setup();
      add(view, product(1, 50));
      apply(view, 'SAVE10');
      const before = view.result.current.breakdown;

      apply(view, 'ABC123');

      expect(view.result.current.appliedPromoCode).toBe('SAVE10');
      expect(view.result.current.breakdown).toEqual(before);
      expect(view.result.current.promoMessage).toBe('Promo code is not valid');
    });

    test('FLAT5 below its minimum after SAVE10 keeps SAVE10', () => {
      const { view } = setup();
      add(view, product(1, 20));
      apply(view, 'SAVE10');
      apply(view, 'FLAT5');

      expect(view.result.current.appliedPromoCode).toBe('SAVE10');
      expect(view.result.current.breakdown.discountCents).toBe(200);
      expect(view.result.current.promoMessage).toBe(
        'Add $10.00 more to use this code'
      );
    });
  });

  describe('AC-08: removing the code', () => {
    test('reverts the breakdown to the undiscounted values and clears the message', () => {
      const { view } = setup();
      add(view, product(1, 50));
      const undiscounted = view.result.current.breakdown;
      apply(view, 'SAVE10');
      expect(view.result.current.breakdown.discountCents).toBe(500);

      act(() => view.result.current.removePromoCode());

      expect(view.result.current.appliedPromoCode).toBeNull();
      expect(view.result.current.breakdown).toEqual(undiscounted);
      expect(view.result.current.promoMessage).toBeNull();
    });
  });

  describe('FREESHIP and the breakdown (AC-06)', () => {
    test('FREESHIP makes shipping $0.00 on a mixed cart under the threshold', () => {
      const { view } = setup();
      add(view, product(1, 20));
      expect(view.result.current.breakdown.shippingCents).toBe(500);
      apply(view, 'FREESHIP');
      expect(view.result.current.breakdown.shippingCents).toBe(0);
    });
  });

  describe('empty or whitespace input, and an empty cart (D-18, D-21)', () => {
    test('empty and whitespace-only input do nothing and show no message', () => {
      const { view } = setup();
      add(view, product(1, 50));
      apply(view, '');
      apply(view, '    ');
      expect(view.result.current.appliedPromoCode).toBeNull();
      expect(view.result.current.promoMessage).toBeNull();
    });

    test('applying on an empty cart does nothing and shows no message', () => {
      const { view } = setup();
      apply(view, 'SAVE10');
      expect(view.result.current.appliedPromoCode).toBeNull();
      expect(view.result.current.promoMessage).toBeNull();
    });
  });

  describe('message lifetime (D-20, D-37)', () => {
    test('a success message is cleared by the next cart change', () => {
      const { view } = setup();
      add(view, product(1, 50));
      apply(view, 'SAVE10');
      expect(view.result.current.promoMessage).not.toBeNull();

      add(view, product(2, 5));

      expect(view.result.current.appliedPromoCode).toBe('SAVE10');
      expect(view.result.current.promoMessage).toBeNull();
    });

    test('an error message is replaced by the next Apply', () => {
      const { view } = setup();
      add(view, product(1, 50));
      apply(view, 'ABC123');
      expect(view.result.current.promoMessage).toBe('Promo code is not valid');
      apply(view, 'SAVE10');
      expect(view.result.current.promoMessage).toBe(
        'Promo code "SAVE10" applied successfully.'
      );
    });
  });

  describe('re-validation reaches the breakdown (REQ-07, AC-07, D-17)', () => {
    test('FLAT5 on $35.00 is removed when items bring the Subtotal under $30.00', () => {
      const { view } = setup();
      const a = product(1, 20);
      const b = product(2, 15);
      add(view, a);
      add(view, b);
      apply(view, 'FLAT5');
      expect(view.result.current.breakdown.discountCents).toBe(500);

      act(() => view.result.current.removeProduct(b));

      expect(view.result.current.appliedPromoCode).toBeNull();
      expect(view.result.current.breakdown.discountCents).toBe(0);
      expect(view.result.current.promoMessage).toBe(
        'Promo code "FLAT5" was removed because the cart no longer meets the eligibility requirements.'
      );
    });

    test('an emptied cart removes the code, shows Discount $0.00 and the D-36 message', () => {
      const { view } = setup();
      const a = product(1, 50);
      add(view, a);
      apply(view, 'SAVE10');

      act(() => view.result.current.removeProduct(a));

      expect(view.result.current.appliedPromoCode).toBeNull();
      expect(view.result.current.breakdown).toEqual({
        subtotalCents: 0,
        discountCents: 0,
        shippingCents: 0,
        totalCents: 0,
        appliedCode: null,
      });
      expect(view.result.current.promoMessage).toBe(
        'Promo code removed because the cart is empty.'
      );
    });
  });

  describe('DR-04: a stale code never shows a discount, even for one render', () => {
    test('no render after the cart drops under $30.00 shows a FLAT5 discount', () => {
      const { view, renders } = setup();
      const a = product(1, 20);
      const b = product(2, 15);
      add(view, a);
      add(view, b);
      apply(view, 'FLAT5');

      const before = renders.length;
      act(() => view.result.current.removeProduct(b));
      const after = renders.slice(before);

      expect(after.length).toBeGreaterThan(0);
      after.forEach((render) => {
        expect(render.subtotalCents).toBe(2000);
        expect(render.discountCents).toBe(0);
      });
    });

    test('no render after the cart empties shows a discount', () => {
      const { view, renders } = setup();
      const a = product(1, 50);
      add(view, a);
      apply(view, 'SAVE10');

      const before = renders.length;
      act(() => view.result.current.removeProduct(a));

      renders.slice(before).forEach((render) => {
        expect(render.discountCents).toBe(0);
      });
    });
  });
});
