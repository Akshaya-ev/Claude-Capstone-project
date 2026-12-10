import { FormEvent, useRef, useState } from 'react';
import { hasItems } from 'utils/pricing';

import { useCart } from 'contexts/cart-context';

import * as S from './style';

// Promo code input, applied code with Remove, and an alert region for
// validation and status messages (REQ-01, REQ-04, REQ-08).
// - The input and Apply are hidden when the cart is empty (D-21, AC-01).
// - Apply is disabled for empty or whitespace-only input (D-18).
// - The alert region is always mounted, so text added to it is announced,
//   including the "removed because the cart is empty" message when the
//   controls are hidden (D-19, D-36, DR-07).
// - Enter applies (form submit); Remove moves focus back to the input.
const PromoCode = () => {
  const {
    products,
    appliedPromoCode,
    promoMessage,
    applyPromoCode,
    removePromoCode,
  } = useCart();
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const canApply = value.trim() !== '';

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canApply) return;
    applyPromoCode(value);
  };

  const handleRemove = () => {
    removePromoCode();
    inputRef.current?.focus();
  };

  return (
    <S.Container>
      {hasItems(products) && (
        <>
          <S.Form onSubmit={handleSubmit} aria-label="Apply promo code">
            <S.Label htmlFor="promo-code-input">Promo code</S.Label>
            <S.Input
              id="promo-code-input"
              ref={inputRef}
              type="text"
              value={value}
              autoComplete="off"
              onChange={(event) => setValue(event.target.value)}
            />
            <S.ApplyButton type="submit" disabled={!canApply}>
              Apply
            </S.ApplyButton>
          </S.Form>

          {appliedPromoCode && (
            <S.Applied role="group" aria-label="Applied promo code">
              <S.AppliedCode>{appliedPromoCode}</S.AppliedCode>
              <S.RemoveButton
                type="button"
                onClick={handleRemove}
                aria-label={`Remove promo code ${appliedPromoCode}`}
              >
                Remove
              </S.RemoveButton>
            </S.Applied>
          )}
        </>
      )}

      <S.Message role="alert">{promoMessage}</S.Message>
    </S.Container>
  );
};

export default PromoCode;
