Status: Pending human review

# Phase 7 verification: Promo Codes and Pricing Breakdown (User Story 1)

Branch `feature/claude-sdlc`, HEAD `f5af61f`, nothing pushed. This file records what was actually run, what the evidence shows, and a manual UAT script for a human. No source, test, snapshot or config file was changed to produce it. No browser was used. Nothing here is a sign-off.

Sources of business rules: the story (`docs/source/User_Story_1_Promo_Codes_and_Pricing_Breakdown.docx`, byte-identical to `User Story/User_Story_1_Promo_Codes_and_Pricing_Breakdown.docx`, checked with `cmp`) and `docs/requirements.md` (AC-01..AC-08 in 7.1, P-01..P-07 in 7.2, decisions D-01..D-42). Note: the `Status:` line of `docs/requirements.md` still reads `Pending human review`; `docs/approvals.md` records Phase 1 as approved in session. Only a human changes that line.

## 1. Environment

| Item                    | Value                                                                                                                                                                                              |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node                    | v26.12.0 (the project pins `"node": "14.17.3"` in `package.json` engines; Node 14.17.3 was NOT used)                                                                                               |
| npm                     | 11.20.0                                                                                                                                                                                            |
| Installed (read at run) | react 18.3.1, styled-components 5.3.11, typescript 4.9.5, react-scripts 5.0.1, jest 27.5.1 (`docs/phase-0-baseline.md` notes `npm ci` fails on the lockfile, so these are not the locked versions) |
| Shell                   | Git Bash on Windows 11; `CI=true` exported for every jest run                                                                                                                                      |
| `git status --short`    | ` M docs/approvals.md`, `?? .vscode/`, `?? "User Story/"` (before and after the runs; no `src/` change, no snapshot change)                                                                        |

## 2. Exact UI messages: story vs code vs test

The story was read by unzipping `word/document.xml` from the .docx (readable with `unzip`). All eight AC lines in `docs/requirements.md` 7.1 match the story text (script comparison after removing markdown markers; AC-02 contains the true minus sign U+2212 in `−$5.00` in both, confirmed by the bytes `E2 88 92` in the .docx XML), and the eight REQ bodies are present in the requirements table. The line-by-line human comparison that `docs/requirements.md` section 1 says was not done remains the human's to do.

Code strings are in `src/utils/pricing/messages.ts`, `src/components/Cart/Cart.tsx` and `src/components/Cart/PricingBreakdown/PricingBreakdown.tsx`.

| #   | Message                                    | Story text                                                                                                                                                                   | Code text (what the user sees)                                                                                                                                                                                                    | Source of the exact wording                                                                                 | Test(s) that pin it                                                                                                                                                                                                                                                               | Verdict                                                                                                                               |
| --- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Unknown code (AC-03)                       | `"Promo code is not valid"` (quoted, no period)                                                                                                                              | `Promo code is not valid` (`notValidMessage`)                                                                                                                                                                                     | Story                                                                                                       | `messages.test.ts` "notValidMessage (AC-03) > is exactly ..." (exact `toBe`); `usePromoCode.test.tsx` AC-03 (`toBe`); UI: `PromoCode.test.tsx`, `promo.integration.test.tsx` (`toHaveTextContent`, substring match)                                                               | Match                                                                                                                                 |
| 2   | FLAT5 under minimum (AC-04)                | `"Add $10.00 more to use this code"` for a $20.00 Subtotal                                                                                                                   | `Add $10.00 more to use this code` (`shortfallMessage`; amount = exact shortfall, two decimals, no space after `$`)                                                                                                               | Story for the $10.00 case; D-16 for other amounts (for example `Add $0.01 more ...`, `Add $29.99 more ...`) | `messages.test.ts` "shortfallMessage (AC-04, D-16)" (4 tests); `usePromoCode.test.tsx` AC-04; `promo.integration.test.tsx` AC-04 (2 tests); `PromoCode.test.tsx` "FLAT5 under its minimum shows the exact shortfall"                                                              | Match                                                                                                                                 |
| 3   | Success                                    | "a success message with the code name is shown" (no text given)                                                                                                              | `Promo code "SAVE10" applied successfully.` (canonical uppercase code, straight double quotes)                                                                                                                                    | D-14 (text), D-35 (canonical code name)                                                                     | `messages.test.ts` "successMessage (D-14, D-35)"; `PromoCode.test.tsx`; `promo.integration.test.tsx`; `usePromoCode.test.tsx`; `Cart.footer.test.tsx` (SAVE10 on $50.00)                                                                                                          | Exact text is a human decision, not story text                                                                                        |
| 4   | Auto-removal, cart still has items (AC-07) | "the shopper is told why" (no text given)                                                                                                                                    | `Promo code "FLAT5" was removed because the cart no longer meets the eligibility requirements.`                                                                                                                                   | D-15, D-35                                                                                                  | `messages.test.ts` "ineligibleRemovalMessage (D-15)"; `PromoCode.test.tsx` "the D-15 message shows when the cart stays non-empty ..."; `promo.integration.test.tsx` AC-07; `promo.boundaries.test.tsx`; `usePromoCode.test.tsx`; `promoReconcile.test.tsx`                        | Exact text is a human decision, not story text                                                                                        |
| 5   | Removal because the cart is empty          | AC-01 says only that the promo input is not available for an empty cart; REQ-07 says "with a visible message" for ineligible codes; no empty-cart text anywhere in the story | `Promo code removed because the cart is empty.` (no code name; shown in the always-mounted alert region while the input is hidden)                                                                                                | D-17 (behaviour), D-36 (exact text)                                                                         | `messages.test.ts` "emptyCartRemovalMessage (D-36)"; `PromoCode.test.tsx` "emptying the cart hides the input and Apply and shows the D-36 message"; `Cart.footer.test.tsx`; `promo.integration.test.tsx` "D-17, D-36 ..."; `promoReconcile.test.tsx` (3); `usePromoCode.test.tsx` | Exact text is a human decision, not story text. Where it shows while the input is hidden is OQ-21 (open)                              |
| 6   | Checkout alert (AC-08)                     | "the confirmation shows the final Total including the discount and shipping" (no text given)                                                                                 | `Checkout - Total: $55.00` style: the existing `Checkout - ` prefix, `Total:` instead of `Subtotal:`, amount as `$55.00` with no space after `$`, no Discount or Shipping lines. Empty cart keeps `Add some product in the cart!` | D-38 (label, Total only), D-42 (amount format `$55.00`)                                                     | `Cart.checkout.test.tsx` "Checkout confirmation (AC-08, D-38)" (6 tests) via a `window.alert` spy                                                                                                                                                                                 | Exact text is a human decision, not story text. Real `alert()` not seen in a browser                                                  |
| 7   | Discount value (AC-02)                     | `−$5.00` (U+2212 in the .docx XML; verified bytes `E2 88 92`)                                                                                                                | `−$5.00` with U+2212 (`PricingBreakdown.tsx`), zero shown as `$0.00`                                                                                                                                                              | Story                                                                                                       | `PricingBreakdown.test.tsx`, `Cart.footer.test.tsx`, `promo.integration.test.tsx`, `promo.boundaries.test.tsx` (all expect U+2212)                                                                                                                                                | Match                                                                                                                                 |
| 8   | Discount row label                         | "Discount (with the applied code)" (no text given)                                                                                                                           | `Discount (SAVE10)`; `Discount` when no code                                                                                                                                                                                      | Implementation choice (architecture says "Discount (with code)"); no D-number found                         | `PricingBreakdown.test.tsx` "shows Discount as $0.00 with no code in the label", "... -$5.00 next to the code"                                                                                                                                                                    | Pattern only in story; wording not a recorded decision. For FREESHIP the label shows `Discount (FREESHIP)` and `$0.00`: OQ-16 is open |
| 9   | Installment hint (REQ-08)                  | "installment hint shall use the final Total" (no text given)                                                                                                                 | Existing format kept: `OR UP TO 5 x $ 9.00` (space after `$`)                                                                                                                                                                     | D-39, D-40, D-41; format kept as existing (D-42 note)                                                       | `Cart.checkout.test.tsx` "installment hint (P-07, D-39, D-40, D-41)" (6 tests); `installment.test.ts`                                                                                                                                                                             | Format differs on purpose from the breakdown (`$9.00`)                                                                                |

