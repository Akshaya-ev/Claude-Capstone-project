Status: Pending human review

# Phase 6 code review: promo codes and pricing breakdown

- **Reviewer role:** `code-reviewer` subagent (read-only; Read, Grep and Glob only)
- **Human reviewer and decision owner:** Akshaya EV (sole reviewer)
- **Date:** 2026-12-04
- **Scope:** the implementation on `feature/claude-sdlc` (T-01 to T-19, Phase 5 approved on 2026-12-04, see `docs/approvals.md`)
- **Sources of rules:** `docs/requirements.md` (AC-01 to AC-08, P-01 to P-07, D-01 to D-41), `docs/architecture.md`, `docs/design-review.md`, `docs/impl-plan.md`

**Provenance.** The findings below are the subagent's report, saved as returned. The only change is that HTML-escaped characters in code snippets were restored. The reviewer ran no tests, coverage, typecheck, lint or browser. It did not read `breakdown.test.ts`, `installment.test.ts`, `boundaries.test.ts`, `subtotal.test.ts`, `format.test.ts`, `reconcile.test.ts` or the existing `CartContextProvider` and `Cart` snapshots in full. The main session has not re-verified the findings and made no change to the implementation as a result of this review.

**Not reported as defects (still open by decision):** OQ-16 (FREESHIP Discount line), OQ-21, OQ-24 (footer layout, needs a browser check), re-applying the same code, and the baseline problems (10 `tsc` errors, 7 lint errors, 9 class-hash snapshot failures).

## Summary

No blockers and no major defects. The pricing rules match D-05 to D-15 and D-33 to D-41. AC-01 to AC-08 and P-01 to P-07 all have tests. Three minor issues and three suggestions were found.

| Severity   | Count          |
| ---------- | -------------- |
| Blocker    | 0              |
| Major      | 0              |
| Minor      | 3 (R-01..R-03) |
| Suggestion | 3 (R-04..R-06) |

## Findings

### R-01 (minor, behavior / empty cart) CONFIRMED

**Where:** `src/utils/pricing/shipping.ts:20`, with `src/utils/pricing/breakdown.ts:36` and `src/utils/pricing/eligibility.ts:8-9`.

**What is wrong:** A cart whose lines all have quantity 0 counts as empty in some places and non-empty in others.

- `calculateShipping` tests `items.length === 0`.
- `hasItems` tests `quantity > 0`.
- `docs/architecture.md:107` (DR-05) says one `hasItems` predicate is used by the promo UI, `reconcileCode` and the breakdown. The breakdown does not use it.

**Failure scenario:**

1. A caller drops a single `isFreeShipping: false` line to quantity 0. `decreaseProductQuantity` has no floor, but the UI disables the button at 1, so only non-UI callers can do this.
2. `hasItems` is false, so the promo input is hidden and any code is removed with the D-36 message.
3. The footer still shows Shipping $5.00 and Total $5.00, and the installment hint shows (`total.installments` is still above 0).
4. Checkout alerts "Add some product in the cart!".

**Test gap:** The `promoReconcile` test "a product whose quantity reaches 0" checks only the code and the message. `usePromoCode.test.tsx` has no quantity-0 breakdown assertion. `shipping.test.ts` covers only `[]`.

**Suggested fix:** Have `calculateBreakdown` zero the shipping when `!hasItems(items)`, or filter to `quantity > 0` before calling `calculateShipping`. Add a test that a quantity-0-only cart gives a $0.00 breakdown and no hint.

### R-02 (minor, borderline major, accessibility) CONFIRMED by calculation

**Where:** `src/components/Cart/PromoCode/style.ts:15-19` (Label), line 26 (Input border), and `src/components/Cart/PricingBreakdown/style.ts:16-24`.

**What is wrong:** These styles use `#5b5a5e` on the footer background `#1b1a20` (`theme.ts:7`). The calculated contrast is about 2.5:1, below the 4.5:1 WCAG AA text minimum and the 3:1 non-text minimum.

**Why it matters:** The same grey is already used by the old SUBTOTAL and the installment hint. Now the label of a new form control, the input border, and every breakdown label and value, including the Discount amount, use it. The code's own note says messages never rely on colour alone, so this is about legibility, not colour-only meaning.

**Suggested fix:** Use `#ececec` or a lighter grey for the "Promo code" label, the input border and the breakdown rows. There is no AA-contrast test to add, so check it in a browser.

