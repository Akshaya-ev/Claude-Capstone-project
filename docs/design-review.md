Status: Pending human review

# Design review: Promo Codes and Pricing Breakdown (Phase 3)

Reviewed: `docs/architecture.md` against `docs/requirements.md` (D-01..D-15 are the only business rules) and the real code. Phase 1 and Phase 2 approvals are recorded in `docs/approvals.md:8-9`. Approved architecture choices taken as given: D-A (`src/utils/pricing/`), D-B (integer cents), D-C (provider `useEffect`). D-D, D-E and D-F are still open and are analysed in Section 3, not decided.

Read-only review. Nothing was run (no tests, typecheck, lint, browser). This document does not approve or change the architecture. The human decides which recommendations to apply. Recommendations below never change a business rule; where a rule might be needed, it is raised as a question.

## 1. Findings summary

Counts: High 2, Medium 6, Low 4 (12 total).

| ID    | Sev    | Area                                        | Evidence                                                                                                                     | Impact                                                                                                                                                                                                      | Recommendation                                                                                                                                             | Human decision (accept/reject/reason)                                                               |
| ----- | ------ | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| DR-01 | High   | Subtotal source of truth, cents vs float    | `useCartTotal.ts:16-19` (float sum), `Cart.tsx:55-58`, `architecture.md:3.1, 3.3, 5`                                         | Eligibility boundaries (D-08 $100.00, D-12 $30.00) can flip if any check reads the float `total.totalPrice`. Two Subtotals can disagree                                                                     | State that every eligibility check, the breakdown and the effect use one cents Subtotal derived from `products`. `total.totalPrice` is display-legacy only | Accepted (human, 2026-12-04). Applied to architecture 3.6.                                          |
| DR-02 | High   | Test-mock fragility (`useCart`)             | `useCart.test.tsx:21-24, 37-53`; `useCart.ts:5-31`; `architecture.md:2 (useCart row), 3.2, 7 R-08`                           | Design says `useCart` change is additive. Under the existing mock `products` is `undefined`, so a breakdown derived in `usePromoCode` called from `useCart` throws and breaks both existing `useCart` tests | Pick one explicitly: update that test's mock (it already has a typo `isOPen`), or do not call `usePromoCode` from `useCart`, or make derivation lazy       | Accepted (human, 2026-12-04). Applied in 3.6 as a constraint; which of the three fixes is OPEN.     |
| DR-03 | Medium | Empty cart, applied code, vacuous shipping  | `Cart.tsx:12, 52-71`; `architecture.md:3.1 (calculateShipping), 3.4, R-06`; `useCartProducts.ts:60-67`; `CartProduct.tsx:51` | Code can persist invisibly and silently revive when an item is added; D-15 message may be unmounted with the promo UI; "empty" has two definitions                                                          | Define empty once; define `calculateShipping([])`; make OQ-14 a named human decision with options (Section 2, DR-03)                                       | Accepted (human, 2026-12-04). Definitions applied in 3.6; OQ-14 option (a/b/c) is OPEN.             |
| DR-04 | Medium | Re-validation timing and two-layer design   | `architecture.md:3.3`; `CartContextProvider.tsx:32-35`; `useCartProducts.ts:38-39`                                           | Design is sound but under-specified: which Subtotal the effect reads, who consumes the effective code, revival prevention, message when derived layer already hid the code                                  | Add the five specifics in DR-04 to the architecture. No structural change                                                                                  | Accepted (human, 2026-12-04). Applied to architecture 3.6.                                          |
| DR-05 | Medium | State synchronisation and context interface | `CartContextProvider.tsx:4-11, 37-44`; `useCartTotal.ts:30-38`; `Cart.tsx:9, 35, 45`                                         | `ICartContext` extension not specified; Subtotal can be rendered from two sources; "has items" read from stored `total.productQuantity` while breakdown reads `products`                                    | Specify the context additions and one `hasItems` predicate; Subtotal row reads breakdown only                                                              | Accepted (human, 2026-12-04). Applied to architecture 3.6.                                          |
| DR-06 | Medium | Snapshot regressions                        | `Cart.test.tsx:15-18`; `Cart.test.tsx.snap:9-21`; `phase-0-baseline.md:34`; `CartContextProvider.test.tsx.snap:7-9`          | R-05 is directionally right but imprecise. Cart snapshot already fails at baseline, so "still failing" is not a regression signal                                                                           | Record the pre-change failure diff; append (do not insert) styled components; never place markup outside `isOpen`                                          | Accepted (human, 2026-12-04). Applied to architecture 3.6 and R-05.                                 |
| DR-07 | Medium | Accessibility                               | `Cart.tsx:72`; `style.ts:150-171`; `CartProduct.tsx:33`; `architecture.md:R-07`                                              | Live region, label, Enter-to-apply and focus handling are only a "suggestion" in R-07. A message region that unmounts cannot announce                                                                       | Promote the five a11y points in DR-07 to design requirements                                                                                               | Accepted (human, 2026-12-04). Applied to architecture 3.6 as design requirements.                   |
| DR-08 | Medium | Behaviour not covered by D-01..D-15         | `architecture.md:3.1 (shortfall), 3.3 (message cleared), 3.4, 3.5`; `requirements.md` D-11, D-14, OQ-13..OQ-16, P-07         | Several behaviours are implied by the design without a decision behind them                                                                                                                                 | Treat each as a question for the human (list in DR-08)                                                                                                     | Accepted (human, 2026-12-04) as a list of questions. None answered; all 8 items OPEN.               |
| DR-09 | Low    | Rounding order at each step                 | `architecture.md:3.1, 5`; `requirements.md` D-10, D-13                                                                       | Core arithmetic is correct. Gaps are unit conventions and the hint                                                                                                                                          | No change to rule; clarify cents everywhere and per-unit conversion                                                                                        | Accepted (human, 2026-12-04). Unit conventions applied in 3.6; hint rounding stays OQ-19.           |
| DR-10 | Low    | 100% / oversized discount floor             | `architecture.md:3.1 (calculateDiscount, calculateBreakdown), R-03`                                                          | No reachable defect with configured codes. Floor is defensive and cannot be tested through `PROMO_CODES`                                                                                                    | Allow the rule object to be passed in so tests can use a 100% rule                                                                                         | Accepted (human, 2026-12-04). Applied to architecture 3.6.                                          |
| DR-11 | Low    | Checkout alert and installment hint         | `Cart.tsx:11-22, 59-70`; `useCartTotal.ts:21-28`; `architecture.md:3.5`                                                      | Direction is right (REQ-08). Alert label text and hint rounding are open; hint changes for no-code carts too                                                                                                | Keep as planned; add the label and no-code-cart hint change to the questions                                                                               | Accepted (human, 2026-12-04). Keep as planned; label and no-code hint stay OPEN (DR-08 items 7, 8). |
| DR-12 | Low    | Unnecessary complexity                      | `architecture.md:3.1 (roundHalfUp, reconcileCode), 8 (OQ-11)`                                                                | Small speculative items; overall design is proportionate                                                                                                                                                    | Optional trims in DR-12                                                                                                                                    | Accepted (human, 2026-12-04). Optional trims recorded in architecture 3.6.                          |

