Status: Pending human review

# Architecture: Promo Codes and Pricing Breakdown (User Story 1)

Phase 2 draft. Input: `docs/requirements.md` (Phase 1 approval recorded by the human on 2026-12-04 per the orchestrator; the Status line in that file is a pending human edit). Business rules come only from requirements Sections 4, 7, 10 and 11 (D-01 to D-15). This document adds no business rule, value or message. Items marked PROPOSAL are design choices for the reviewer, not facts.

## 1. Current state (VERIFIED by reading code)

| Area                     | Fact                                                                                                                                                                                                                | Citation                                                                              |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Cart state               | State is three `useState` values (`isOpen`, `products`, `total`) exposed through one context value. There is no reducer. `setTotal` is typed `(products: any)`.                                                     | `src/contexts/cart-context/CartContextProvider.tsx:4-11`, `:32-44`                    |
| Total shape              | `ICartTotal` = `productQuantity`, `installments`, `totalPrice`, `currencyId`, `currencyFormat`.                                                                                                                     | `src/models/index.ts:19-25`                                                           |
| Total calculation        | `updateCartTotal(products)` sums quantity, sums `price * quantity` as plain floats, takes the max `installments`, hardcodes `'USD'` and `'$'`, then calls `setTotal`. No rounding.                                  | `src/contexts/cart-context/useCartTotal.ts:7-39`                                      |
| When total is recomputed | Every mutation (`addProduct`, `removeProduct`, `increaseProductQuantity`, `decreaseProductQuantity`) calls `setProducts(updated)` then `updateCartTotal(updated)` imperatively. Total is stored state, not derived. | `src/contexts/cart-context/useCartProducts.ts:38-39`, `:47-48`, `:56-57`, `:65-66`    |
| Decrease below 1         | `decreaseProductQuantity` adds -1 with no floor or removal at this layer.                                                                                                                                           | `src/contexts/cart-context/useCartProducts.ts:60-67`, `:9-22`                         |
| Public hook              | `useCart` aggregates `useCartContext`, `useCartProducts`, `useCartTotal` and returns products, actions, `total`, `updateCartTotal`. Barrel exports only `CartProvider` and `useCart`.                               | `src/contexts/cart-context/useCart.ts:5-31`, `src/contexts/cart-context/index.ts:1-2` |
| Formatter                | `formatPrice(price, currencyId)` returns `price.toFixed(2)`; `'BRL'` swaps the dot for a comma.                                                                                                                     | `src/utils/formatPrice.ts:1-10`                                                       |
| Product flag             | `IProduct.isFreeShipping: boolean` exists.                                                                                                                                                                          | `src/models/index.ts:12`                                                              |
| Cart UI                  | `Cart.tsx` footer shows only `SUBTOTAL` plus the installment hint and a Checkout button.                                                                                                                            | `src/components/Cart/Cart.tsx:52-75`                                                  |
| Checkout                 | `handleCheckout` calls `alert()` with the Subtotal when `total.productQuantity` is truthy, else `alert('Add some product in the cart!')`.                                                                           | `src/components/Cart/Cart.tsx:11-22`                                                  |
| Installment hint         | `total.totalPrice / total.installments`, shown only if `total.installments` is truthy, formatted with `formatPrice`.                                                                                                | `src/components/Cart/Cart.tsx:59-70`                                                  |
| Footer layout            | `CartFooter` is `position: absolute; bottom: 0; height: 200px`. `CartContent` is `height: 100%; overflow-y: scroll`.                                                                                                | `src/components/Cart/style.ts:173-181`, `:93-95`                                      |
| Other consumers          | `CartProduct.tsx:13` and `Product.tsx:15` call `useCart()`. `Cart.tsx:9` is the only reader of `total`.                                                                                                             | grep of `src/`                                                                        |

Existing tests that constrain the design (VERIFIED):