No mismatch between story text and code text was found for the strings that the story does give (rows 1, 2, 7). Rows 3 to 6, 8 and 9 have no story text, so their exact wording rests on the cited D-numbers (rows 3 to 6, 9) or on the implementation (row 8). Weakness noted in `docs/code-review.md` R-06 (deferred): most UI-level assertions use substring matching; exact matching exists only in `messages.test.ts` and the hook tests.

## 3. Commands run and results

All run from the repo root. Output is copied; nothing paraphrased except where marked.

### 3.1 Focused feature suites

Command:

```
CI=true npx react-scripts test --watchAll=false src/utils/pricing src/contexts/cart-context src/components/Cart --verbose=false
```

Result (exit code 1, because of 3 snapshot failures in this path set):

```
Test Suites: 3 failed, 25 passed, 28 total
Tests:       3 failed, 287 passed, 290 total
Snapshots:   3 failed, 1 passed, 4 total
Ran all test suites matching /src\\utils\\pricing|src\\contexts\\cart-context|src\\components\\Cart/i.
```

Per-file counts came from a second identical run with `--json --outputFile=<temp file>` (same 287 passed / 3 failed / 290 total):

| File                                                                                      | Passed | Failed | Total |
| ----------------------------------------------------------------------------------------- | -----: | -----: | ----: |
| src/components/Cart/Cart.checkout.test.tsx                                                |     12 |      0 |    12 |
| src/components/Cart/Cart.footer.test.tsx                                                  |     13 |      0 |    13 |
| src/components/Cart/Cart.test.tsx (pre-existing snapshot)                                 |      0 |      1 |     1 |
| src/components/Cart/CartProducts/CartProduct/CartProduct.test.tsx (pre-existing snapshot) |      0 |      1 |     1 |
| src/components/Cart/CartProducts/CartProducts.test.tsx                                    |      1 |      1 |     2 |
| src/components/Cart/PricingBreakdown/PricingBreakdown.test.tsx                            |     11 |      0 |    11 |
| src/components/Cart/PromoCode/PromoCode.test.tsx                                          |     19 |      0 |    19 |
| src/components/Cart/**tests**/promo.boundaries.test.tsx                                   |     12 |      0 |    12 |
| src/components/Cart/**tests**/promo.integration.test.tsx                                  |     23 |      0 |    23 |
| src/contexts/cart-context/**tests**/CartContextProvider.test.tsx                          |      1 |      0 |     1 |
| src/contexts/cart-context/**tests**/promoReconcile.test.tsx                               |     20 |      0 |    20 |
| src/contexts/cart-context/**tests**/useCart.test.tsx                                      |      2 |      0 |     2 |
| src/contexts/cart-context/**tests**/useCartProducts.test.tsx                              |      6 |      0 |     6 |
| src/contexts/cart-context/**tests**/useCartTotal.test.tsx                                 |      1 |      0 |     1 |
| src/contexts/cart-context/**tests**/usePromoCode.test.tsx                                 |     21 |      0 |    21 |
| src/utils/pricing/**tests**/boundaries.test.ts                                            |     17 |      0 |    17 |
| src/utils/pricing/**tests**/breakdown.test.ts                                             |     21 |      0 |    21 |
| src/utils/pricing/**tests**/discount.test.ts                                              |     18 |      0 |    18 |
| src/utils/pricing/**tests**/eligibility.test.ts                                           |      8 |      0 |     8 |
| src/utils/pricing/**tests**/format.test.ts                                                |      4 |      0 |     4 |
| src/utils/pricing/**tests**/installment.test.ts                                           |      6 |      0 |     6 |
| src/utils/pricing/**tests**/messages.test.ts                                              |     13 |      0 |    13 |
| src/utils/pricing/**tests**/normalizeCode.test.ts                                         |      4 |      0 |     4 |
| src/utils/pricing/**tests**/promoCodes.test.ts                                            |      6 |      0 |     6 |
| src/utils/pricing/**tests**/reconcile.test.ts                                             |     11 |      0 |    11 |
| src/utils/pricing/**tests**/shipping.test.ts                                              |     15 |      0 |    15 |
| src/utils/pricing/**tests**/subtotal.test.ts                                              |      7 |      0 |     7 |
| src/utils/pricing/**tests**/validateCode.test.ts                                          |     15 |      0 |    15 |

All 25 feature-related suites pass. The 3 failing tests are the pre-existing "should render correctly" snapshot tests (section 3.6).

### 3.2 Full suite

Command: `CI=true npm test -- --watchAll=false` (script `react-scripts test --silent`).

```
Test Suites: 9 failed, 30 passed, 39 total
Tests:       9 failed, 295 passed, 304 total
Snapshots:   9 failed, 3 passed, 12 total
 › 9 snapshots failed from 9 test suites. Inspect your code changes or re-run jest with `-u` to update them.
exit=1
```

Matches the last known result (9 failed / 295 passed of 304) and was re-measured here, not copied. The exit code is non-zero only because of the 9 snapshot failures.

### 3.3 Coverage

Command: `CI=true npm test -- --coverage --watchAll=false`. Result: same test counts as 3.2 (`Tests: 9 failed, 295 passed, 304 total`), exit 1.

Search of the full output for the word "threshold" (case-insensitive): no matches. Jest therefore printed no coverage-threshold failure message in this run. The exit code of 1 is explained by the 9 snapshot failures and says nothing about thresholds, so the comparison below was done from the numbers.

Totals row against `package.json` `jest.coverageThreshold.global`:

| Metric     | Actual (All files) | Threshold | Actual >= threshold |
| ---------- | -----------------: | --------: | ------------------- |
| Statements |             95.69% |       90% | Yes                 |
| Branches   |                90% |       64% | Yes                 |
| Functions  |             94.92% |       90% | Yes                 |
| Lines      |             96.18% |       90% | Yes                 |

By my comparison all four are above their thresholds, and jest reported no threshold failure. Caveat: coverage was measured while 9 pre-existing snapshot tests were failing (as in `docs/phase-0-baseline.md`, where branches 51.72% and functions 88.65% were below threshold).

Rows for feature files (copied from the table; files not listed are 100 / 100 / 100 / 100):

