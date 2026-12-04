import { IBreakdown, formatCents } from 'utils/pricing';

import * as S from './style';

interface IProps {
  breakdown: IBreakdown;
  currencyFormat?: string;
  currencyId?: string;
}

// Itemized pricing: Subtotal, Discount (with the applied code), Shipping and
// Total (REQ-05). It prints the breakdown it is given and never recomputes.
// Each row is a labelled group, so assistive tech reads label and amount
// together.
const PricingBreakdown = ({
  breakdown,
  currencyFormat = '$',
  currencyId = 'USD',
}: IProps) => {
  const money = (cents: number) =>
    formatCents(cents, currencyFormat, currencyId);

  const discountLabel = breakdown.appliedCode
    ? `Discount (${breakdown.appliedCode})`
    : 'Discount';
  // A real discount reads as a deduction with a true minus sign (AC-02);
  // zero stays "$0.00" (AC-07).
  const discountValue =
    breakdown.discountCents > 0
      ? `−${money(breakdown.discountCents)}`
      : money(0);

  return (
    <S.Container role="group" aria-label="Pricing breakdown">
      <S.Row role="group" aria-labelledby="pricing-subtotal">
        <S.Label id="pricing-subtotal">Subtotal</S.Label>
        <S.Value>{money(breakdown.subtotalCents)}</S.Value>
      </S.Row>

      <S.Row role="group" aria-labelledby="pricing-discount">
        <S.Label id="pricing-discount">{discountLabel}</S.Label>
        <S.Value>{discountValue}</S.Value>
      </S.Row>

      <S.Row role="group" aria-labelledby="pricing-shipping">
        <S.Label id="pricing-shipping">Shipping</S.Label>
        <S.Value>{money(breakdown.shippingCents)}</S.Value>
      </S.Row>

      <S.Row role="group" aria-labelledby="pricing-total">
        <S.Label id="pricing-total">Total</S.Label>
        <S.TotalValue>{money(breakdown.totalCents)}</S.TotalValue>
      </S.Row>
    </S.Container>
  );
};

export default PricingBreakdown;