- `src/components/Cart/Cart.test.tsx:15-18` snapshots the Cart rendered inside `CartProvider`. The stored snapshot (`src/components/Cart/__snapshots__/Cart.test.tsx.snap:3-47`) shows only the closed state (button with quantity `0`). The open footer is not snapshotted.
- `src/contexts/cart-context/__tests__/CartContextProvider.test.tsx:9-12` snapshots `<CartProvider />` with no children. I did not open its `.snap` file.
- `src/contexts/cart-context/__tests__/useCartTotal.test.tsx:18-29` replaces `React.useContext` with an object containing only `total` and `setTotal`. It expects `totalPrice: 50.05` and `installments: 12` from `mockCartProducts` (`:52-60`).
- `src/contexts/cart-context/__tests__/useCartProducts.test.tsx:19-32`, `:46-50` replaces `React.useContext` with only `products` and `setProducts`, and replaces the `useCartTotal` module default with a mock.
- `src/contexts/cart-context/__tests__/useCart.test.tsx:15-26` replaces `React.useContext` with only `setIsOpen`.
- `src/utils/__tests__/formatPrice.test.ts:4-11` pins `formatPrice(10.9,'BRL') === '10,90'` and `formatPrice(10.9,'USD') === '10.90'`.
- Consequence: any new field read from context inside `useCartTotal`, `useCartProducts` or `useCart` is `undefined` under these mocks. Calling a new setter there would throw and break existing tests.

NOT verified: no browser run, no test run, and `docs/phase-0-baseline.md` was not read for this draft.

## 2. Responsibilities and affected components

| Element                                       | Status                | Responsibility                                                                                                                    |
| --------------------------------------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `src/utils/pricing/*` (PROPOSAL for location) | New, pure             | All money and eligibility rules. No React, no formatting, no strings shown to the user other than the message builders (see 3.1). |
| `CartContextProvider.tsx`                     | Modified              | Hold `appliedPromoCode` and `promoMessage` state. Run the re-validation effect (3.3).                                             |
| `useCartTotal.ts`                             | Unchanged (preferred) | Keeps producing `ICartTotal` exactly as today, so existing tests and mocks stay valid.                                            |
| `usePromoCode.ts` (new, in cart-context)      | New                   | `applyPromoCode(raw)`, `removePromoCode()`, exposes `appliedPromoCode`, `promoMessage`, `breakdown`. Calls pure functions only.   |
| `useCart.ts`                                  | Modified (additive)   | Spread the `usePromoCode` result into the returned object.                                                                        |
| `src/components/Cart/PromoCode/` (new)        | New                   | Input, Apply button, Remove button, message region. Shown only when the cart has items (REQ-01, AC-01).                           |
| `src/components/Cart/PricingBreakdown/` (new) | New                   | Renders Subtotal, Discount (with code), Shipping, Total using `formatPrice`.                                                      |
| `Cart.tsx`                                    | Modified              | Render the two new components in the footer area, use final Total in `handleCheckout` and in the installment hint.                |
| `Cart/style.ts`                               | Modified              | Styles for the new parts; footer height likely needs revisiting (risk R-07).                                                      |
| `models/index.ts`                             | Modified (additive)   | Types for promo config and breakdown (or keep them next to the pricing module; open decision D-A).                                |
| `utils/formatPrice.ts`                        | Unchanged             | Display formatter stays as is (NFR-02).                                                                                           |

## 3. Proposed design (PROPOSAL)

### 3.1 Pure pricing module

All functions take and return plain data. Suggested files, each with a boundary-value unit test beside it in `__tests__` (same convention as `src/utils/__tests__/formatPrice.test.ts`):

| Function                                   | Input                                                     | Output                                                                                                                                                              | Rule source                      |
| ------------------------------------------ | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| `PROMO_CODES` config                       | n/a                                                       | `SAVE10 {percentage, 10}`, `FLAT5 {fixed, 500 cents, min 3000 cents}`, `FREESHIP {freeShipping}`. No expiry field populated.                                        | D-01, D-02, Section 4            |
| `roundHalfUp` helper                       | a monetary value at one step                              | value rounded half up to 2 decimals                                                                                                                                 | D-13                             |
| `normalizeCode(raw)`                       | string                                                    | trimmed, upper-cased string                                                                                                                                         | REQ-02, P-01                     |
| `validateCode(raw, subtotal)`              | raw input, pre-discount Subtotal                          | `{ valid: true, code }` or `{ valid: false, reason: 'not_found' }` or `{ valid: false, reason: 'below_minimum', shortfall }` where `shortfall = minimum - subtotal` | REQ-02, AC-03, AC-04, D-11, D-12 |
| `calculateDiscount(code, subtotal)`        | applied code or null                                      | discount, `0` for no code and for FREESHIP; capped at Subtotal                                                                                                      | D-01, D-10, AC-08                |
| `calculateShipping(items, code, subtotal)` | cart items (only `isFreeShipping` needed), code, Subtotal | `0` if all items free, or code is FREESHIP, or `subtotal >= 100.00`; else `5.00`                                                                                    | REQ-06, D-05..D-09               |
| `calculateBreakdown(items, code)`          | cart items and applied code or null                       | `{ subtotal, discount, shipping, total, appliedCode }` with `total = subtotal - discount + shipping`, never negative                                                | REQ-05, AC-08, P-05              |
| `reconcileCode(code, subtotal, itemCount)` | applied code, Subtotal, count                             | `{ keep }` or `{ remove, reason }`                                                                                                                                  | REQ-07, AC-07                    |