```
File                                          | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
All files                                     |   95.69 |       90 |   94.92 |   96.18 |
 src/components/Cart                          |   98.18 |    96.42 |   95.23 |      98 |
  Cart.tsx                                    |     100 |    93.75 |     100 |     100 | 53
  style.ts                                    |   96.55 |      100 |   92.85 |   96.55 | 141
 src/components/Cart/PricingBreakdown         |     100 |      100 |     100 |     100 |
  PricingBreakdown.tsx                        |     100 |      100 |     100 |     100 |
 src/components/Cart/PromoCode                |     100 |      100 |     100 |     100 |
  PromoCode.tsx                               |     100 |      100 |     100 |     100 |
 src/contexts/cart-context                    |   98.98 |    95.83 |     100 |   98.95 |
  CartContextProvider.tsx                     |      96 |     87.5 |     100 |      96 | 36
  usePromoCode.ts, useCart.ts, useCartProducts.ts, useCartTotal.ts | 100 | 100 | 100 | 100 |
 src/utils/pricing                            |     100 |      100 |     100 |     100 |
  breakdown, discount, eligibility, format, installment, messages, normalizeCode, promoCodes, reconcile, shipping, subtotal, validateCode (each) | 100 | 100 | 100 | 100 |
```

The uncovered items, read from source: `Cart.tsx:53` is the open/close toggle ternary branch (`isOpen ? closeCart() : openCart()`); `CartContextProvider.tsx:36` is the "must be used within a CartProvider" throw; `Cart/style.ts:141` is a dead styled export (`SubPriceValue`, code-review R-06, deferred). Outside the feature, `CartProduct.tsx` (70% statements, 25% functions), `Product.tsx`, `Filter.tsx` and a few others are below 90% but are not feature files.

### 3.4 Typecheck

Command: `npm run typecheck` (`tsc --noEmit`). Exit code 2, 10 errors:

```
src/contexts/cart-context/__tests__/useCartProducts.test.tsx(47,28): error TS2540: Cannot assign to 'default' because it is a read-only property.
  ... same TS2540 at lines 67, 89, 106, 124, 142 (6 errors in this file)
src/index.tsx(2,33): error TS7016: Could not find a declaration file for module 'react-dom/client'. ...
src/index.tsx(20,6): error TS2786: 'ThemeProvider' cannot be used as a JSX component.
src/index.tsx(21,8): error TS2786: 'GlobalStyle' cannot be used as a JSX component.
src/utils/test/test-utils.tsx(8,18): error TS2786: 'ThemeProvider' cannot be used as a JSX component.
```

6 + 3 + 1 = 10 errors in 3 files, identical in file and count to `docs/phase-0-baseline.md`. `git diff main --stat` for these files shows no change. No new file or error appears. Typecheck does NOT pass; the baseline errors are unchanged.

### 3.5 Lint

Command: `npm run lint` (`eslint ./src`). Exit code 1:

```
✖ 9 problems (7 errors, 2 warnings)
```

Files: `src/commons/Checkbox/Checkbox.test.tsx` (4 errors), `src/components/Cart/CartProducts/CartProducts.test.tsx` (1), `src/components/Filter/Filter.test.tsx` (1), `src/contexts/products-context/__tests__/ProductsContextProvider.test.tsx` (1), plus 2 warnings in `src/commons/style/index.d.ts`. This is the baseline (7 errors, 2 warnings) in files the feature did not change (`git diff main --stat` shows none of them modified). No lint error or warning in any feature file. Lint does NOT pass.

### 3.6 Snapshot comparison

- The same 9 suites fail as in `docs/phase-0-baseline.md` and `.claude/hooks/baseline-test-failures.json`: Cart, CartProducts, CartProduct, Products, Product, Filter, Loader, GithubCorner, App (each "should render correctly"). No other test fails.
- `git status --short -- '*__snapshots__*'` printed nothing, `git diff --stat main -- '*.snap'` printed nothing, `git diff --stat -- '*.snap'` printed nothing. No snapshot file differs from `main` and none was updated (`-u` was never used).
- Diff counts in the Cart family, from the jest output of the full run (script: count `-`/`+` lines, then compare each `class="..."` pair after removing the trailing hash token):

| Snapshot     | Changed `class=` lines | Other changed lines                                                 | Pairs that differ beyond the trailing hash token | Baseline (`docs/phase-4-snapshot-baseline.md`) |
| ------------ | ---------------------: | ------------------------------------------------------------------- | -----------------------------------------------: | ---------------------------------------------- |
| Cart         |                     16 | 2 (`- "container": <div>` / `+ "container": <div>`, identical text) |                                                0 | 16 + 2                                         |
| CartProducts |                    112 | 0                                                                   |                                                0 | 112                                            |
| CartProduct  |                     36 | 0                                                                   |                                                0 | 36                                             |

Counts match the baseline. The class changes are styled-components hash drift only (example: `Cart__Container-sc-1h98xa9-1 OVjcy` to `... bYpqyd`). The 2 `container` lines are textually identical on both sides; as in the baseline document, why jest marks them changed was not investigated.

## 4. AC-to-test traceability

Test paths are relative to `src/`. File short names: `PC` = `components/Cart/PromoCode/PromoCode.test.tsx`; `PB` = `components/Cart/PricingBreakdown/PricingBreakdown.test.tsx`; `Foot` = `components/Cart/Cart.footer.test.tsx`; `Chk` = `components/Cart/Cart.checkout.test.tsx`; `Int` = `components/Cart/__tests__/promo.integration.test.tsx`; `Bnd` = `components/Cart/__tests__/promo.boundaries.test.tsx`; `UPC` = `contexts/cart-context/__tests__/usePromoCode.test.tsx`; `Rec` = `contexts/cart-context/__tests__/promoReconcile.test.tsx`; `util/` = `utils/pricing/__tests__/`. All tests run under jsdom with Testing Library; none uses a real browser.

