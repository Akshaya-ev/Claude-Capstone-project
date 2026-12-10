import {
  createContext,
  useContext,
  useEffect,
  useRef,
  FC,
  PropsWithChildren,
  useState,
} from 'react';
import { ICartProduct, ICartTotal } from 'models';
import {
  PromoCodeId,
  computeSubtotalCents,
  hasItems,
  reconcileCode,
  removalMessage,
} from 'utils/pricing';

export interface ICartContext {
  isOpen: boolean;
  setIsOpen(state: boolean): void;
  products: ICartProduct[];
  setProducts(products: ICartProduct[]): void;
  total: ICartTotal;
  setTotal(products: any): void;
  appliedPromoCode: PromoCodeId | null;
  setAppliedPromoCode(code: PromoCodeId | null): void;
  promoMessage: string | null;
  setPromoMessage(message: string | null): void;
}

const CartContext = createContext<ICartContext | undefined>(undefined);
const useCartContext = (): ICartContext => {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error('useCartContext must be used within a CartProvider');
  }

  return context;
};

const totalInitialValues = {
  productQuantity: 0,
  installments: 0,
  totalPrice: 0,
  currencyId: 'USD',
  currencyFormat: '$',
};

const CartProvider: FC<PropsWithChildren> = (props) => {
  const [isOpen, setIsOpen] = useState(false);
  const [products, setProducts] = useState<ICartProduct[]>([]);
  const [total, setTotal] = useState<ICartTotal>(totalInitialValues);
  const [appliedPromoCode, setAppliedPromoCode] = useState<PromoCodeId | null>(
    null
  );
  const [promoMessage, setPromoMessage] = useState<string | null>(null);
  const previousProducts = useRef(products);

  // Re-validates the applied code whenever the cart changes (REQ-07, AC-07).
  // Passive effect on purpose: one painted frame may show the stale state
  // before it is corrected (DR-04), and the effect is idempotent, so it is safe
  // under StrictMode.
  useEffect(() => {
    const cartChanged = previousProducts.current !== products;
    previousProducts.current = products;

    const itemsPresent = hasItems(products);

    if (
      appliedPromoCode &&
      !reconcileCode(
        appliedPromoCode,
        computeSubtotalCents(products),
        itemsPresent
      )
    ) {
      // D-15 for an ineligible cart, D-36 for an empty one (D-17).
      setAppliedPromoCode(null);
      setPromoMessage(removalMessage(appliedPromoCode, itemsPresent));
    } else if (cartChanged) {
      // A message lives until the next Apply, Remove or cart change (D-37).
      setPromoMessage(null);
    }
  }, [products, appliedPromoCode]);

  const CartContextValue: ICartContext = {
    isOpen,
    setIsOpen,
    products,
    setProducts,
    total,
    setTotal,
    appliedPromoCode,
    setAppliedPromoCode,
    promoMessage,
    setPromoMessage,
  };

  return <CartContext.Provider value={CartContextValue} {...props} />;
};

export { CartProvider, useCartContext };