Message text (D-14, D-15, AC-03, AC-04) is produced by small builders in the same module or a sibling `promoMessages` file, so every string exists in exactly one place. The shortfall amount is formatted through `formatPrice`, giving `Add $10.00 more to use this code` for a $20.00 Subtotal. The `$`comes from`ICartTotal.currencyFormat`, which the existing code already carries.

Rounding approach (design choice, see Section 5): compute in integer cents inside the pricing module and convert to dollars only at the boundary to the UI.

### 3.2 Where applied-code state lives

PROPOSAL: extend `CartProvider` with two `useState` values, `appliedPromoCode: PromoCodeId | null` and `promoMessage: string | null`, matching the existing `useState` pattern (`CartContextProvider.tsx:33-35`). No reducer is introduced because the current code has none. The breakdown is NOT stored. It is derived from `products` plus the applied code on each render via `calculateBreakdown`. This avoids a second source of truth that could drift from `products` (risk R-04). `ICartTotal` is left unchanged so `useCartTotal` and its tests keep passing.

### 3.3 Re-validation on cart change (REQ-07) and the auto-removal message

PROPOSAL, two layers:

1. Derived safety: the hook computes `effectiveCode = reconcileCode(...)` result and passes only an eligible code to `calculateBreakdown`. A stale code therefore never produces a displayed discount, even for the render before state is corrected.
2. State correction: a `useEffect` inside `CartProvider`, dependent on `products` and `appliedPromoCode`, calls `reconcileCode`. If the result is "remove", it sets `appliedPromoCode` to null and sets `promoMessage` to the D-15 text with the canonical code (assumption A-05).

Why an effect in the provider and not a call inside `updateCartTotal` or the four `useCartProducts` actions: the existing hook tests mock `useContext` with partial objects (Section 1), so a new setter called from those hooks would be undefined and throw. An effect in the provider needs no change to those hooks. Alternative considered: call a reconcile step from `updateCartTotal`. It is more consistent with the current imperative flow but requires updating three existing test files. The reviewer may prefer it (decision D-C).

The message is shown in the promo message region of the new component. It is cleared when the shopper applies a new code, removes the code, or (per D-D) on another trigger the reviewer chooses. The message lifetime is not in the requirements.

### 3.4 Apply and remove flow

- Apply: `validateCode(raw, subtotal)`. On success set `appliedPromoCode` (replaces any previous code, REQ-04, AC-05) and set the D-14 message. On failure set the AC-03 or AC-04 message and leave `appliedPromoCode` unchanged by default (P-06; open as OQ-15, see Section 6).
- Remove: set `appliedPromoCode` to null. The breakdown reverts because it is derived (AC-08).
- Empty cart: the promo component renders nothing when `total.productQuantity` is 0 (AC-01, P-04). What happens to a stored code is OQ-14.

### 3.5 Changes to `Cart.tsx`

- `handleCheckout` (`Cart.tsx:11-22`): keep `alert()` (the existing mechanism). Replace the Subtotal value with `breakdown.total`. Whether the alert also lists Discount and Shipping is OQ-13. The empty-cart branch (`:19-21`) stays unchanged.
- Installment hint (`Cart.tsx:59-70`): replace `total.totalPrice` with `breakdown.total` in the division (REQ-08, P-07). The `total.installments ?` guard stays. Rounding of the hint is OQ-19.
- Footer (`Cart.tsx:52-75`): the single SUBTOTAL block is replaced or supplemented by `PricingBreakdown`; `PromoCode` is rendered above it. The `autoFocus` on the Checkout button (`:72`) and the `:focus-visible` outline (`style.ts:164-166`) are kept (NFR-04).