| ID    | Given / When / Then (requirements 7.1, 7.2)                                                                                                                                             | Tests (file > test name)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Verdict                                                                                                                                                                                                                                             |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-01 | Cart has >= 1 item, opens: promo input, Apply and breakdown visible. Cart empty: promo input not available.                                                                             | `Int` "AC-01 ... > Given an item, when the cart opens, then input, Apply and breakdown show"; `Int` "... > Given an empty cart, then the promo input is not available"; `Foot` "open cart with items > shows the promo input, Apply and the four breakdown rows"; `Foot` "open empty cart > hides the promo input and Apply but keeps the breakdown and the alert region"; `PC` "cart with items > shows a labelled promo input and an Apply button"; `PC` "empty cart > hides the input and the Apply button"; `Foot` "closed cart > renders no promo or breakdown markup outside the open cart"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Covered (jsdom only; real visibility is UAT)                                                                                                                                                                                                        |
| AC-02 | Subtotal $50.00, apply SAVE10: Discount -$5.00, Total reduced by $5.00 plus any shipping, success message with code name.                                                               | `Int` "AC-02 ... > shows -$5.00, reduces the Total by $5.00 plus shipping, and names the code"; `UPC` "AC-02: applying SAVE10 on a $50.00 Subtotal > shows a $5.00 Discount and a Total reduced by $5.00 plus shipping, with a success message naming the code"; `util/breakdown.test.ts` "SAVE10 on a $50.00 mixed cart (AC-02)" and "the Total is reduced by the Discount, plus any shipping (AC-02)"; `util/discount.test.ts` "SAVE10 on a $50.00 Subtotal is 500 cents (AC-02)"; `PB` "SAVE10 on a $50.00 Subtotal (AC-02) > shows the Discount as -$5.00 next to the code, and the Total reduced by $5.00"; `Foot` "SAVE10 on $50.00 shows a $5.00 discount and the code name"; `PC` "applying a code (AC-02, P-01) > a valid code shows the success message and the applied code with Remove"                                                                                                                                                                                                                                                                                                                                                                                                                     | Covered                                                                                                                                                                                                                                             |
| AC-03 | Unknown code (ABC123), Apply: "Promo code is not valid"; Subtotal, Discount, Total unchanged.                                                                                           | `Int` "AC-03 ... > shows "Promo code is not valid" and leaves the amounts unchanged"; `UPC` "AC-03: an unknown code > shows ... and leaves the amounts unchanged" (exact `toBe`); `PC` "rejected codes (AC-03, AC-04, D-33) > an unknown code shows "Promo code is not valid" and applies nothing"; `util/messages.test.ts` "notValidMessage (AC-03) > is exactly "Promo code is not valid""; `util/validateCode.test.ts` "unknown codes (AC-03)" (4 tests)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Covered                                                                                                                                                                                                                                             |
| AC-04 | FLAT5 needs $30.00, Subtotal $20.00, Apply: rejected with "Add $10.00 more to use this code", no discount.                                                                              | `Int` "AC-04 ... > is rejected with the exact shortfall and no discount"; `Int` "... > a non-whole-dollar shortfall is exact too (D-16)"; `UPC` "AC-04: FLAT5 below its minimum > $20.00 is rejected with "Add $10.00 more to use this code" and no discount"; `util/validateCode.test.ts` "$20.00 is rejected with a $10.00 shortfall (AC-04)"; `util/messages.test.ts` "1000 cents reads "Add $10.00 more to use this code""; `PC` "FLAT5 under its minimum shows the exact shortfall"; `Bnd` "one cent less ($29.99) rejects FLAT5 with a $0.01 shortfall"; `util/boundaries.test.ts` "FLAT5 minimum, inclusive (D-12, AC-04)" (3 tests)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Covered                                                                                                                                                                                                                                             |
| AC-05 | SAVE10 applied, a different valid code entered: only the new code is active, discounts not combined.                                                                                    | `Int` "AC-05 ... > Given SAVE10, when FREESHIP is applied, then only FREESHIP is active"; `Int` "... > Given FLAT5, when SAVE10 is applied, then the discounts are not combined"; `UPC` "AC-05, REQ-04 > SAVE10 then FREESHIP leaves only FREESHIP and no combined discount"; `UPC` "... > SAVE10 then FLAT5 replaces it: the discount is $5.00, not $10.00"; `PC` "only one code at a time (AC-05, REQ-04) > applying another valid code replaces the first"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Covered                                                                                                                                                                                                                                             |
| AC-06 | All items isFreeShipping: Shipping $0.00. Mixed cart: flat fee. FREESHIP applied: Shipping $0.00 regardless of items.                                                                   | `Int` "AC-06 > Given every item is free-shipping, then Shipping is $0.00"; `Int` "> Given a mixed cart, then the flat fee is shown"; `Int` "> Given FREESHIP, then Shipping is $0.00 whatever the items"; `util/shipping.test.ts` "items flagged isFreeShipping (AC-06)" (3), "FREESHIP code (AC-06)" (2), "free-shipping threshold ... (D-07, D-08)" (4), "any one free-shipping condition is enough (D-09)" (3); `util/breakdown.test.ts` "shipping inside the breakdown (D-07, D-09)" (3), "FREESHIP removes shipping and gives no money discount (AC-06)"; `UPC` "FREESHIP and the breakdown (AC-06)"; `PB` "shipping (AC-06)" (2); `Bnd` "free-shipping threshold (D-07, D-08, AC-06)" (5)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Covered. $99.99 and $100.00 edges are exercised with fixtures, not catalog products (see section 6)                                                                                                                                                 |
| AC-07 | FLAT5 applied on $35.00, items removed so Subtotal < $30.00: code removed automatically, Discount $0.00, shopper told why.                                                              | `Int` "AC-07 ... > Given FLAT5 on $35.00, when a line is removed and the Subtotal falls below $30.00, then the code is removed, the Discount is $0.00 and the shopper is told why (D-15)"; `UPC` "re-validation reaches the breakdown > FLAT5 on $35.00 is removed when items bring the Subtotal under $30.00"; `Rec` "AC-07: FLAT5 removed when the Subtotal falls below $30.00" (2); `util/reconcile.test.ts` "AC-07: applied on a $35.00 cart, then items removed below $30.00"; `Bnd` "AC-07 re-validation through a real quantity decrease" (3); `PC` "re-validation messages > the D-15 message shows when the cart stays non-empty but loses eligibility"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Covered                                                                                                                                                                                                                                             |
| AC-08 | Remove: breakdown reverts. Checkout: confirmation shows final Total. Totals rounded to 2 decimals, never negative; 100%/oversized discount cannot push Total below shipping (or $0.00). | Remove: `Int` "AC-08: Remove and the Total > Given a code, when Remove is clicked, then the breakdown reverts"; `UPC` "AC-08: removing the code > reverts the breakdown to the undiscounted values and clears the message"; `PC` "Remove (AC-08, DR-07) > removes the code, clears the message, and moves focus to the input". Checkout: `Chk` "Checkout confirmation (AC-08, D-38)" (6 tests incl. "with SAVE10 it shows the Total after the discount", "after Remove it returns to the undiscounted Total"). Rounding: `Bnd` "SAVE10 rounding half up on odd cents (D-13)" (2); `util/discount.test.ts` "percentOfCents (round half up, D-13)" (5); `util/breakdown.test.ts` "rounding (D-13)" (4). Never negative: `Int` "the Total is never negative, even for a one-cent cart with a discount code"; `util/boundaries.test.ts` "never negative (AC-08) > a one-cent cart with every code stays at or above zero"; `util/breakdown.test.ts` "the Total is never negative for any code across a range of Subtotals". Oversized: `util/breakdown.test.ts` "never negative; oversized discount cannot go below shipping" (5 tests); `util/discount.test.ts` "oversized discounts are capped at the Subtotal" (5 tests) | Covered, with two limits: the 100%+ limb is exercised only with injected rules (no configured code is 100% or more, so the UI cannot reach it), and the Checkout confirmation is checked through a mocked `window.alert`, not a real browser dialog |
| P-01  | " save10 " (case, spaces) is accepted as SAVE10.                                                                                                                                        | `util/normalizeCode.test.ts` (4); `util/validateCode.test.ts` "matching ignores case and surrounding spaces (REQ-02, P-01)" (3); `UPC` "matching ignores case and surrounding spaces (P-01)"; `PC` "matching ignores case and surrounding spaces"; `Int` "P-01: the code is matched ignoring case and spaces, and shown in canonical form"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Covered                                                                                                                                                                                                                                             |
| P-02  | Quantity change makes the code ineligible: code removed with a visible message, breakdown recalculated.                                                                                 | `Int` "P-02: the same happens on a quantity decrease"; `Rec` "a real quantity decrease from $30.00 to $20.00 removes FLAT5"; `Bnd` "FLAT5 survives a decrease that lands on exactly $30.00 and is removed by the next one to $29.99"; `Rec` "one cent less ($29.99) removes FLAT5 after a real quantity decrease"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Covered                                                                                                                                                                                                                                             |
| P-03  | Items added so Subtotal changes: breakdown recalculated automatically.                                                                                                                  | `Int` "P-03: SAVE10 stays, and re-prices, while items remain"; `Rec` "adding items keeps an eligible code (P-03)" (2); `Bnd` "a quantity change across the threshold updates Shipping at once"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Covered                                                                                                                                                                                                                                             |
| P-04  | Cart becomes empty while a code is applied: promo input not available.                                                                                                                  | `Int` "AC-01 ... > P-04: when the cart becomes empty, the input is no longer available"; `PC` "re-validation messages > emptying the cart hides the input and Apply and shows the D-36 message"; `Foot` "emptying the cart returns the Discount to $0.00 and shows the D-36 message"; applied-code behaviour per D-17/D-36: `Int` "D-17, D-36 ...", `Rec` "empty cart (D-17, D-36, DR-03)" (3), `UPC` "an emptied cart removes the code, shows Discount $0.00 and the D-36 message"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Covered. Where the D-36 message appears while the input is hidden is OQ-21 (open) and is a UAT observation                                                                                                                                          |
| P-05  | Discount >= Subtotal (for example 100%): Total equals Shipping, and $0.00 when Shipping is $0.00.                                                                                       | `util/breakdown.test.ts` "a 100% discount leaves Total equal to Shipping"; "a 100% discount on a free-shipping cart gives a Total of $0.00"; "an over-100% rule is capped and the Total is still never negative"; "an oversized fixed rule is capped at the Subtotal"; `util/discount.test.ts` injected 100%, over-100% and oversized-fixed rules; "the real FLAT5 cannot exceed a tiny Subtotal either"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Partly: unit level with injected rules only. No test drives a 100% code through the UI because no such code is configured                                                                                                                           |
| P-06  | A code applied, an invalid code applied: the existing code remains active.                                                                                                              | `UPC` "D-33, OQ-15 > an unknown code after SAVE10 keeps SAVE10 and its discount"; `UPC` "... > FLAT5 below its minimum after SAVE10 keeps SAVE10"; `PC` "a rejected code leaves the previous code applied"; `Int` "P-06: a rejected code leaves the applied one active (D-33) > SAVE10 stays applied after an unknown code"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Covered                                                                                                                                                                                                                                             |
| P-07  | Code applied: the installment hint uses the final Total, not the Subtotal.                                                                                                              | `Chk` "installment hint (P-07, D-39, D-40, D-41)" (6 tests: no code, with SAVE10, after Remove, largest installment count, half-up tie in integer cents, empty cart); `util/installment.test.ts` (6)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Covered (text only in jsdom)                                                                                                                                                                                                                        |