## 2. Finding detail

### DR-01 (High) Subtotal source of truth, cents vs float (checks 1, 2, 4)

Evidence:

- The existing Subtotal is a plain float sum: `sum += product.price * product.quantity` (`useCartTotal.ts:16-19`), shown through `toFixed(2)` (`formatPrice.ts:1-8`, `Cart.tsx:55-58`). `toFixed` hides float noise in display, but a comparison does not.
- Architecture 3.1 computes `validateCode(raw, subtotal)`, `reconcileCode(code, subtotal, itemCount)` and `calculateBreakdown(items, code)` with an unstated unit for `subtotal` ("dollars" vs "cents"). Section 5 admits the cents Subtotal "may differ in the last float digit from `total.totalPrice`" and calls this "invisible after `toFixed(2)`". That is true for display and false for `>=` comparisons.
- Data has prices like 10.9, 13.25, 29.45, 22.5 (`src/static/json/products.json:12, 25, 51, 168`), so non-integer-dollar sums are the norm. I did not compute a specific failing float sum; the risk is general, not demonstrated for a named cart.
- Architecture 3.3 step 2 says the effect "computes the Subtotal" without saying from where. If it used `total.totalPrice`, AC-07 / D-12 (exactly $30.00 keeps FLAT5) and D-08 ($100.00 qualifies) could fail on a float result a hair under the threshold.
- Phase 3 test list (`architecture.md:6`) has the boundary tests but no cart built from realistic float prices.