### R-03 (minor, regression risk / unconfirmed assumption) CONFIRMED

**Where:** `src/components/Cart/Cart.tsx:40-46` and `src/components/Cart/Cart.checkout.test.tsx:78-102`.

**What is wrong:** The alert is now `Checkout - Total: $55.00`, with no space after the symbol.

- The original alert, per `requirements.md:111`, is `Subtotal: <currencyFormat> <formatPrice>`. The installment hint still prints `$ 6.11`.
- D-38 fixes only the `Checkout - ` prefix and the word `Total:`. The amount format is recorded as an implementation assumption (`requirements.md:229`).
- The tests lock in the unspaced form.

**Impact:** The alert and the hint now format money differently.

**Suggested fix:** Ask the human to confirm `$55.00` versus `$ 55.00` in the Phase 6 decision. If the answer is `$ 55.00`, change the alert and its four assertions. If it stays, update D-38.

### R-04 (suggestion, accessibility) PLAUSIBLE

**Where:** `src/components/Cart/PromoCode/PromoCode.tsx:74` and `src/components/Cart/PromoCode/style.ts:86`.

**Details:**

- `role="alert"` is assertive, and it is used for the success message too. `role="status"` would suit the success message better, although D-19 says "alert region".
- A repeated identical message, such as "Promo code is not valid" twice, does not change the DOM, so screen readers do not announce it again.
- The input has no `aria-describedby` pointing at the message.

**Suggested fix:** Optionally add `aria-describedby`, or re-key the message node per Apply. Only a screen reader check can confirm the behavior.

### R-05 (suggestion, test quality) CONFIRMED

**Where:** `src/components/Cart/Cart.checkout.test.tsx:12-24` and `:141-145`.

**What is wrong:** `product()` spreads `mockCartProducts[0]` and never sets `sku`. `CartProducts.tsx:14` uses `key={p.sku}`. The test "uses the largest installment count" adds two products with the same `sku`, which gives duplicate React keys. The `promo.integration` and `promo.boundaries` tests avoid this by assigning real skus.

**Impact:** The assertions still pass because they read context state, but the test logs a key warning and could break if rendering changes.

**Suggested fix:** Give each product its own `sku`, as the other two files do.

### R-06 (suggestion, hygiene and tests) CONFIRMED

- `src/components/Cart/style.ts:125-148` still exports `Sub`, `SubPrice`, `SubPriceValue` and `SubPriceInstallment`. A grep found no uses, so they are dead code after the SUBTOTAL block was replaced.
- Several UI assertions use `toHaveTextContent('string')`, which matches substrings. AC-03's exact text with no trailing period is checked exactly only in `messages.test.ts`. That is acceptable, but a `toHaveTextContent(/^Promo code is not valid$/)` assertion in one integration test would close the gap.
- `PromoCode.test.tsx` simulates Enter with `fireEvent.submit`. A `userEvent.type('{enter}')` test would exercise real implicit submission. Check whether `@testing-library/user-event` is already a dependency before adding it.

## Requirement coverage

| Criterion | Where tested                                                                                                       | Verdict                |
| --------- | ------------------------------------------------------------------------------------------------------------------ | ---------------------- |
| AC-01     | `promo.integration`, `Cart.footer`, `PromoCode.test`                                                               | adequate               |
| AC-02     | `promo.integration`, `usePromoCode.test`, `PricingBreakdown.test`, `boundaries` (rounding)                         | adequate               |
| AC-03     | `promo.integration`, `usePromoCode.test`, `validateCode.test` (including prototype names), `messages.test` (exact) | adequate               |
| AC-04     | `promo.integration` (including $0.01), `promo.boundaries` (2999 and 3000), `validateCode.test`                     | adequate               |
| AC-05     | `promo.integration`, `usePromoCode.test`, `PromoCode.test`                                                         | adequate               |
| AC-06     | `shipping.test`, `promo.integration`, `promo.boundaries` (9999 and 10000)                                          | adequate               |
| AC-07     | `promoReconcile`, `promo.integration`, `promo.boundaries` (30.00 and 29.99, stale-frame render capture)            | adequate               |
| AC-08     | `promo.integration` (Remove), `Cart.checkout` (alert), `discount.test` (capping with injected rules)               | adequate               |
| P-01      | `validateCode.test`, `promo.integration`, `PromoCode.test`                                                         | adequate               |
| P-02      | `promoReconcile`, `promo.integration`                                                                              | adequate               |
| P-03      | `promoReconcile`, `promo.integration`                                                                              | adequate               |
| P-04      | `promo.integration`, `Cart.footer`, `PromoCode.test`                                                               | adequate               |
| P-05      | `discount.test`, `breakdown.test` (not read in full); no shipped code reaches 100%                                 | adequate at unit level |
| P-06      | `usePromoCode.test`, `PromoCode.test`, `promo.integration`                                                         | adequate               |
| P-07      | `Cart.checkout` (no code, SAVE10, Remove, max installments, half-up tie)                                           | adequate               |