Other behaviour with tests but not an AC: message lifetime (D-20, D-37) in `Rec` "message lifetime" (5) and `UPC` "message lifetime" (2); quantity-0 lines (R-01) in `util/breakdown.test.ts` "empty cart" (4), `util/eligibility.test.ts` and `Int` "a cart whose only line is at quantity 0 (R-01)"; footer auto-height (OQ-24) in `Foot` "auto-height footer ..." (4 tests, which mock `offsetHeight` and `ResizeObserver`, since jsdom has no layout).

Gaps and limits found:

1. 100%/oversized discount: unit level, injected rules only (P-05, AC-08).
2. The Checkout `alert()` is a spy; the real dialog text is not seen automatically.
3. Enter-to-apply is simulated with `fireEvent.submit` (`PC` "submitting the form applies the code"), not a real key press (R-06, deferred). Focus-after-Remove is asserted in jsdom only.
4. No Cart-level StrictMode test (only the hook-level one in `Rec` "behaves the same under StrictMode"); noted in `docs/code-review.md`.
5. Footer layout (OQ-24), responsive styling, contrast and screen-reader announcement (R-02, R-04) have no automated proof. See sections 5 and 6.
6. Most UI-level message assertions use substring matching (R-06, deferred); exact matching is in `util/messages.test.ts` and the hook tests.
7. Re-applying the same already-applied code is undefined (open item, not a defect) and untested by design.

## 5. Manual UAT script (for the human, in a real browser)

Nothing in this section has been run. Every Pass, Fail and Notes cell is blank for the human.

### 5.0 Setup and record

- Run `npm start` from the repo root. Node v26 was used for the automated runs; the project pins Node 14.17.3 (`.nvmrc`, `engines`). If `npm start` fails or behaves oddly on a newer Node, record that and use Node 14.17.3 instead. Dev mode reads products from `src/static/json/products.json`; the production build calls a Firebase URL (`src/services/products.ts`), whose data was not checked.
- Reload the page between scripts. The requirements doc (A-04) says promo state is not persisted; if the cart survives a reload, empty it by hand.
- Adding a product with its "Add to cart" button opens the cart panel. In the panel: the remove-product icon has the title "remove product from cart"; the quantity buttons are `-` and `+` (`-` is disabled at quantity 1); the panel closes with `X`.
- Products that carry the "Free shipping" badge have `isFreeShipping = true`.

| Field                             | Value (human to fill in) |
| --------------------------------- | ------------------------ |
| Tester                            |                          |
| Date                              |                          |
| Browser and version               |                          |
| OS                                |                          |
| Viewport(s) used                  |                          |
| Node version used for `npm start` |                          |
| Assistive tech (if used)          |                          |

Real catalog prices used below (from `src/static/json/products.json`, dev mode). Titles are as shown on the product cards.

| Title                         | Price | isFreeShipping | Installments |
| ----------------------------- | ----: | -------------- | -----------: |
| Blue T-Shirt                  |  9.00 | true           |            3 |
| Cropped Stay Groovy off white | 10.90 | true           |            9 |
| Basic Cactus White T-shirt    | 13.25 | true           |            3 |
| Loose Black T-shirt           | 14.00 | true           |            5 |
| Grey T-shirt                  | 14.90 | true           |            7 |
| Turtles Ninja T-shirt         | 10.90 | false          |            9 |
| White T-shirt Gucci           | 18.70 | false          |            4 |
| Skater Black Sweatshirt       | 25.90 | false          |           12 |

Important limit of the catalog: a search over every combination of catalog products found that exact Subtotals of $20.00, $29.99, $30.00, $35.00 and $99.99 cannot be built from the real catalog (only $50.00 using free-shipping items and $100.00 / $105.00 can). Scripts below therefore use the nearest real Subtotals, and expected amounts are computed from them with the approved rules (D-01 to D-13, D-39 to D-41). The exact story figures ($20.00 and $35.00) are covered only by the automated tests. If your catalog differs (for example a production build), recompute the expected values.

Rules used to compute expected values: SAVE10 = 10% of the Subtotal rounded half up to the cent; FLAT5 = $5.00 off, Subtotal must be >= $30.00; FREESHIP = Shipping $0.00; Shipping is $5.00 unless all items are free-shipping, FREESHIP is active, or Subtotal >= $100.00; Total = Subtotal - Discount + Shipping. Installment hint = Total divided by the largest installment count in the cart, rounded half up to the cent, shown as `OR UP TO N x $ X.XX`.

Cart definitions:

- Cart A (Subtotal $50.00, all free shipping): 4 x Blue T-Shirt + 1 x Loose Black T-shirt.
- Cart B (Subtotal $19.90, all free shipping): 1 x Cropped Stay Groovy off white + 1 x Blue T-Shirt.
- Cart C (Subtotal $43.90, mixed): 1 x Skater Black Sweatshirt + 2 x Blue T-Shirt.
- Cart D (Subtotal $34.90, mixed): 1 x Skater Black Sweatshirt + 1 x Blue T-Shirt.