Impact: wrong keep/remove or wrong shipping at exactly $30.00 / $100.00, the boundaries the human explicitly fixed.

Recommendation: state in the architecture that (a) `computeSubtotalCents(products)` is exported from the pricing module, converting each unit price once (`Math.round(price * 100)`) and then multiplying by integer quantity; (b) `validateCode`, `reconcileCode`, `calculateShipping` and `calculateBreakdown` all take cents; (c) `total.totalPrice` is not read for any eligibility or displayed Subtotal; (d) add a boundary test with a multi-line cart whose float sum is not exact (for example mixes of 10.9, 13.25, 25.9, as in `utils/test/mocks/cart-products.ts:12, 26, 40`) that must land on exactly 3000 or 10000 cents.

### DR-02 (High) `useCart` partial-context mock will break (check 7)

Evidence:

- `useCart.test.tsx:21-24` replaces `React.useContext` with `{ isOPen, setIsOpen }` only. `useCart` currently survives because `useCartProducts` and `useCartTotal` only destructure and never iterate (`useCartProducts.ts:6`, `useCartTotal.ts:5`).
- Architecture 2 and 3.2 make `useCart` spread `usePromoCode`, and `usePromoCode` derives `breakdown` on every render from `products` (3.2). Under that mock `products` is `undefined`, so `calculateBreakdown(undefined, ...)` throws and `useCart.test.tsx:37-53` (open/close cart) fail.
- Architecture Section 1 and R-08 describe the danger for new setters and new fields in `useCartTotal`, `useCartProducts`, `useCart`, and asserts `useCartTotal` stays "preferred unchanged". It does not recognise that the `useCart` change itself triggers it through derivation, and it does not list `useCart.test.tsx` among tests that may need an update.
- `useCartTotal.test.tsx:24-27` and `useCartProducts.test.tsx:27-30` mocks are only affected if those hooks change; the design keeps them unchanged, so those are fine (verified by reading, not run).
- Baseline already has a typecheck failure in `useCartProducts.test.tsx` (`phase-0-baseline.md:17-19`, TS2540), so that file is already fragile.

Recommendation (human picks): (1) update the `useCart` test mock to include `products: []` and the new fields (small, honest test change; the `isOPen` typo can be fixed in the same edit); (2) have `Cart.tsx` and `PromoCode` call `usePromoCode` directly and keep `useCart` untouched (but the barrel `index.ts` exports only `CartProvider` and `useCart`, so the barrel would need a new export); (3) default `products = []` inside `usePromoCode`, which is test-accommodating production code and the least preferred. Update the architecture and R-08 to name the chosen option.

### DR-03 (Medium) Empty cart and applied code (check 5)

Evidence:

- Today the empty cart shows `SUBTOTAL $ 0.00`, no hint (`Cart.tsx:52-71`, hint guarded by `total.installments`, which is 0 for an empty cart per `useCartTotal.ts:21-28`) and Checkout alerts "Add some product in the cart!" (`Cart.tsx:12, 19-21`). Existing tests do not pin any of this (grep of `src/` for `Checkout|alert|Subtotal` finds only `Cart.tsx` and `style.ts`).
- `calculateShipping` is specified as "0 if all items free" (3.1). For `[]` this is vacuously true, so an empty cart gets Shipping $0.00 and Total $0.00. That is the safe result, but only by accident of `Array.prototype.every`. A reimplementation with a loop and a flag, or a `some(!isFreeShipping)` inverse, yields the same, whereas "any item has isFreeShipping" yields a different answer. The design should say it, and have a test.
- "Empty" is defined two ways: `total.productQuantity` truthy (3.4, `Cart.tsx:12`) vs `itemCount` argument of `reconcileCode` (3.1). They differ when a product has quantity 0: `decreaseProductQuantity` has no floor (`useCartProducts.ts:60-67`, pinned by `useCartProducts.test.tsx:149-151` expecting quantity 0), though the UI disables the button at 1 (`CartProduct.tsx:51`). Only reachable by non-UI callers today.
- If the effect leaves the code in state when the cart empties (OQ-14 unresolved) and the promo UI is unmounted (3.4), then: the code is invisible; adding an item later silently re-applies it (SAVE10 would reappear with no message), or for FLAT5 with a small item the effect would remove it and show a "was removed" message right after the shopper added an item. Neither is covered by D-14/D-15 or any AC.
- If the effect removes the code and sets D-15 at empty, the message region is inside the unmounted promo component, so the message is never seen, and may appear later when the cart is non-empty again.