### 3.6 Amendments from the design review (accepted findings, 2026-12-04)

Source: `docs/design-review.md`, all findings DR-01 to DR-12 accepted by the human. Only the concrete recommendations are applied here. No business rule is added.

1. **One cents Subtotal (DR-01, DR-04, DR-05).** The pricing module exports `computeSubtotalCents(products)`: convert each unit price once with `Math.round(price * 100)`, then multiply by the integer quantity. `validateCode`, `reconcileCode`, `calculateShipping` and `calculateBreakdown` all take cents. The effect and the derived layer call the same `reconcileCode` with that same cents Subtotal. `total.totalPrice` is not read for any eligibility check or for the displayed Subtotal. Required boundary tests use a multi-line cart with non-integer-dollar prices (as in `utils/test/mocks/cart-products.ts`) that must land on exactly 3000 or 10000 cents; also 2999 and 9999.
2. **Re-validation details (DR-04).** Passive `useEffect` only, no layout effect (one painted frame without the D-15 message is acceptable). Boundary: keep at >= 3000 cents, remove below (D-12), tested through a real quantity decrease. The effect is idempotent (safe under `StrictMode`, `index.tsx:19`) and removing a code sets code and message in one batch with no loop.
3. **Context interface (DR-05).** `ICartContext` additions (`appliedPromoCode`, `promoMessage` and their setters) are listed explicitly when implemented. `PricingBreakdown` REPLACES the old SUBTOTAL block and reads `breakdown` only. One `hasItems` predicate, derived from `products` (quantity > 0), is used by the promo UI, `reconcileCode` and the breakdown.
4. **`useCart` mock fragility (DR-02).** A breakdown derived inside `useCart` throws under the existing `useCart.test.tsx:21-24` mock (`products` undefined). R-08 is amended to say so. The fix is one of: update that test's mock (and its `isOPen` typo), call `usePromoCode` from `Cart.tsx` and `PromoCode` directly and leave `useCart` untouched, or default `products = []` in `usePromoCode`. OPEN: the human has not chosen. The design must name the choice before Phase 5.
5. **Empty cart (DR-03).** `calculateShipping([])` is `0` by an explicit rule with its own test. "Empty" is defined once (`hasItems`). The OQ-14 behaviour (clear silently, clear and keep the D-15 message pending, or keep the code) stays OPEN; the design must not default to "keep" by omission.
6. **Snapshots (DR-06).** Before Phase 5, capture the full failure diffs of the 9 baseline snapshot failures. Append new styled components to `Cart/style.ts` (do not insert before existing ones) or use new files. No markup outside `isOpen`. `CartProvider` renders no DOM. New footer behaviour is tested with RTL queries, not snapshots. R-05 is amended: "still failing" proves nothing for Cart, CartProduct, CartProducts and App.
7. **Accessibility (DR-07), now design requirements, not suggestions:** an associated label (or `aria-label`) on the input; a `<form onSubmit>` so Enter applies; a live region (`role="status"`) that is mounted before its text changes; focus moves to the input after Remove; errors do not rely on colour alone. `autoFocus` on Checkout (`Cart.tsx:72`) is kept. Tests: `getByLabelText`, type plus Enter, `getByRole('status')`. Contrast of new text is unverified.
8. **Rounding conventions (DR-09, DR-10).** Percentage helper is parameterised (not hard-coded to 10). All amounts are cents inside the module; convert to dollars only at the UI edge. Pure functions accept the promo rule object (default `PROMO_CODES`) so a 100% or oversized rule can be unit-tested. The non-negative guarantee lives in one place.
9. **Optional trims (DR-12), adopted as accepted:** one `percentOfCents` function instead of a general `roundHalfUp` helper; `reconcileCode` returns a boolean; no `expiresAt` field or clock argument (D-02); both-a-cap-and-a-floor reduced to one.
10. **Decisions recorded after Phase 3 (human, 2026-12-04; full list in `docs/requirements.md` 11.1, D-16 to D-22):**
    - DR-02: fix the `useCart` mock in `useCart.test.tsx`; production behaviour is not changed to suit the test. (Overrides option 2 and 3 in item 4.) Fix the `isOPen` typo in the same edit.
    - DR-03 / OQ-14: when the cart empties, remove the code automatically, Discount returns to $0.00, show a message. The message must be visible although the input is hidden (D-21), so the message region stays mounted when empty (OQ-21; text OQ-20).
    - DR-08: exact shortfall amounts, `$10.00` format everywhere, Apply disabled for empty or whitespace input (D-16, D-18).
    - Alert region: validation and status messages use an accessible alert region (D-19; replaces the `role="status"` example in item 7).
    - D-D: a message stays until the next Apply, Remove or cart modification (D-20).
    - D-E: empty cart hides the input and Apply; no empty-cart Apply message (D-21). The defensive no-op guard in `applyPromoCode` stays as an implementation detail, adding no message.
    - D-F: promo section sits above the breakdown (D-22). Footer height and pinned versus scrolling layout remain open (OQ-24).
    - OQ-19: all monetary values display with two decimals (D-22). Hint rounding method is OQ-22.