### UAT-AC-01: input, Apply and breakdown; empty cart

Preconditions: page freshly loaded, cart empty.

| #   | Step                                                     | Expected                                                                                                                                                                                                                | Pass | Fail | Notes |
| --- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ---- | ----- |
| 1.1 | Click the cart icon (badge shows 0).                     | Cart panel opens. No "Promo code" label, input or Apply button. Breakdown rows read Subtotal $0.00, Discount $0.00, Shipping $0.00, Total $0.00. No "OR UP TO" line.                                                    | [ ]  | [ ]  |       |
| 1.2 | Click Checkout.                                          | Browser alert reads exactly: `Add some product in the cart!`. Dismiss it.                                                                                                                                               | [ ]  | [ ]  |       |
| 1.3 | Close the cart (X). Click "Add to cart" on Blue T-Shirt. | Cart opens. A field labelled "Promo code" and an Apply button are visible, above the breakdown. Apply is disabled. Breakdown: Subtotal $9.00, Discount $0.00, Shipping $0.00, Total $9.00. Hint: `OR UP TO 3 x $ 3.00`. | [ ]  | [ ]  |       |
| 1.4 | Type only spaces in the promo field.                     | Apply stays disabled (D-18).                                                                                                                                                                                            | [ ]  | [ ]  |       |
| 1.5 | Delete the Blue T-Shirt with the remove-product icon.    | Promo field and Apply disappear. Breakdown shows $0.00 on all four lines.                                                                                                                                               | [ ]  | [ ]  |       |

### UAT-AC-02: SAVE10 on a $50.00 Subtotal

Preconditions: build Cart A.

| #   | Step                                                                             | Expected                                                                                                                                                                                                                                                           | Pass | Fail | Notes |
| --- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---- | ---- | ----- |
| 2.1 | Read the breakdown before applying anything.                                     | Subtotal $50.00, Discount $0.00, Shipping $0.00, Total $50.00. Hint `OR UP TO 5 x $ 10.00`.                                                                                                                                                                        | [ ]  | [ ]  |       |
| 2.2 | Type `SAVE10`, click Apply.                                                      | Message exactly `Promo code "SAVE10" applied successfully.` The applied code SAVE10 shows with a Remove button. Discount row reads `Discount (SAVE10)` with `−$5.00` (true minus sign). Subtotal $50.00, Shipping $0.00, Total $45.00. Hint `OR UP TO 5 x $ 9.00`. | [ ]  | [ ]  |       |
| 2.3 | Click Remove, then type `save10` (lower case, a space either side), press Enter. | Same result as 2.2 (P-01); the message and the applied code show `SAVE10` in upper case.                                                                                                                                                                           | [ ]  | [ ]  |       |

### UAT-AC-03: unknown code

Preconditions: Cart A, no code applied.

| #   | Step                                 | Expected                                                                                                                                  | Pass | Fail | Notes |
| --- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- | ---- | ---- | ----- |
| 3.1 | Type `ABC123`, click Apply.          | Message exactly `Promo code is not valid` (no full stop). Subtotal $50.00, Discount $0.00, Total $50.00 unchanged. No applied code shown. | [ ]  | [ ]  |       |
| 3.2 | Apply `SAVE10`, then apply `ABC123`. | Message `Promo code is not valid`. SAVE10 is still applied: Discount `−$5.00`, Total $45.00 (P-06, D-33).                                 | [ ]  | [ ]  |       |

### UAT-AC-04: FLAT5 under its $30.00 minimum

The story example ($20.00 Subtotal, message `Add $10.00 more to use this code`) cannot be built from the catalog; this script uses $19.90 and the nearest accepted Subtotal.

Preconditions: build Cart B (Subtotal $19.90).

| #   | Step                                                     | Expected                                                                                                                                  | Pass | Fail | Notes |
| --- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---- | ---- | ----- |
| 4.1 | Type `FLAT5`, click Apply.                               | Message exactly `Add $10.10 more to use this code`. No applied code. Discount $0.00, Shipping $0.00, Total $19.90.                        | [ ]  | [ ]  |       |
| 4.2 | Click `+` on Cropped Stay Groovy off white (quantity 2). | Subtotal $30.80, Total $30.80, no code applied. The previous message is cleared by the cart change (D-37).                                | [ ]  | [ ]  |       |
| 4.3 | Apply `FLAT5` again.                                     | Message `Promo code "FLAT5" applied successfully.` `Discount (FLAT5)` `−$5.00`, Shipping $0.00, Total $25.80. Hint `OR UP TO 9 x $ 2.87`. | [ ]  | [ ]  |       |

### UAT-AC-05: only one code at a time

Preconditions: build Cart C (Subtotal $43.90, Shipping $5.00 before any code, Total $48.90).

| #   | Step                  | Expected                                                                                                                                                                                                                              | Pass | Fail | Notes |
| --- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ---- | ----- |
| 5.1 | Apply `SAVE10`.       | `Discount (SAVE10)` `−$4.39`, Shipping $5.00, Total $44.51. Only SAVE10 is shown as applied.                                                                                                                                          | [ ]  | [ ]  |       |
| 5.2 | Apply `FLAT5`.        | Message `Promo code "FLAT5" applied successfully.` Only FLAT5 is shown as applied. `Discount (FLAT5)` `−$5.00` (not `−$9.39`), Shipping $5.00, Total $43.90.                                                                          | [ ]  | [ ]  |       |
| 5.3 | Apply `FREESHIP`.     | Message `Promo code "FREESHIP" applied successfully.` Only FREESHIP is shown. Shipping $0.00, Total $43.90. Record what the Discount row shows (expected by the code: `Discount (FREESHIP)` and `$0.00`; the wording is OQ-16, open). | [ ]  | [ ]  |       |
| 5.4 | Apply `SAVE10` again. | Back to 5.1 values: `−$4.39`, Shipping $5.00, Total $44.51.                                                                                                                                                                           | [ ]  | [ ]  |       |

### UAT-AC-06: shipping

| #   | Step                                                                                                                     | Expected                                                                                                                                      | Pass | Fail | Notes |
| --- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ---- | ----- |
| 6.1 | Fresh cart: add 1 x Blue T-Shirt (free-shipping badge).                                                                  | Shipping $0.00 (all items free-shipping).                                                                                                     | [ ]  | [ ]  |       |
| 6.2 | Add 1 x Turtles Ninja T-shirt (no badge).                                                                                | Mixed cart: Subtotal $19.90, Shipping $5.00, Total $24.90. Hint `OR UP TO 9 x $ 2.77`.                                                        | [ ]  | [ ]  |       |
| 6.3 | Apply `FREESHIP`.                                                                                                        | Shipping $0.00, Total $19.90 (Discount $0.00). Hint `OR UP TO 9 x $ 2.21`.                                                                    | [ ]  | [ ]  |       |
| 6.4 | Fresh cart: 1 x Skater Black Sweatshirt + 2 x Blue T-Shirt + 3 x White T-shirt Gucci (Subtotal $100.00, mixed, no code). | Shipping $0.00 because the $100.00 threshold is met at exactly $100.00. Total $100.00. Hint `OR UP TO 12 x $ 8.33`.                           | [ ]  | [ ]  |       |
| 6.5 | Apply `SAVE10` to the 6.4 cart.                                                                                          | `Discount (SAVE10)` `−$10.00`, Shipping still $0.00 (threshold uses the Subtotal before discount), Total $90.00. Hint `OR UP TO 12 x $ 7.50`. | [ ]  | [ ]  |       |