Recommendation: define `hasItems` once (derived from `products`, quantity > 0) and use it for the promo UI, `reconcileCode`, and the breakdown; state `calculateShipping([]) = 0` explicitly with a test; and put OQ-14 to the human as a named decision. Options: (a) clear the code silently when the cart empties and clear any message; (b) clear and keep D-15 message pending until the promo UI reappears; (c) keep the code across empty (shopper adds items back and the code is re-validated by the normal effect, with a message if it fails). The business answer is the human's; the design must not default to (c) by omission.

### DR-04 (Medium) Re-validation, effect window and AC-07 boundary (check 2)

No structural defect found. The two-layer design (3.3) is justified, and the document should say why: layer 1 alone (derive effective code) would let a removed code "revive" when the cart grows back above $30.00; layer 2 alone leaves one render in which a stale discount is displayed. Specifics the architecture should add:

1. The effect and the derived layer must call the same `reconcileCode` with the same cents Subtotal (ties to DR-01), otherwise they can disagree at the boundary.
2. Window: `useCartProducts` calls `setProducts` and `updateCartTotal` in one event handler (`useCartProducts.ts:38-39`, `:47-48`, `:56-57`, `:65-66`), which React 18 batches, so `products` and `total` update in the same render. The passive effect then runs after paint, so there can be one painted frame with the discount already hidden (layer 1) but no D-15 message yet. This is acceptable; a test that asserts the message with RTL after the interaction passes because RTL wraps in `act`. Say so, so no one adds a layout effect.
3. Boundary: keep when cents >= 3000, remove when < 3000 (D-12). Required tests: 3000 keeps, 2999 removes, via a real quantity decrease, not only a unit test.
4. Effect dependencies `[products, appliedPromoCode]`: when it removes the code it sets two states (code and message) in one effect, which batch; the second run sees no code and is a no-op (no loop).
5. `index.tsx:19` runs under `StrictMode`; the effect is idempotent, so dev double-invocation is harmless. The effect should not append or toggle anything non-idempotent (for example a counter).

### DR-05 (Medium) State synchronisation (check 4)

Evidence and gaps:

- `ICartContext` has a fixed shape (`CartContextProvider.tsx:4-11, 37-44`). The architecture adds `appliedPromoCode` and `promoMessage` state in the provider (3.2) but never lists the new fields and setters on `ICartContext`. That is where DR-02 bites; it should be written down.
- Subtotal could be displayed twice or from two sources: 3.5 says the SUBTOTAL block is "replaced or supplemented" by `PricingBreakdown`. If supplemented, the old block reads `total.totalPrice` (float) and the new one reads `breakdown.subtotal` (cents); the two could differ in the last digit and the old one carries the hint. Recommend: replace, and have one component read breakdown only.
- `total` is stored state set imperatively (`useCartTotal.ts:30-38`); `breakdown` is derived. Same-handler batching keeps them consistent for the four actions. Any future caller that calls `setProducts` without `updateCartTotal` would desync `total` but not `breakdown`. Not a defect today.
- `promoMessage` and `appliedPromoCode` are independent states; a message can describe a code that is no longer applied (for example D-14 success after a manual Remove). The clearing rule is D-D (Section 3).

### DR-06 (Medium) Snapshot regressions (check 6)

Verified:

- `Cart.test.tsx:15-18` renders `<Cart />` in a real `CartProvider` with no products and closed; the stored snapshot contains only the closed button and quantity `0` (`Cart.test.tsx.snap:8-27`). The open footer is not in any snapshot I read. No test exercises the open footer, the alert, or the hint (grep, see DR-03). So new footer markup changes no existing snapshot, and the footer behaviour has zero existing coverage; all footer tests will be new.
- Component ids in the snapshot are `Cart__Container-sc-1h98xa9-1`, `-0`, `-2`, `-3` (`.snap:9-18`): the trailing number is the declaration order in `Cart/style.ts` (CartButton, Container, CartIcon, CartQuantity at `style.ts:3, 30, 62, 77`). Appending new styled components after `CartFooter` (`style.ts:173`) should not renumber these; inserting before them would. This is my understanding of the babel macro behaviour and is not verified by a run. Architecture R-05 says adding components "may change the generated component IDs"; the sharper rule is: append only, or use new files.
- Changing `CartFooter` CSS (height, `style.ts:173-181`) changes only the footer's dynamic class; `CartFooter` is not rendered in the closed snapshot.
- `CartContextProvider.test.tsx.snap:7-9` renders `<div />`; the provider must not render any DOM (no live region in the provider) or it changes.
- Baseline: 9 snapshot tests fail before any change (`phase-0-baseline.md:34`): Filter, CartProduct, CartProducts, Cart, Product, Products, GithubCorner, Loader, App; "Snapshots: 9 failed, 3 passed" (`:33`). The sampled diff was class-hash drift only (`:35`), from styled-components 5.3.11 resolved fresh instead of the locked one (`:10`). So `Cart`, `CartProduct`, `CartProducts` and `App` are pre-existing failures; `CartContextProvider` is not in the failing list (likely among the 3 passing; not confirmed which 3).
- Consequence: after implementation the Cart snapshot will still fail, and "still failing" proves nothing. The 3 passing snapshots are the only clean regression signal.

Recommendation: before Phase 5 capture the full failure output of the 9 snapshots (not just names); after implementation compare diffs, so a structural change (extra element) is distinguishable from hash drift; do not update snapshots to make the run pass (`CLAUDE.md`, `tests.md`); write new footer tests with RTL queries rather than snapshots; do not add always-rendered markup outside `isOpen`. I did not open `App.test.tsx.snap`, `CartProduct` or `CartProducts` snapshots, so I cannot say whether App contains Cart markup beyond the closed button.

### DR-07 (Medium) Accessibility of new input and messages (check 10)

`CLAUDE.md` / `source.md`: preserve accessible labels and keyboard behavior. Architecture R-07 offers "for example `role="status"`" as a suggestion. Existing patterns: `title` on buttons (`CartProduct.tsx:33`), `autoFocus` on Checkout (`Cart.tsx:72`), `:focus-visible` outline (`style.ts:164-166`). Gaps:

1. Label: the input needs an associated `<label>` (or `aria-label`), not just a placeholder.
2. Keyboard: Enter in the input should apply. Use a `<form onSubmit>` (with `preventDefault`) rather than a bare button click handler.
3. Live region: it must exist in the DOM before the text changes. A region that mounts together with its message is often not announced. R-07 and 3.4 say the promo component renders nothing when empty, so a D-15 message tied to emptying (DR-03) cannot be announced.
4. Focus: clicking Remove unmounts the Remove button, dropping focus to the body; move focus to the input (or the Apply button). `autoFocus` on Checkout (`Cart.tsx:72`) is kept per 3.5; the new input must not fight it.
5. Errors should not rely on colour alone; footer text colour is `#5b5a5e` on the theme primary (`style.ts:125-130`); contrast of any new text is not verified.

Recommendation: move these from R-07 "suggestion" into Section 3 as design requirements, and add RTL tests (`getByLabelText`, `userEvent.type` + Enter, `getByRole('status')`).

### DR-08 (Medium) Behaviour not found in D-01..D-15 (check 11)

None of these is a decision I can make; each needs a human answer or an explicit "follow the existing pattern" ruling:

1. Shortfall wording for non-whole amounts. AC-04 gives "Add $10.00 more to use this code" for $20.00. Architecture 3.1 generalises to `minimum - subtotal` via `formatPrice`. D-11 says wording for $29.99 (a $0.01 shortfall) "is not confirmed".
2. Currency format. Existing UI renders `` `${currencyFormat} ${formatPrice(...)}` `` with a space ("$ 10.90", `Cart.tsx:55-58`, `CartProduct.tsx:47`). AC-02/AC-04 show "-$5.00" and "$10.00" without a space. Architecture 3.1 says the message is `Add $10.00 more...`. The breakdown rows' format and Discount sign are unspecified.
3. Message lifetime. 3.3 line 87 already states the message is cleared when the shopper applies or removes a code. That partially decides D-D (open). The doc should hold that as a candidate only.
4. Apply with empty or whitespace-only input. `normalizeCode` would give "", which is "not found", so "Promo code is not valid" appears. Not stated in D-01..D-15 or ACs. Alternatives: disabled Apply, or no message.
5. Re-applying the already applied code (shows D-14 again; code unchanged). Applying FREESHIP when Shipping is already $0.00 (accepted; nothing changes). Neither is specified.
6. Rejected code leaves the previous code active: OQ-15 (open, P-06 proposed). Phase 1 approval did not individually accept P-01..P-07 (`approvals.md:8`).
7. Installment hint uses final Total for all carts (REQ-08), including no-code carts where Total now includes the $5.00 shipping (D-05, D-09). P-07 is written "given a code is applied". Confirm the no-code case is intended. This changes existing hint output (NFR-06 note).
8. Checkout alert label "Subtotal:" (`Cart.tsx:14`) must change to a final-Total label; text is not specified (OQ-13 open).

### DR-09 (Low) Rounding order at each step (check 1)

Verified, no defect in the core:

- Percentage: `Math.floor((cents * 10 + 50) / 100)` (architecture 5 option A) equals half-up of 10% of cents: 1234 gives 123 and 1235 gives 124, matching D-13's worked example ($1.23, $1.24). Odd-cent cases: 1 cent gives 0, 5 gives 1 (0.5 rounds up), 15 gives 2. All other quantities (Subtotal, FLAT5 500, Shipping 500 or 0, Total) are exact integers in cents, so no further rounding is needed for Discount, Shipping or Total; "each step" is satisfied trivially. The base is the Subtotal, not per line (D-10), consistent with 3.1.
- Float option B would risk `1.005*100`-type errors; option A is the right choice (D-B approved).

Gaps to write down (not defects):

- The helper must be parameterised (`pct`), not hard-coded to 10 (config says `{percentage, 10}`).
- Convert unit price once, then multiply by integer quantity; say "per unit". Prices in the data have at most two decimals, so `Math.round(price * 100)` is exact for them; a three-decimal price would be rounded at unit level, which is a rounding step D-13 did not address (no such price exists in the data I read).
- Convert to dollars only at the UI edge (`cents / 100` then `formatPrice`). `toFixed(2)` of a double nearest to x.xx always prints x.xx, so display is safe.
- The hint is `Total / installments` (`Cart.tsx:65`), a float divide then `toFixed(2)`, which is exact-binary rounding and round-half-up only when the quotient is exactly representable (for example 3.125 gives 3.13; a non-representable tie such as 1.005 gives 1.00). OQ-19 asks whether the hint is a "monetary step"; if yes, round the cents quotient half-up in integers before formatting. This is the human's call (also in DR-11).

### DR-10 (Low) 100% or oversized discount floor (check 3)

- With the configured codes the Total cannot fall below Shipping: SAVE10 is at most 10% of Subtotal; FLAT5 needs Subtotal >= $30.00 (D-12) so $5.00 is never oversized; FREESHIP discount is 0. Architecture R-03 reaches the same conclusion. "FLAT5 $5 on a small cart" is unreachable: validation rejects it, and re-validation removes it when the cart drops below $30.00 (DR-04).
- The cap in `calculateDiscount` (capped at Subtotal) already guarantees `subtotal - discount >= 0`, so the separate "never negative" floor in `calculateBreakdown` is redundant; either is fine, but pick one place to avoid two implementations that can disagree. AC-08 and P-05 (Total = Shipping, or $0.00 when Shipping is $0.00) is then true by construction.
- Test seam: since `calculateDiscount(code, subtotal)` looks the code up in the global `PROMO_CODES`, a 100% or oversized case cannot be unit-tested without mutating config. Let the pure functions accept the rule object (or a config argument defaulting to `PROMO_CODES`).

### DR-11 (Low) Checkout alert and installment hint (check 9)

