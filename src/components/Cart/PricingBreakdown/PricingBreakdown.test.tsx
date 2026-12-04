import { screen, within } from '@testing-library/react';
import { IBreakdown, calculateBreakdown } from 'utils/pricing';
import { renderWithThemeProvider } from 'utils/test/test-utils';

import PricingBreakdown from '.';

const item = (price: number, quantity = 1, isFreeShipping = false) => ({
  price,
  quantity,
  isFreeShipping,
});

const emptyBreakdown: IBreakdown = {
  subtotalCents: 0,
  discountCents: 0,
  shippingCents: 0,
  totalCents: 0,
  appliedCode: null,
};

const row = (name: string | RegExp) =>
  within(screen.getByRole('group', { name }));

describe('[components] - PricingBreakdown', () => {
  const setup = (breakdown: IBreakdown, props = {}) =>
    renderWithThemeProvider(
      <PricingBreakdown breakdown={breakdown} {...props} />
    );

  describe('itemized rows (REQ-05, AC-01)', () => {
    test('shows Subtotal, Discount, Shipping and Total', () => {
      setup(calculateBreakdown([item(50)], null));
      expect(screen.getByRole('group', { name: 'Subtotal' })).toBeTruthy();
      expect(screen.getByRole('group', { name: 'Discount' })).toBeTruthy();
      expect(screen.getByRole('group', { name: 'Shipping' })).toBeTruthy();
      expect(screen.getByRole('group', { name: 'Total' })).toBeTruthy();
    });

    test('is itself a labelled group', () => {
      setup(emptyBreakdown);
      expect(
        screen.getByRole('group', { name: 'Pricing breakdown' })
      ).toBeTruthy();
    });
  });

  describe('no code applied', () => {
    test('shows Discount as $0.00 with no code in the label', () => {
      setup(calculateBreakdown([item(50)], null));
      expect(row('Subtotal').getByText('$50.00')).toBeTruthy();
      expect(row('Discount').getByText('$0.00')).toBeTruthy();
      expect(row('Shipping').getByText('$5.00')).toBeTruthy();
      expect(row('Total').getByText('$55.00')).toBeTruthy();
    });
  });

  describe('SAVE10 on a $50.00 Subtotal (AC-02)', () => {
    test('shows the Discount as -$5.00 next to the code, and the Total reduced by $5.00', () => {
      setup(calculateBreakdown([item(25, 2)], 'SAVE10'));
      expect(row('Subtotal').getByText('$50.00')).toBeTruthy();
      expect(row('Discount (SAVE10)').getByText('−$5.00')).toBeTruthy();
      expect(row('Shipping').getByText('$5.00')).toBeTruthy();
      expect(row('Total').getByText('$50.00')).toBeTruthy();
    });

    test('FLAT5 shows its own code and a $5.00 discount', () => {
      setup(calculateBreakdown([item(35)], 'FLAT5'));
      expect(row('Discount (FLAT5)').getByText('−$5.00')).toBeTruthy();
    });
  });

  describe('shipping (AC-06)', () => {
    test('shows $0.00 when every item ships free', () => {
      setup(calculateBreakdown([item(20, 1, true)], null));
      expect(row('Shipping').getByText('$0.00')).toBeTruthy();
      expect(row('Total').getByText('$20.00')).toBeTruthy();
    });

    test('shows $0.00 at the $100.00 threshold', () => {
      setup(calculateBreakdown([item(100)], null));
      expect(row('Shipping').getByText('$0.00')).toBeTruthy();
    });
  });

  describe('values come from the breakdown only', () => {
    test('prints exactly what it is given, without recomputing', () => {
      setup({
        subtotalCents: 1234,
        discountCents: 123,
        shippingCents: 500,
        totalCents: 9999,
        appliedCode: 'SAVE10',
      });
      expect(row('Subtotal').getByText('$12.34')).toBeTruthy();
      expect(row('Discount (SAVE10)').getByText('−$1.23')).toBeTruthy();
      expect(row('Shipping').getByText('$5.00')).toBeTruthy();
      expect(row('Total').getByText('$99.99')).toBeTruthy();
    });
  });

  describe('two decimal places (D-22, NFR-02)', () => {
    test('every amount keeps two decimals, including odd cents', () => {
      setup(calculateBreakdown([item(12.35)], 'SAVE10'));
      // 10% of 1235 rounds half up to 124.
      expect(row('Subtotal').getByText('$12.35')).toBeTruthy();
      expect(row('Discount (SAVE10)').getByText('−$1.24')).toBeTruthy();
      expect(row('Total').getByText('$16.11')).toBeTruthy();
    });
  });

  describe('empty cart', () => {
    test('shows $0.00 on every line', () => {
      setup(calculateBreakdown([], null));
      ['Subtotal', 'Discount', 'Shipping', 'Total'].forEach((name) => {
        expect(row(name).getByText('$0.00')).toBeTruthy();
      });
    });
  });

  describe('currency props', () => {
    test('uses the given symbol and currency id, like the rest of the cart', () => {
      setup(calculateBreakdown([item(10.9)], null), {
        currencyFormat: 'R$',
        currencyId: 'BRL',
      });
      expect(row('Subtotal').getByText('R$10,90')).toBeTruthy();
    });
  });
});