### UAT-AC-07: automatic removal when the cart stops qualifying

The story example ($35.00) is not buildable; this uses $34.90 and $36.00.

| #   | Step                                                                                           | Expected                                                                                                                                                                                                              | Pass | Fail | Notes |
| --- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ---- | ----- |
| 7.1 | Build Cart D (Subtotal $34.90). Apply `FLAT5`.                                                 | Accepted. `Discount (FLAT5)` `−$5.00`, Shipping $5.00, Total $34.90. Hint `OR UP TO 12 x $ 2.91`.                                                                                                                     | [ ]  | [ ]  |       |
| 7.2 | Remove Blue T-Shirt with its remove-product icon (Subtotal falls to $25.90).                   | Message exactly `Promo code "FLAT5" was removed because the cart no longer meets the eligibility requirements.` No applied code. Discount $0.00, Shipping $5.00, Total $30.90. Hint `OR UP TO 12 x $ 2.58`.           | [ ]  | [ ]  |       |
| 7.3 | Fresh cart: 4 x Blue T-Shirt ($36.00). Apply `FLAT5`.                                          | `−$5.00`, Shipping $0.00, Total $31.00. Hint `OR UP TO 3 x $ 10.33`.                                                                                                                                                  | [ ]  | [ ]  |       |
| 7.4 | Click `-` once on Blue T-Shirt (quantity 3, Subtotal $27.00).                                  | Same removal message as 7.2. Discount $0.00, Total $27.00. Hint `OR UP TO 3 x $ 9.00` (quantity route, P-02).                                                                                                         | [ ]  | [ ]  |       |
| 7.5 | Fresh cart: 1 x Blue T-Shirt. Apply `SAVE10` (Discount `−$0.90`, Total $8.10). Click `+` once. | Code stays applied; Subtotal $18.00, `−$1.80`, Total $16.20, hint `OR UP TO 3 x $ 5.40`. The earlier success message is cleared by the cart change (P-03, D-37).                                                      | [ ]  | [ ]  |       |
| 7.6 | From 7.5, remove the last item with the remove-product icon.                                   | Message exactly `Promo code removed because the cart is empty.` Promo field and Apply hidden. All four breakdown lines $0.00. Record where the message appears (OQ-21 is open; this is an observation, not a defect). | [ ]  | [ ]  |       |

### UAT-AC-08: Remove, Checkout, rounding

| #   | Step                                                                                 | Expected                                                                                                                                           | Pass | Fail | Notes |
| --- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ---- | ----- |
| 8.1 | Build Cart A, apply `SAVE10`, click Checkout.                                        | Browser alert exactly `Checkout - Total: $45.00` (no Discount or Shipping lines). Dismiss.                                                         | [ ]  | [ ]  |       |
| 8.2 | Click Remove on the applied code.                                                    | Breakdown reverts: Discount $0.00, Total $50.00, hint `OR UP TO 5 x $ 10.00`. Message area is empty. Keyboard focus moves to the promo field.      | [ ]  | [ ]  |       |
| 8.3 | Click Checkout.                                                                      | Alert exactly `Checkout - Total: $50.00`.                                                                                                          | [ ]  | [ ]  |       |
| 8.4 | Build Cart C. Apply `SAVE10`, click Checkout. Then apply `FREESHIP`, click Checkout. | First alert `Checkout - Total: $44.51`; second alert `Checkout - Total: $43.90` (Total includes shipping when it applies).                         | [ ]  | [ ]  |       |
| 8.5 | Fresh cart: 1 x Basic Cactus White T-shirt ($13.25). Apply `SAVE10`.                 | Rounding: 10% of $13.25 is $1.325, shown as `−$1.33` (half up). Total $11.92. Hint `OR UP TO 3 x $ 3.97`.                                          | [ ]  | [ ]  |       |
| 8.6 | "Never negative" and the 100% or oversized discount limit.                           | Not testable in the browser: no configured code is 100% or more. Covered only by automated tests with injected rules. Mark "Not applicable in UI". | n/a  | n/a  |       |

### UAT-LAYOUT: footer layout (OQ-24)

Use browser dev tools device mode or a resized window. Use a cart with 3 or more products and keep a message visible (for example a `Promo code is not valid` message), because the footer height grows with the promo form, message and breakdown.

| #   | Viewport / action                                                                                                         | Expected                                                                                                                                 | Pass | Fail | Notes |
| --- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---- | ---- | ----- |
| L.1 | Mobile width (for example 375 px). Scroll the product list to the bottom.                                                 | The last product is fully visible above the footer, not hidden behind it. Footer shows promo field, Apply, breakdown, hint and Checkout. | [ ]  | [ ]  |       |
| L.2 | 450 px width, same cart.                                                                                                  | Same as L.1.                                                                                                                             | [ ]  | [ ]  |       |
| L.3 | Make the message wrap onto more lines (apply FLAT5 under minimum with a narrow width), then re-check the end of the list. | Space under the list follows the footer height; last product still not hidden.                                                           | [ ]  | [ ]  |       |
| L.4 | Short window height (for example 500 px tall).                                                                            | Footer scrolls inside itself (it is capped at 80% of the panel); Checkout is reachable by scrolling the footer.                          | [ ]  | [ ]  |       |
| L.5 | Look at the top edge of the footer.                                                                                       | The soft shadow above the footer is visible and not clipped (the footer scrolls, which could clip it).                                   | [ ]  | [ ]  |       |
| L.6 | Desktop width.                                                                                                            | Layout matches the previous cart look apart from the added promo and breakdown. Record any visual regression.                            | [ ]  | [ ]  |       |

### UAT-KEYBOARD: keyboard only (no mouse)

| #   | Step                                                                                                                | Expected                                                                                          | Pass | Fail | Notes |
| --- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ---- | ---- | ----- |
| K.1 | Open the cart with a product in it. Note which control has focus.                                                   | Checkout has focus on open (existing autoFocus); the promo field did not take it.                 | [ ]  | [ ]  |       |
| K.2 | Press Tab and Shift+Tab to move between the promo field, Apply, Remove (when shown) and Checkout. Record the order. | Every control is reachable. Focus is visibly outlined. Apply is skipped while the field is empty. | [ ]  | [ ]  |       |
| K.3 | Type `SAVE10` in the field and press Enter.                                                                         | Code is applied (same as clicking Apply).                                                         | [ ]  | [ ]  |       |
| K.4 | Tab to Remove and press Enter or Space.                                                                             | Code removed, message cleared, and focus returns to the promo field.                              | [ ]  | [ ]  |       |
| K.5 | Tab to Checkout and press Enter.                                                                                    | The Checkout alert appears with the expected `Checkout - Total: ...` text.                        | [ ]  | [ ]  |       |

### UAT-SR: screen reader (name the tool in the record table)