Coverage gaps outside the criteria: the quantity-0 breakdown (R-01) and a Cart-level StrictMode check (only the hook-level one exists).

## Checked and found fine

- **Pricing rules, traced in code:**
  - `Math.round(price * 100) * quantity` handles float prices correctly.
  - `percentOfCents` is integer half-up.
  - FLAT5's minimum is inclusive at 3000 cents on the pre-discount Subtotal.
  - The $100.00 shipping threshold is inclusive and reads the pre-discount Subtotal.
  - The discount is capped at the Subtotal, so the Total is never negative.
  - `installmentCents` is exact integer half-up.
- **Code handling:**
  - Prototype-like names such as `constructor` are rejected by the own-property check.
  - Trim and uppercase give canonical codes (D-35).
  - A rejected code leaves the previous one active (D-33).
  - Empty or whitespace input does nothing, both through the disabled Apply button and in the hook.
- **Re-validation timing:**
  - The provider effect and the derived `effectiveCode` use the same `reconcileCode`, cents Subtotal and `hasItems`, so they cannot disagree.
  - There is no stale-frame discount, and the hook test captures every render.
  - The effect is idempotent and does not loop.
  - `previousProducts` is updated before any branch, so StrictMode is safe.
  - A message set by removal is not cleared by the follow-up render. The next cart change clears it (D-37).
- **Empty cart:**
  - The input is hidden and the code is removed with the exact D-36 text.
  - The alert region stays mounted.
  - The hint is hidden.
  - Checkout shows the existing "Add some product" message.
- **Accessibility:**
  - The label is bound by `htmlFor`.
  - The form and groups have names.
  - Remove has a specific `aria-label` and returns focus to the input.
  - Apply is a real disabled button.
  - The spacer is `aria-hidden`.
  - Checkout keeps its `autoFocus`, and a test pins that.
- **Regression:** the existing `total.totalPrice` and the add, remove and quantity paths are untouched. `usePromoCode` is pure per consumer.

## Could not be verified

- Tests, typecheck, lint and coverage were not run by the reviewer. It could not identify the uncovered branch near `Cart.tsx:53` by reading. `handleToggleCart` and both `ResizeObserver` paths appear covered, so check the coverage report.
- The OQ-24 layout is browser-only. One related point to check there: the `::before` shadow gradient at `top: -20px` may be clipped now that `CartFooter` has `overflow-y: auto` (`src/components/Cart/style.ts:173-199`).
- Screen-reader announcements (R-04) were not tested.
- The nine existing snapshot failures are class-hash drift per the brief. The reviewer did not inspect them.

## Human decision (Phase 6)

Stated by Akshaya EV in session on 2026-12-04, and recorded in `docs/approvals.md`:

- **R-01:** fix. Done: `calculateBreakdown` ignores quantity-0 lines when working out shipping, and the Cart hides the installment hint when no item is bought (`hasItems`). Tests were written first and failed first.
- **R-02:** fix. Done: label, input border and breakdown text use `#b4b3b8` and `#8b8a90` (8.30:1 and 5.05:1 on `#1b1a20`, calculated). The old `#5b5a5e` was 2.53:1. Not checked in a browser. The installment hint keeps its original `#5b5a5e`, since it is the existing look; say if it should change too.
- **R-03:** the alert stays `$55.00`. Recorded as D-42. No code change.
- **R-04, R-05, R-06:** not selected, so they stay open. R-05 (duplicate `sku` in `Cart.checkout.test.tsx`) and R-06 (dead styled exports, loose substring assertions) are not addressed.

The `Status:` line above is unchanged; only you can change it.
