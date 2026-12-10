// All money in this module is integer cents (D-23, DR-01, DR-09).

export type PromoCodeId = 'SAVE10' | 'FLAT5' | 'FREESHIP';

interface IPromoRuleBase {
  // Optional minimum pre-discount Subtotal, in cents, inclusive (D-11, D-12).
  minimumSubtotalCents?: number;
}

export interface IPercentagePromoRule extends IPromoRuleBase {
  type: 'percentage';
  percentage: number;
}

export interface IFixedPromoRule extends IPromoRuleBase {
  type: 'fixed';
  amountCents: number;
}

export interface IFreeShippingPromoRule extends IPromoRuleBase {
  type: 'freeShipping';
}

export type PromoRule =
  | IPercentagePromoRule
  | IFixedPromoRule
  | IFreeShippingPromoRule;

export type PromoCodeConfig = Record<PromoCodeId, PromoRule>;