| #   | Step                                                        | Expected                                                                                                                                                         | Pass | Fail | Notes |
| --- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ---- | ----- |
| S.1 | Apply an unknown code.                                      | The message `Promo code is not valid` is announced without moving focus (the message region has `role="alert"`).                                                 | [ ]  | [ ]  |       |
| S.2 | Apply a valid code, then cause an auto-removal (UAT-AC-07). | The success message and the removal message are each announced.                                                                                                  | [ ]  | [ ]  |       |
| S.3 | Apply the same unknown code twice in a row.                 | Record whether the second one is announced. Known and deferred (code-review R-04): an identical message does not change the page and may not be announced again. | [ ]  | [ ]  |       |
| S.4 | Move through the breakdown rows and the applied code.       | Each row reads its label and amount together (Subtotal, Discount, Shipping, Total). The Remove button is named `Remove promo code SAVE10`.                       | [ ]  | [ ]  |       |

### UAT-CONTRAST: text contrast (R-02)

| #   | Check                                                                                              | Expected                                                                                                                                                                             | Pass | Fail | Notes (measured ratio) |
| --- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---- | ---- | ---------------------- |
| C.1 | "Promo code" label on the footer background, using the dev tools contrast checker or another tool. | At least 4.5:1. The code review calculated 8.30:1 for `#b4b3b8` on `#1b1a20` (a calculation, not a browser measurement).                                                             | [ ]  | [ ]  |                        |
| C.2 | Promo field border `#8b8a90`.                                                                      | At least 3:1 against the footer. The code review calculated 5.05:1.                                                                                                                  | [ ]  | [ ]  |                        |
| C.3 | Breakdown labels and values.                                                                       | At least 4.5:1 for text.                                                                                                                                                             | [ ]  | [ ]  |                        |
| C.4 | The existing installment hint (`OR UP TO ...`), for information.                                   | It keeps its original colour `#5b5a5e`, which the code review calculated at 2.53:1. It was not changed by R-02; record the measured value and tell the reviewer if it should change. | n/a  | n/a  |                        |

## 6. Not verified and limitations

- Manual browser UAT: not run. No browser was available to the agent; every Pass/Fail cell above is blank.
- Node 14.17.3 (the pinned version) was not used. All automated runs were on Node v26.12.0 with dependencies resolved fresh (not from the lockfile). Behaviour on Node 14.17.3 is unknown.
- Screen readers, keyboard behaviour in a real browser, real `alert()` dialogs, real Enter-key form submission and real focus movement: not tested; jsdom simulations only.
- Footer layout at mobile width and 450 px, the footer scroll on short windows, the clipped-shadow question and OQ-24: not verifiable in jsdom (the footer tests mock `offsetHeight` and `ResizeObserver`).
- Colour contrast (R-02): only the code review's calculations exist; no browser measurement.
- The exact story figures $20.00, $30.00, $29.99, $35.00 and $99.99 cannot be built from the real catalog; they are covered by automated tests with fixtures, and the UAT uses the nearest real Subtotals. The production catalog (Firebase URL in `src/services/products.ts`) was not checked.
- A 100% or oversized discount: covered only with injected rules; no configured code can reach it (AC-08, P-05).
- Typecheck (10 errors) and lint (7 errors, 2 warnings) do not pass; both are the pre-existing baseline in files the feature did not change. The 9 snapshot tests fail for the pre-existing class-hash drift. These were not fixed and the snapshots were not updated.
- Coverage thresholds are met by the numbers in 3.3, but the run included the 9 failing snapshot tests.
- Open items that are not defects: OQ-16 (Discount line for FREESHIP), OQ-21 (where the empty-cart message shows), OQ-24 (footer layout), re-applying the same already-applied code, and deferred review findings R-04, R-05, R-06 (`docs/code-review.md`).
- The `docs/requirements.md` header is still `Status: Pending human review`; the line-by-line human comparison of requirements to the story (requirements section 1) was not done by me beyond the scripted AC and REQ text comparison in section 2.
- Hint amounts, shipping and discounts in the UAT script were computed by me from the approved rules and checked with a throwaway script; they were not observed in the running app.

## 7. Decision requested

Human reviewer: please perform the UAT in section 5 (fill in the environment table and every Pass/Fail/Notes cell), decide whether the noted gaps and limitations are acceptable, and record the Phase 7 decision and your sign-off in `docs/approvals.md` yourself. This document stays `Status: Pending human review` until you change that line. Nothing was committed or pushed, and no approval has been recorded on your behalf.

## 8. Manual UAT result and post-run update (added after the subagent's report)

### 8.1 Manual UAT, reported by the human

Akshaya EV reported in session on 2026-12-05 that manual browser verification on `http://localhost:3001` was completed and that AC-01 to AC-08 were validated:

| AC    | Reported by the human                                                                                                              |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------- |
| AC-01 | Input, Apply and breakdown shown with items in the cart; promo input not available with an empty cart                              |
| AC-02 | SAVE10 gives 10% off; discount amount, new total and success message as expected                                                   |
| AC-03 | Invalid code (`ABC123`) shows "Promo code is not valid"; Subtotal, Discount and Total unchanged                                    |
| AC-04 | FLAT5 rejected under $30.00 with "Add $10.00 more to use this code"; no discount                                                   |
| AC-05 | A different valid code replaces the current one; discounts are not combined                                                        |
| AC-06 | All free-shipping items give $0.00; a mixed cart shows flat shipping; FREESHIP gives $0.00 shipping                                |
| AC-07 | FLAT5 removed automatically when the Subtotal drops below the minimum; discount reset and user notified                            |
| AC-08 | Remove restores undiscounted prices; Checkout shows the final Total; 2-decimal rounding; never negative; oversized discount capped |

Provenance and limits of this section:

- These are the human's own statements. The agent did not observe the browser and did not see the app render.
- The per-step Pass/Fail/Notes cells in section 5 are still blank. The human gave a per-AC summary only. No browser name or version, viewport or exact amounts were reported.
- Not reported either way: UAT-LAYOUT (OQ-24, mobile and 450 px, shadow clipping), UAT-KEYBOARD, UAT-SR (screen reader), UAT-CONTRAST (R-02), OQ-21 and the 3 open items in section 6. They stay unverified.
- The human also stated that `npm start` compiled with no startup warnings (see 8.2).
- No Node 14.17.3 run (pinned in `.nvmrc`) was done; the dev server ran on Node v26.12.0.

### 8.2 Change after the subagent's run: React 18 type packages

After this document was written, the type baseline was removed (uncommitted at the time of writing):

- `@types/react` and `@types/react-dom` were raised from ^17 to ^18 (`package.json`, `package-lock.json`).
- `CartProvider` and `ProductsProvider` are typed `FC<PropsWithChildren>`; two promo test wrappers use the same type; six `useCartTotalModule.default = ...` assignments in `useCartProducts.test.tsx` cast the module.
- Results, run by the main session on 2026-12-05: `tsc --noEmit` reports 0 errors; `npm start` on a temporary port with `TSC_COMPILE_ON_ERROR=false` compiled with "No issues found"; the human's own `npm start` on 3001 showed the same; `npx react-scripts test --watchAll=false` gave 39 suites passed and 304 tests passed, 12 snapshots passed; lint is unchanged at 7 errors and 2 warnings in untouched files.
- Why the 9 baseline snapshot tests now pass is not explained. No snapshot file was changed.
- Coverage was not re-run after this change.

This supersedes the statements in sections 3.4, 3.6 and 6 that typecheck has 10 errors and that 9 snapshot tests fail. The earlier output in those sections is kept as the record of the run it came from.
