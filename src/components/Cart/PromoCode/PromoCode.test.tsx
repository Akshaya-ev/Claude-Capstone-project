import { fireEvent, screen, within } from '@testing-library/react';
import { ICartProduct } from 'models';
import { CartProvider, useCart } from 'contexts/cart-context';
import { mockCartProducts } from 'utils/test/mocks';
import { renderWithThemeProvider } from 'utils/test/test-utils';

import PromoCode from '.';

const product = (id: number, price: number, quantity = 1): ICartProduct => ({
  ...mockCartProducts[0],
  id,
  price,
  quantity,
  isFreeShipping: false,
});

// Test-only controls to change the real cart, one product per button.
const Controls = ({ items }: { items: ICartProduct[] }) => {
  const { addProduct, removeProduct } = useCart();
  return (
    <>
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
      <PromoCode />
    </CartProvider>
  );

const input = () => screen.getByLabelText('Promo code');
const applyButton = () => screen.getByRole('button', { name: 'Apply' });
const alertRegion = () => screen.getByRole('alert');
const form = () => screen.getByRole('form', { name: 'Apply promo code' });
const addItem = (id: number) =>
  fireEvent.click(screen.getByRole('button', { name: `add ${id}` }));
const dropItem = (id: number) =>
  fireEvent.click(screen.getByRole('button', { name: `drop ${id}` }));
const typeText = (text: string) =>
  fireEvent.change(input(), { target: { value: text } });
const apply = (text: string) => {
  typeText(text);
  fireEvent.click(applyButton());
};

describe('[components] - PromoCode', () => {
  describe('cart with items (REQ-01, AC-01)', () => {
    test('shows a labelled promo input and an Apply button', () => {
      setup([product(1, 50)]);
      addItem(1);
      expect(input()).toBeInTheDocument();
      expect(applyButton()).toBeInTheDocument();
    });

    test('does not take focus away from the page (Checkout keeps autoFocus)', () => {
      setup([product(1, 50)]);
      addItem(1);
      expect(input()).not.toHaveFocus();
    });
  });

  describe('empty cart (D-21, AC-01)', () => {
    test('hides the input and the Apply button', () => {
      setup([product(1, 50)]);
      expect(screen.queryByLabelText('Promo code')).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Apply' })
      ).not.toBeInTheDocument();
    });

    test('keeps the alert region mounted so a message can still be announced', () => {
      setup([product(1, 50)]);
      expect(alertRegion()).toBeInTheDocument();
    });
  });

  describe('Apply is disabled for empty or whitespace input (D-18)', () => {
    test('is disabled with no text and with only spaces, enabled with a code', () => {
      setup([product(1, 50)]);
      addItem(1);
      expect(applyButton()).toBeDisabled();

      typeText('   ');
      expect(applyButton()).toBeDisabled();

      typeText('SAVE10');
      expect(applyButton()).toBeEnabled();
    });
  });

  describe('submitting with nothing typed (D-18 safety net)', () => {
    test('does nothing and shows no message, even if the form is submitted directly', () => {
      setup([product(1, 50)]);
      addItem(1);
      typeText('   ');
      fireEvent.submit(form());
      expect(alertRegion()).toBeEmptyDOMElement();
      expect(
        screen.queryByRole('group', { name: 'Applied promo code' })
      ).not.toBeInTheDocument();
    });
  });

  describe('applying a code (AC-02, P-01)', () => {
    test('a valid code shows the success message and the applied code with Remove', () => {
      setup([product(1, 50)]);
      addItem(1);
      apply('SAVE10');

      expect(alertRegion()).toHaveTextContent(
        'Promo code "SAVE10" applied successfully.'
      );
      const applied = screen.getByRole('group', { name: 'Applied promo code' });
      expect(within(applied).getByText('SAVE10')).toBeInTheDocument();
      expect(
        within(applied).getByRole('button', { name: /remove/i })
      ).toBeInTheDocument();
    });

    test('submitting the form applies the code (what Enter in the input does in a browser)', () => {
      setup([product(1, 50)]);
      addItem(1);
      typeText('SAVE10');
      fireEvent.submit(form());
      expect(alertRegion()).toHaveTextContent(
        'Promo code "SAVE10" applied successfully.'
      );
    });

    test('matching ignores case and surrounding spaces', () => {
      setup([product(1, 50)]);
      addItem(1);
      apply('  save10 ');
      const applied = screen.getByRole('group', { name: 'Applied promo code' });
      expect(within(applied).getByText('SAVE10')).toBeInTheDocument();
    });
  });

  describe('rejected codes (AC-03, AC-04, D-33)', () => {
    test('an unknown code shows "Promo code is not valid" and applies nothing', () => {
      setup([product(1, 50)]);
      addItem(1);
      apply('ABC123');
      expect(alertRegion()).toHaveTextContent('Promo code is not valid');
      expect(
        screen.queryByRole('group', { name: 'Applied promo code' })
      ).not.toBeInTheDocument();
    });

    test('FLAT5 under its minimum shows the exact shortfall', () => {
      setup([product(1, 20)]);
      addItem(1);
      apply('FLAT5');
      expect(alertRegion()).toHaveTextContent(
        'Add $10.00 more to use this code'
      );
    });

    test('a rejected code leaves the previous code applied', () => {
      setup([product(1, 50)]);
      addItem(1);
      apply('SAVE10');
      apply('ABC123');

      const applied = screen.getByRole('group', { name: 'Applied promo code' });
      expect(within(applied).getByText('SAVE10')).toBeInTheDocument();
      expect(alertRegion()).toHaveTextContent('Promo code is not valid');
    });
  });

  describe('only one code at a time (AC-05, REQ-04)', () => {
    test('applying another valid code replaces the first', () => {
      setup([product(1, 50)]);
      addItem(1);
      apply('SAVE10');
      apply('FREESHIP');

      const applied = screen.getByRole('group', { name: 'Applied promo code' });
      expect(within(applied).getByText('FREESHIP')).toBeInTheDocument();
      expect(within(applied).queryByText('SAVE10')).not.toBeInTheDocument();
    });
  });

  describe('Remove (AC-08, DR-07)', () => {
    test('removes the code, clears the message, and moves focus to the input', () => {
      setup([product(1, 50)]);
      addItem(1);
      apply('SAVE10');

      fireEvent.click(screen.getByRole('button', { name: /remove/i }));

      expect(
        screen.queryByRole('group', { name: 'Applied promo code' })
      ).not.toBeInTheDocument();
      expect(alertRegion()).toBeEmptyDOMElement();
      expect(input()).toHaveFocus();
    });

    test('the Remove button is a real button that can take keyboard focus', () => {
      setup([product(1, 50)]);
      addItem(1);
      apply('SAVE10');
      const remove = screen.getByRole('button', { name: /remove/i });
      expect(remove).toHaveAttribute('type', 'button');
      remove.focus();
      expect(remove).toHaveFocus();
    });
  });

  describe('alert region (D-19, DR-07)', () => {
    test('exists, empty, before any message, and is the same element when a message arrives', () => {
      setup([product(1, 50)]);
      addItem(1);
      const region = alertRegion();
      expect(region).toBeEmptyDOMElement();

      apply('ABC123');

      expect(alertRegion()).toBe(region);
      expect(region).toHaveTextContent('Promo code is not valid');
    });

    test('messages are text, not colour alone', () => {
      setup([product(1, 20)]);
      addItem(1);
      apply('FLAT5');
      expect(alertRegion().textContent).toMatch(/\S/);
    });
  });

  describe('re-validation messages (D-15, D-17, D-36)', () => {
    test('the D-15 message shows when the cart stays non-empty but loses eligibility', () => {
      setup([product(1, 20), product(2, 15)]);
      addItem(1);
      addItem(2);
      apply('FLAT5');
      dropItem(2);

      expect(alertRegion()).toHaveTextContent(
        'Promo code "FLAT5" was removed because the cart no longer meets the eligibility requirements.'
      );
      expect(input()).toBeInTheDocument();
    });

    test('emptying the cart hides the input and Apply and shows the D-36 message', () => {
      setup([product(1, 50)]);
      addItem(1);
      apply('SAVE10');
      dropItem(1);

      expect(screen.queryByLabelText('Promo code')).not.toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Apply' })
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('group', { name: 'Applied promo code' })
      ).not.toBeInTheDocument();
      expect(alertRegion()).toHaveTextContent(
        'Promo code removed because the cart is empty.'
      );
    });
  });
});