11. **Still OPEN, not decided:** re-applying the same code, OQ-15, whether the no-code installment hint should now include shipping, the checkout alert label, OQ-20 to OQ-24.

## 4. Diagram and data flow

```mermaid
flowchart TD
    subgraph Pure["Pure pricing module (src/utils/pricing, no React)"]
      CFG[PROMO_CODES config]
      RND[roundHalfUp / cents helpers]
      VAL[normalizeCode + validateCode]
      DSC[calculateDiscount]
      SHP[calculateShipping]
      BRK[calculateBreakdown]
      REC[reconcileCode]
      MSG[message builders]
      CFG --> VAL
      CFG --> DSC
      RND --> DSC
      RND --> SHP
      DSC --> BRK
      SHP --> BRK
    end

    subgraph Ctx["contexts/cart-context"]
      PROV[CartProvider: products, total, appliedPromoCode, promoMessage]
      EFF[useEffect: re-validate on products change]
      UCP[useCartProducts: add/remove/increase/decrease]
      UCT[useCartTotal: updateCartTotal, unchanged]
      UPC[usePromoCode: apply, remove, breakdown]
      UC[useCart]
      UCP -->|setProducts| PROV
      UCP -->|updateCartTotal| UCT
      UCT -->|setTotal| PROV
      PROV --> EFF
      EFF --> REC
      EFF -->|clear code and set D-15 message| PROV
      UPC --> VAL
      UPC --> BRK
      UPC --> MSG
      UPC <--> PROV
      UC --> UCP
      UC --> UCT
      UC --> UPC
    end

    subgraph UI["components/Cart"]
      CART[Cart.tsx]
      PROMO[PromoCode: input, Apply, Remove, message]
      BD[PricingBreakdown]
      CHK[handleCheckout alert]
      INST[Installment hint]
      FMT[formatPrice]
      CART --> PROMO
      CART --> BD
      CART --> CHK
      CART --> INST
      BD --> FMT
      CHK --> FMT
      INST --> FMT
    end

    UC --> CART
    PROMO -->|raw code| UPC
```

Data flow, in words:

1. A shopper action in `CartProduct` or `Product` calls a `useCartProducts` action, which sets `products` and refreshes `total` as today.
2. The provider effect sees the new `products`, computes the Subtotal, and asks `reconcileCode` whether the applied code is still eligible. If not, it clears the code and sets the D-15 message.
3. `usePromoCode` derives `breakdown` from `products` and the eligible code through `calculateBreakdown`.
4. `Cart.tsx` renders `PricingBreakdown` and passes `breakdown.total` to the checkout alert and the installment hint. All amounts pass through the existing `formatPrice`.
5. Typing a code and clicking Apply sends the raw string to `usePromoCode`, which calls `validateCode` and sets either the applied code and success message, or the error message.

## 5. Technology choices

- No new dependencies. React 18, TypeScript, styled-components and the existing Jest/RTL setup are sufficient (NFR-01, NFR-07, CLAUDE.md). No API, backend, storage or other infrastructure is introduced (A-04, out of scope Section 6).
- No reducer or state library, to match the current `useState` provider.
- Rounding approach (DESIGN CHOICE, not a business rule; the rule is D-13, round half up to 2 decimals at each monetary step):

