// The installment hint amount in whole cents (REQ-08, P-07, D-39, D-40):
// the final Total divided by the number of installments, rounded half up in
// integer cents (D-13). Integer arithmetic only: round(a / n) is
// floor((2a + n) / 2n), so there is no float tie error.
// No installments (an empty cart) gives 0; the caller does not show a hint then.
export const installmentCents = (
  totalCents: number,
  installments: number
): number =>
  installments > 0
    ? Math.floor((2 * totalCents + installments) / (2 * installments))
    : 0;
