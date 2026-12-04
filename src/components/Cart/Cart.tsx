import { useLayoutEffect, useRef, useState } from 'react';
import formatPrice from 'utils/formatPrice';
import { formatCents, hasItems, installmentCents } from 'utils/pricing';
import CartProducts from './CartProducts';
import PricingBreakdown from './PricingBreakdown';
import PromoCode from './PromoCode';

import { useCart } from 'contexts/cart-context';

import * as S from './style';

// CartProducts already leaves this much room below the list: the height the
// footer had before it became auto-height (see CartProducts/style.ts).
const SPACE_ALREADY_BELOW_PRODUCTS = 200;

const Cart = () => {
  const { products, total, isOpen, openCart, closeCart, breakdown } = useCart();
  const footerRef = useRef<HTMLDivElement>(null);
  const [footerHeight, setFooterHeight] = useState(0);

  // The footer grows with the promo form, messages and breakdown, so the space
  // below the product list follows its measured height. Otherwise the last
  // product would end up hidden behind it (OQ-24).
  useLayoutEffect(() => {
    const footer = footerRef.current;
    if (!footer) return undefined;

    const measure = () => setFooterHeight(footer.offsetHeight);
    measure();

    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(footer);
    return () => observer.disconnect();
  }, [isOpen]);

  const handleCheckout = () => {
    if (total.productQuantity) {
      // The confirmation shows the final Total only (AC-08, D-38).
      alert(
        `Checkout - Total: ${formatCents(
          breakdown.totalCents,
          total.currencyFormat,
          total.currencyId
        )}`
      );
    } else {
      alert('Add some product in the cart!');
    }
  };

  const handleToggleCart = (isOpen: boolean) => () =>
    isOpen ? closeCart() : openCart();

  return (
    <S.Container isOpen={isOpen}>
      <S.CartButton onClick={handleToggleCart(isOpen)}>
        {isOpen ? (
          <span>X</span>
        ) : (
          <S.CartIcon>
            <S.CartQuantity title="Products in cart quantity">
              {total.productQuantity}
            </S.CartQuantity>
          </S.CartIcon>
        )}
      </S.CartButton>

      {isOpen && (
        <S.CartContent>
          <S.CartContentHeader>
            <S.CartIcon large>
              <S.CartQuantity>{total.productQuantity}</S.CartQuantity>
            </S.CartIcon>
            <S.HeaderTitle>Cart</S.HeaderTitle>
          </S.CartContentHeader>

          <CartProducts products={products} />
          <S.FooterSpacer
            data-testid="cart-footer-spacer"
            aria-hidden="true"
            style={{
              height: `${Math.max(
                0,
                footerHeight - SPACE_ALREADY_BELOW_PRODUCTS
              )}px`,
            }}
          />

          <S.CartFooter ref={footerRef}>
            <PromoCode />
            <PricingBreakdown
              breakdown={breakdown}
              currencyFormat={total.currencyFormat}
              currencyId={total.currencyId}
            />
            {total.installments && hasItems(products) ? (
              <S.InstallmentHint>
                {`OR UP TO ${total.installments} x ${
                  total.currencyFormat
                } ${formatPrice(
                  // Final Total / max installments, half up in cents (D-39, D-40, D-41).
                  installmentCents(breakdown.totalCents, total.installments) /
                    100,
                  total.currencyId
                )}`}
              </S.InstallmentHint>
            ) : null}
            <S.CheckoutButton onClick={handleCheckout} autoFocus>
              Checkout
            </S.CheckoutButton>
          </S.CartFooter>
        </S.CartContent>
      )}
    </S.Container>
  );
};

export default Cart;