| Option                     | How                                                                                                                                                                                                        | Pro                                                                                                                  | Con                                                                                                                                                                                                                              |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A (proposed) Integer cents | Convert each price with `Math.round(price * 100)`, do all arithmetic in integer cents, apply half-up with integer math (for 10%: `Math.floor((cents * 10 + 50) / 100)`), convert to dollars at the output. | Exact for D-13 examples (10% of $12.35 is $1.24); no binary-float artifacts at `.5` boundaries; easy boundary tests. | The Subtotal in the breakdown is built from cents and may differ in the last float digit from `total.totalPrice` (currently a raw float sum, `useCartTotal.ts:16-19`); invisible after `toFixed(2)`. Requires a conversion step. |
| B Floats                   | `Math.round(x * 100) / 100` after each step.                                                                                                                                                               | Smaller diff, matches current arithmetic.                                                                            | `1.005 * 100` style errors can round the wrong way at exact half-cent values, which D-13 explicitly cares about.                                                                                                                 |

Reviewer to confirm A or B (decision D-B). Under either option `formatPrice` stays the only display formatter.

## 6. Requirement traceability

| REQ    | Design element                                                                                 | Tests to write in Phase 3/5 (AC)               |
| ------ | ---------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| REQ-01 | `PromoCode` component rendered only when the cart has items (3.4)                              | AC-01, P-04                                    |
| REQ-02 | `normalizeCode`, `validateCode`, `PROMO_CODES` (3.1)                                           | AC-03, AC-04, P-01, boundary $29.99 vs $30.00  |
| REQ-03 | `PROMO_CODES` types percentage, fixed, free shipping; `calculateDiscount`; `calculateShipping` | AC-02, AC-04, AC-06                            |
| REQ-04 | Single `appliedPromoCode` state value; apply replaces it (3.2, 3.4)                            | AC-05, P-06                                    |
| REQ-05 | `calculateBreakdown`, `PricingBreakdown` (3.1, 2)                                              | AC-02, AC-08, P-05                             |
| REQ-06 | `calculateShipping` (3.1)                                                                      | AC-06, boundary $99.99 vs $100.00              |
| REQ-07 | Provider effect plus `reconcileCode`, derived breakdown (3.3), message builder for D-15        | AC-07, P-02, P-03, boundary $30.00 keeps FLAT5 |
| REQ-08 | Remove action (3.4); `handleCheckout` and installment hint use `breakdown.total` (3.5)         | AC-08, P-07                                    |

## 7. Risks for the design reviewer (listed, not resolved)

- R-01 Rounding errors: float vs cents (Section 5); where each D-13 step falls (discount, shipping, total); the existing Subtotal float sum (`useCartTotal.ts:16-19`).
- R-02 Re-validation on cart change: effect-based correction runs after render; ordering with `updateCartTotal`; the alternative placement would touch three existing test files (3.3).
- R-03 100% or oversized discount floor: `calculateDiscount` cap and `calculateBreakdown` non-negative floor must agree with P-05 (Total equals Shipping, or $0.00 when Shipping is $0.00). Current configured codes cannot exceed the Subtotal except FLAT5 on a Subtotal below $5.00, which D-12 already rejects below $30.00; the floor is still defensive.
- R-04 State sync: `products`, `total`, `appliedPromoCode` and `promoMessage` are separate `useState` values. Deriving the breakdown limits the drift but the stored `total` and the derived Subtotal are two computations of the same number.
- R-05 Snapshot regressions: the Cart snapshot covers only the closed state (`Cart.test.tsx.snap:3-47`) and `CartProvider` snapshots an empty provider, so new footer markup should not change them, but styled-components class hashes in snapshots depend on component ordering in `style.ts` (`Cart__Container-sc-1h98xa9-1`). Adding styled components to `Cart/style.ts` may change the generated component IDs and break snapshots, including `CartProducts` and `CartProduct` snapshots that I did not open. Placing new styles in new folders reduces this risk. Any snapshot update must be reviewed, per `.claude/rules/tests.md`.
- R-06 Empty cart with an applied code (OQ-14): `calculateShipping` uses "all items isFreeShipping", which is vacuously true for an empty array; the breakdown for an empty cart must not show a misleading state. Needs the human answer.
- R-07 Layout and accessibility: the footer is fixed at `height: 200px` and absolutely positioned (`style.ts:173-181`), so adding an input and four lines may overflow or hide content on small screens. The new input needs an accessible label and keyboard-operable Apply and Remove buttons (NFR-04). The message region should be announced (for example `role="status"`); this is a design suggestion, not a requirement.
- R-08 Test mocks that replace `React.useContext` with partial objects (Section 1) will break if new context fields are read in the hooks they cover. Design review DR-02: this includes `useCart` itself, because a breakdown derived there runs on `undefined` products under `useCart.test.tsx:21-24`. See 3.6 item 4 (fix choice OPEN).
- R-09 Message `{CODE}` uses the canonical code (A-05, unconfirmed). Message text lives in one module so a change is a one-line edit.