- Alert: `Cart.tsx:12-18` today uses `total.productQuantity` and `total.totalPrice`. Plan (3.5) swaps in `breakdown.total`. Verified no existing test on the alert, so no regression risk, and new tests must stub `window.alert`.
- Hint: base becomes `breakdown.total` (3.5), guard `total.installments ?` stays. `installments` is the max across products (`useCartTotal.ts:21-28`) and is still read from stored `total`, one more reason to use the single `hasItems` predicate (DR-05).
- Open: OQ-12 (is this the hint), OQ-13 (alert format), OQ-19 (rounding of the hint). See DR-08 items 7 and 8 and DR-09.

### DR-12 (Low) Unnecessary complexity (check 8)

Overall the design is proportionate: no new dependency, no reducer, pure module, derived breakdown. Optional trims:

- `roundHalfUp` helper (3.1, diagram): under integer cents only the percentage step needs rounding, so a general helper plus the `RND --> SHP` edge in the diagram is unnecessary. Keep one `percentOfCents` function.
- `reconcileCode` returning `{ remove, reason }`: D-15 is the only removal message, so `reason` has no consumer today; a boolean suffices.
- Optional `expiresAt` and clock argument (OQ-11, section 8): speculative. D-02 says no code expires. Add it only if the human asks.
- Separate `promoMessages` file is fine; one place for strings is a real benefit.
- Both a cap in `calculateDiscount` and a floor in `calculateBreakdown` (DR-10).

## 3. Open decisions D-D, D-E, D-F (analysis only, nothing decided)

### D-D Lifetime of `promoMessage`

Constraint: D-14 and D-15 give message text only, not duration. Architecture 3.3 already cleared it on Apply/Remove (see DR-08 item 3).
Options:

1. Until the next Apply, Remove, or auto-removal (one message slot, simplest).
2. Option 1, plus clear on any cart change that does not itself produce a message (prevents a stale "applied successfully" or an old error after the shopper moves on).
3. Different rules by kind: success lasts while that code is active, error/removal until next action or cart change.
4. Timed dismissal: needs a timer and fake timers in tests; adds complexity.
   What the human must decide: which option, and whether the D-15 removal message must survive further cart edits so a screen-reader or slow user can still read it. Interaction: DR-03 (message when the cart is empty) and DR-07 (live-region announcement happens on change, not on lifetime).

### D-E Apply on an empty cart (messages)

Facts: REQ-01 and AC-01 say the input is not available for an empty cart, so the Apply path is unreachable from the UI. `useCart` is a public hook, though, so a non-UI caller could still call `applyPromoCode` with no items: SAVE10 would validate, FLAT5 would say "Add $30.00 more", an unknown code says "not valid".
Options:

1. Treat as unreachable and add no behaviour, with a defensive no-op guard in `applyPromoCode` when `hasItems` is false (no new message).
2. Same guard, but return the "not valid" or "Add $X more" message from `validateCode` as it naturally would (no new text, but SAVE10 would apply on an empty cart, which conflicts with P-04/OQ-14 intent).
3. A dedicated message for empty cart. This needs new human-supplied text, which the design must not invent.
   What the human must decide: option 1, 2, or 3 (and the text for 3). Ties to OQ-14 (DR-03) and the a11y message-region question (DR-07).

### D-F Footer layout

Facts: `CartFooter` is `position: absolute; bottom: 0; height: 200px` (`style.ts:173-181`); `CartContent` is `height: 100%; overflow-y: scroll` with no bottom padding (`style.ts:93-95`); the Checkout button already has `margin-top: 40px` (`style.ts:158`). The container is full width on mobile and 450px from the tablet breakpoint (`style.ts:30-56`). New content: promo input and Apply, Remove, a message, and four lines (Subtotal, Discount, Shipping, Total) plus the hint. I did not run a browser, so overflow is unverified, and whether the last cart product is already hidden under the 200px footer today is also unverified.
Options:

1. Fixed taller footer (value chosen by the human or from a browser check). Cheap; risks covering content on short viewports.
2. Auto-height footer (`min-height`, no fixed `height`) and matching bottom padding on `CartContent` so products are not hidden. Handles variable message height (error text, D-15 is long). Touches existing responsive behaviour.
3. Footer in normal flow at the end of the scrolling `CartContent` (no absolute positioning). Simplest and robust, but changes the existing look (footer no longer pinned).
4. Keep the pinned footer for Total and Checkout; put promo input and breakdown above it inside the scroll area.
   What the human must decide: pinned versus scrolling footer, and which parts must always be visible (the Total and Checkout at minimum?). D-15 is a long sentence and will wrap; option 1 is the most fragile for it. A manual browser check at mobile and 450px widths is needed before Phase 5 sign-off.

## 4. Verified vs not verified

Verified by reading (file and line as cited above):

- Provider state, interface and value shape (`CartContextProvider.tsx:4-11, 32-44`); no reducer.
- Mutations call `setProducts` then `updateCartTotal` in the same handler (`useCartProducts.ts:38-39, 47-48, 56-57, 65-66`); no quantity floor (`:60-67`).
- Float Subtotal sum and max installments (`useCartTotal.ts:16-28`); `useCart` return shape (`useCart.ts:19-30`).
- `Cart.tsx` footer, alert, hint, `autoFocus` (`:11-22, 52-75`); footer and content CSS (`style.ts:93-95, 150-193`); `formatPrice.ts:1-8`; models (`models/index.ts:12, 19-25`).
- Mock shapes in `useCart.test.tsx:21-24`, `useCartTotal.test.tsx:24-27`, `useCartProducts.test.tsx:27-30`; `Cart.test.tsx:15-18` and its snapshot; `CartContextProvider` snapshot head; baseline results (`phase-0-baseline.md:29-35`).
- Arithmetic of the cents formula for 1234, 1235 (by hand).
- `index.tsx:19` uses `StrictMode`.
- No existing test touches the open footer, the alert text or the hint (grep of `src/` for `Checkout|alert|Subtotal|SUBTOTAL`).

Not verified:

- Nothing was run: no tests, typecheck, lint, coverage, browser. Claims that an existing test "will break" (DR-02) are from reading the mock against the proposed design, not from a run.
- Whether `babel-plugin-styled-components` numbering depends only on declaration order (DR-06); unconfirmed.
- Contents of `App.test.tsx.snap`, `CartProduct` and `CartProducts` snapshots, which 3 snapshots currently pass, and `App.tsx`, `Product.tsx`.
- Visual overflow of the footer; contrast of existing and new text; whether the last cart product is currently hidden behind the footer.
- A concrete float sum failing at $30.00 or $100.00 (the risk is general, not demonstrated).
- The `.docx` source and `docs/source/` copy; requirement text taken from `docs/requirements.md` as approved.
- Whether the three `Status:` lines in the SDLC docs still read Pending (the approval log, `approvals.md:7-9`, records the approvals).

## 5. Decision requested

One consolidated Phase 3 decision from the human: accept or reject each row in the table (the blank column), answer the questions in DR-03 and DR-08, and decide D-D, D-E and D-F. This review does not mark any document approved, does not edit `docs/architecture.md`, and does not write to `docs/approvals.md`.

## 6. Human decision (recorded 2026-12-04)

The human chose "Accept all findings, approve Phase 3" in session. Recorded as given:

- DR-01 to DR-12: all accepted. `docs/architecture.md` was then updated (new Section 3.6) for the concrete recommendations only.
- The human did NOT, in that answer, pick between options or answer questions. These therefore remain OPEN and nothing was assumed for them: DR-02 fix choice (three options), DR-03 / OQ-14 choice (a, b or c), the eight DR-08 questions, D-D, D-E, D-F, and OQ-19 hint rounding.
- This file's `Status:` line is left for the human to change.

### 6.1 Follow-up decisions (human, 2026-12-04, same session)

Recorded in `docs/requirements.md` 11.1 (D-16 to D-22) and `docs/architecture.md` 3.6 item 10: DR-02 fix the `useCart` mock; DR-03 / OQ-14 auto-remove on empty with a message; DR-08 exact shortfall, `$10.00` format, Apply disabled for empty input, alert region; D-D message lasts until next Apply, Remove or cart modification; D-E hide input and Apply when empty; D-F promo above breakdown; OQ-19 two-decimal display. Still open: re-applying the same code, OQ-15, the no-code hint, the alert label, and the new OQ-20 to OQ-24.
