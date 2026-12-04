import { PromoCodeConfig } from './types';

// Approved codes only (D-01). No expiry support (D-02, OQ-11 decision).
// SAVE10 and FREESHIP have no minimum set; OQ-10 is still open.
export const PROMO_CODES: PromoCodeConfig = {
  SAVE10: { type: 'percentage', percentage: 10 },
  FLAT5: { type: 'fixed', amountCents: 500, minimumSubtotalCents: 3000 },
  FREESHIP: { type: 'freeShipping' },
};