## 8. Open decisions

Carried forward from `docs/requirements.md` Section 10.2 as OPEN. Not decided here.

| ID    | Question                                                                                                      | How the design stays flexible                                                                                                                                    |
| ----- | ------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OQ-10 | Do SAVE10 and FREESHIP have no minimum (A-01)?                                                                | Config has an optional `minimumSubtotal` per code; `validateCode` already handles a minimum for FLAT5. Setting one for the others is a data change.              |
| OQ-11 | Should config support an optional expiry?                                                                     | Config type can carry an optional `expiresAt`, unused by the three codes. `validateCode` would need a clock argument if adopted. Absent unless the human asks.   |
| OQ-12 | Is the "installment hint" the cart hint at `Cart.tsx:59-70`, and is it Total divided by the max installments? | The hint's input is a single value (`breakdown.total`) at one call site; changing the base or dropping the change is local to `Cart.tsx`.                        |
| OQ-13 | Does the checkout alert show only the final Total, or also Discount and Shipping?                             | The alert text is built from the whole `breakdown` object, so either format is a change in one function.                                                         |
| OQ-14 | Is the applied code cleared when the cart becomes empty, and does the D-15 message appear?                    | The behavior sits in one function, `reconcileCode(code, subtotal, itemCount)`, and one effect. Either answer is a change there.                                  |
| OQ-15 | Does a rejected code leave the previous code active?                                                          | Apply handler sets state only on success in the default draft; the opposite behavior is a single branch in `usePromoCode`.                                       |
| OQ-16 | Discount line for FREESHIP: $0.00, or show the code name?                                                     | `breakdown` carries both `discount` and `appliedCode` separately, so the component can render either.                                                            |
| OQ-19 | Does "each monetary step" include the installment hint?                                                       | Rounding is a standalone helper. The hint keeps `formatPrice` (existing `toFixed(2)`) by default; applying `roundHalfUp` before the format is a one-line change. |

New design decisions needing a human:

| ID  | Question                                                                                                                                                                                 | Flexibility                                                                                  |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| D-A | Location of pricing code: `src/utils/pricing/` (matches `src/utils/formatPrice.ts`) versus a folder under `contexts/cart-context`; and whether types go in `models/index.ts`.            | Pure functions have no imports from React or context, so moving the folder is a rename.      |
| D-B | Integer cents (A) or floats (B) for rounding (Section 5).                                                                                                                                | All rounding is behind `roundHalfUp` and the cents conversion; switching changes one module. |
| D-C | Re-validation trigger: provider effect (proposed) versus a call inside `updateCartTotal` with updated existing tests (3.3).                                                              | `reconcileCode` is the same pure function either way; only the caller changes.               |
| D-D | Lifetime of the promo message (when it clears). Not defined in requirements; the design must not invent it.                                                                              | Message is a single state value; the clearing rule is isolated in `usePromoCode`.            |
| D-E | Whether the "ineligible" and "not valid" messages for Apply on an empty cart are reachable at all (REQ-01 hides the input).                                                              | Not applicable unless the input is shown for an empty cart; no design change needed.         |
| D-F | How the fixed-height footer (`style.ts:173-181`) should accommodate the breakdown (resize, scroll, or restructure). Needs UI direction, and a manual browser check that I have not done. | Layout is confined to `Cart/style.ts` and the two new components.                            |

## 9. Not verified

- No test, typecheck, lint, coverage or browser run was performed.
- `docs/phase-0-baseline.md`, `docs/approvals.md`, the `CartContextProvider` and `CartProducts`/`CartProduct` snapshot contents, `Product.tsx`, and `CartProduct.tsx` bodies were not read in detail.
- The `.docx` source was not opened by me; requirement text is taken from `docs/requirements.md`.

## 10. Approval

Not approved. A named human must review this document and record the decision in `docs/approvals.md`. Design review and Phase 3 must not start until then. No row has been added to `docs/approvals.md` by this draft.
