Status: Pending human review

# Requirements: Promo Codes and Pricing Breakdown (User Story 1)

## 1. Source

- File: `docs/source/User_Story_1_Promo_Codes_and_Pricing_Breakdown.docx` (a zip archive).
- How read: the text was extracted from `word/document.xml` inside the .docx (PowerShell zip read) in the orchestrating session, and the REQ and AC text below was copied from that extraction. The drafting agent did not re-open the .docx. A line-by-line human comparison against the original has not been done.
- Story metadata (as supplied): Jira-style Story, priority High, reporter Akshaya E V, created 25/Nov/26.
- Human decisions are cited as "Human answer, 2026-12-04".

## 2. Functional requirements (verbatim from story)

| ID     | Title                                     | Requirement                                                                                                                                                                                                                              |
| ------ | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| REQ-01 | Promo Code Input                          | The cart shall provide a promo code input field and an Apply button whenever the cart contains at least one item.                                                                                                                        |
| REQ-02 | Promo Code Validation                     | The system shall validate an entered code against the configured promo rules. Validation covers existence, expiry (if defined) and minimum-spend eligibility. Matching shall be case-insensitive and ignore leading and trailing spaces. |
| REQ-03 | Supported Promo Types                     | The system shall support at least three promo types: percentage discount, fixed-amount discount and free shipping.                                                                                                                       |
| REQ-04 | Single Active Code                        | The system shall allow only one active promo code at a time. Applying a new valid code replaces the current one.                                                                                                                         |
| REQ-05 | Itemized Pricing Breakdown                | The cart shall display an itemized breakdown: Subtotal, Discount (with the applied code), Shipping and Total. The Total is calculated as Subtotal − Discount + Shipping.                                                                 |
| REQ-06 | Shipping Rule                             | The system shall apply the shipping rule. Shipping is free when all cart items are flagged isFreeShipping, when a free-shipping code is active, or when the free-shipping threshold is met. Otherwise a flat fee applies.                |
| REQ-07 | Automatic Recalculation and Re-validation | The system shall recalculate the breakdown automatically whenever items are added, removed or have their quantity changed. It shall re-validate the active code and remove it, with a visible message, if it is no longer eligible.      |
| REQ-08 | Remove Code and Final Total Usage         | The shopper shall be able to remove an applied code. The Checkout confirmation and the installment hint shall use the final Total.                                                                                                       |

## 3. Non-functional requirements

Derived from repository docs (`CLAUDE.md`, `.claude/rules/*`), NOT from the story. Needs human confirmation as applicable to this story.

- NFR-01: Implemented in React 18 and TypeScript, following existing component, context, hook, and styled-components patterns.
- NFR-02: Displayed prices use two decimal places (existing `formatPrice` behavior preserved).
- NFR-03: Pricing and eligibility calculations are pure, testable functions where practical, independent of presentation, with boundary-value tests.
- NFR-04: Existing accessibility labels, keyboard behavior, and responsive styling are preserved.
- NFR-05: Coverage thresholds are met and reported as actually measured: 90% lines, functions and statements; 64% branches.
- NFR-06: No regression of existing behavior unless an approved requirement changes it.
- NFR-07: Client-side only (the repo has no backend). No new dependencies without demonstrated need. No credentials or real customer data.

## 4. Promo configuration (Human answer, 2026-12-04)

| Code     | Type                  | Value | Minimum Subtotal        | Expiry                     |
| -------- | --------------------- | ----- | ----------------------- | -------------------------- |
| SAVE10   | Percentage discount   | 10%   | None (D-34, assumption) | None (confirmed, see D-02) |
| FLAT5    | Fixed-amount discount | $5.00 | $30.00                  | None (confirmed, see D-02) |
| FREESHIP | Free shipping         | n/a   | None (D-34, assumption) | None (confirmed, see D-02) |

Only these three codes are in scope; none other was provided.

Consistency check (AC-02): $50.00 x 10% = $5.00, which matches the human-confirmed SAVE10 value.

## 5. Assumptions

Each is unconfirmed unless stated.

- A-01 (RESOLVED by D-34, still an assumption): the human decided SAVE10 and FREESHIP have no minimum spend and labelled this an assumption, not something from the story. Only FLAT5 has a minimum ($30.00).
- A-02 (RESOLVED, no longer an assumption): the human confirmed no code expires (D-02). Consequence: the expiry check in REQ-02 is not exercised by any configured code. Whether the config structure should still support an optional expiry is not decided (OQ-11).
- A-05 (RESOLVED by D-35): `{CODE}` in the D-14 and D-15 messages is the canonical uppercase code name (for example SAVE10), whatever the shopper typed. The straight double quotes in the D-14 and D-15 text are kept as written.
- A-03 (ASSUMPTION): the currency is USD with `$` display, as in the current cart (`src/contexts/cart-context/useCartTotal.ts:34-35`).
- A-04 (ASSUMPTION): the promo state is not persisted across reloads. No `localStorage` or `sessionStorage` use was found in non-test code under `src/` (grep, no matches). Cart persistence itself was not otherwise investigated.

## 6. Out of scope (PROPOSED)

- Server-side promo validation or any backend/API.
- Promo types beyond the three in REQ-03 and codes beyond the three in Section 4.
- Stacking multiple codes (excluded by REQ-04).
- Persistence of the applied code across reloads.
- Real payment or checkout processing beyond the existing confirmation.
- Changes to product listing or product-level installment display.

## 7. Acceptance criteria

### 7.1 From the story (verbatim)

- AC-01: Given the cart has at least one item, when the shopper opens the cart, then a promo code input, an Apply button and a pricing breakdown are visible. Given the cart is empty, then the promo input is not available.
- AC-02: Given the cart Subtotal is $50.00, when the shopper applies SAVE10, then the Discount shows −$5.00, the Total is reduced by $5.00 plus any shipping, and a success message with the code name is shown.
- AC-03: Given the shopper enters an unknown code (for example ABC123), when they click Apply, then the message "Promo code is not valid" is shown and the Subtotal, Discount and Total are unchanged.
- AC-04: Given FLAT5 requires a $30.00 minimum and the Subtotal is $20.00, when the shopper applies it, then the code is rejected with "Add $10.00 more to use this code" and no discount is applied.
- AC-05: Given SAVE10 is applied, when the shopper enters a different valid code, then only the new code is active and the previous discount is not combined with it.
- AC-06: Given all items in the cart have isFreeShipping = true, then Shipping shows $0.00. Given a mixed cart, then the flat shipping fee is shown. Given FREESHIP is applied, then Shipping shows $0.00 regardless of the items.
- AC-07: Given FLAT5 is applied on a $35.00 cart, when the shopper removes items so the Subtotal falls below $30.00, then the code is removed automatically, the Discount returns to $0.00 and the shopper is told why.
- AC-08: Given a code is applied, when the shopper clicks Remove on the code, then the breakdown reverts to the undiscounted values. When they click Checkout, then the confirmation shows the final Total including the discount and shipping. Totals are rounded to 2 decimals, never negative, and a 100% or oversized discount cannot push the Total below the shipping amount (or $0.00).

### 7.2 PROPOSED, not from story

Each needs human acceptance or rejection. None adds a business value; each restates or splits a story requirement.

- P-01 (from REQ-02): Given SAVE10 is a valid code, when the shopper enters " save10 " (different case, leading and trailing spaces) and clicks Apply, then it is accepted as SAVE10.
- P-02 (from REQ-07): Given a code is applied, when the shopper changes an item quantity so that the code is no longer eligible, then the code is removed with a visible message and the breakdown is recalculated.
- P-03 (from REQ-07): Given a code is applied, when items are added so the Subtotal changes, then the breakdown is recalculated automatically.
- P-04 (from REQ-01, AC-01): Given the cart becomes empty while a code is applied, then the promo input is not available. (What happens to the applied code is open: see OQ-14.)
- P-05 (from AC-08): Given a discount that equals or exceeds the Subtotal (for example 100%), then Total equals the Shipping amount, and equals $0.00 when Shipping is $0.00.
- P-06 (from REQ-04, AC-03): Given a code is applied, when the shopper applies an invalid code, then the existing applied code remains active. (Not stated in story. Accepted by the human via D-33, which resolves OQ-15.)
- P-07 (from REQ-08): Given a code is applied, then the installment hint is computed from the final Total, not the Subtotal.

## 8. Traceability (REQ to AC to tests)

| REQ    | Story AC            | Proposed criteria                         | Tests        |
| ------ | ------------------- | ----------------------------------------- | ------------ |
| REQ-01 | AC-01               | P-04                                      | To be tested |
| REQ-02 | AC-03, AC-04        | P-01                                      | To be tested |
| REQ-03 | AC-02, AC-04, AC-06 | none                                      | To be tested |
| REQ-04 | AC-05               | P-06                                      | To be tested |
| REQ-05 | AC-02, AC-08        | P-05                                      | To be tested |
| REQ-06 | AC-06               | none (no open blockers; see D-05 to D-09) | To be tested |
| REQ-07 | AC-07               | P-02, P-03                                | To be tested |
| REQ-08 | AC-08               | P-07                                      | To be tested |

Check: REQ-01..REQ-08 (8 of 8) and AC-01..AC-08 (8 of 8) are all present, with every REQ mapped to at least one AC and every AC mapped to at least one REQ.

## 9. Repository findings (verified by reading code)

- Cart component: `src/components/Cart/Cart.tsx`. The footer shows only a single SUBTOTAL (lines 52-75). There is no promo input, discount line, shipping line, or Total line today.
- Checkout confirmation currently: `handleCheckout` (`src/components/Cart/Cart.tsx:11-22`) calls `alert()` with `Checkout - Subtotal: <currencyFormat> <formatPrice(total.totalPrice, total.currencyId)>` when `total.productQuantity` is non-zero. Otherwise it alerts "Add some product in the cart!". It shows the Subtotal, not a final Total.
- Installment hint: found at `src/components/Cart/Cart.tsx:59-70` ("OR UP TO N x ..."), computed as `total.totalPrice / total.installments`. `installments` is the maximum `installments` across cart products (`src/contexts/cart-context/useCartTotal.ts:21-28`). A separate per-product installment display exists at `src/components/Products/Product/Product.tsx:27-39`. The story's "installment hint" is presumed to be the cart one (see OQ-12).
- Cart totals: `src/contexts/cart-context/useCartTotal.ts:7-39` computes `productQuantity`, `totalPrice` (sum of price x quantity), `installments`, `currencyId: 'USD'`, `currencyFormat: '$'`.
- `isFreeShipping` exists on the product model (`src/models/index.ts:12`) and is displayed as a "Free shipping" badge (`src/components/Products/Product/Product.tsx:57`). It is not used in any cart calculation today.

## 10. Open questions

### 10.1 Open requirement clarifications (OQ-01 to OQ-09, blocking)

The story does not answer these and no value has been assumed. Each must be answered by a human before the requirements can be approved or Phase 2 starts. All blocking questions (OQ-01 to OQ-09, plus OQ-17 and OQ-18 raised later) are now resolved. Remaining open items are non-blocking (Section 10.2) and the new OQ-19.

| ID    | Question                                                                                                                                                                                                               | Why it matters                                                            | Status                                                                                                            |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| OQ-01 | What is the flat shipping fee amount?                                                                                                                                                                                  | Needed for REQ-05/06, AC-06, and the Total.                               | RESOLVED: $5.00 (D-05)                                                                                            |
| OQ-02 | What is the free-shipping threshold amount?                                                                                                                                                                            | Needed for REQ-06 and the Total.                                          | RESOLVED: $100.00 (D-06). Boundary inclusivity is a new question, OQ-17.                                          |
| OQ-03 | Is the threshold evaluated on the Subtotal before or after discount?                                                                                                                                                   | Changes Shipping and Total for discounted carts near the threshold.       | RESOLVED: Subtotal before discount (D-07)                                                                         |
| OQ-04 | Rounding order and where rounding applies (for example 10% of an odd-cent Subtotal: round the discount, or only the final Total; round half up or otherwise)?                                                          | AC-08 requires 2-decimal totals but not the method.                       | RESOLVED: round half up to 2 decimals at each monetary calculation step (D-13)                                    |
| OQ-05 | Does the percentage discount apply to the Subtotal only (excluding Shipping)?                                                                                                                                          | Defines the SAVE10 base. AC-02 implies Subtotal.                          | RESOLVED: Subtotal only, shipping excluded (D-10)                                                                 |
| OQ-06 | Exact success message text (AC-02 says only "a success message with the code name").                                                                                                                                   | Needed for tests and UI.                                                  | RESOLVED: `Promo code "{CODE}" applied successfully.` (D-14)                                                      |
| OQ-07 | Exact auto-removal message text (AC-07 says only "the shopper is told why").                                                                                                                                           | Needed for tests and UI.                                                  | RESOLVED: `Promo code "{CODE}" was removed because the cart no longer meets the eligibility requirements.` (D-15) |
| OQ-08 | Is FLAT5's $30.00 minimum checked against the pre-discount Subtotal?                                                                                                                                                   | AC-04/AC-07 imply Subtotal; not stated.                                   | RESOLVED: pre-discount Subtotal (D-11)                                                                            |
| OQ-09 | For a mixed cart, how do the FREESHIP code, per-item isFreeShipping and the threshold interact? REQ-06 says "or", which implies any one condition gives free shipping. Confirm.                                        | Defines the Shipping result.                                              | RESOLVED: any one condition makes shipping free (D-09)                                                            |
| OQ-18 | New, raised by D-11. Is FLAT5's $30.00 minimum inclusive (Subtotal >= $30.00 qualifies) or exclusive (> $30.00)? AC-04 only covers $20.00, and "requires a $30.00 minimum" suggests inclusive, but this is not stated. | Boundary value at $30.00 for eligibility and for AC-07 re-validation.     | RESOLVED: inclusive, Subtotal >= $30.00 (D-12)                                                                    |
| OQ-17 | New, raised by D-06. Is the threshold met at exactly $100.00 (Subtotal >= $100.00) or only above it (> $100.00)?                                                                                                       | Boundary value at $100.00 for Shipping and Total, and for boundary tests. | RESOLVED: met at exactly $100.00, Subtotal >= $100.00 (D-08)                                                      |

### 10.2 Other open questions (non-blocking)

| ID    | Question                                                                                                                                                                    | Why it matters                                                                           | Status                                                                                         |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| OQ-10 | Confirm A-01: SAVE10 and FREESHIP have no minimum.                                                                                                                          | Eligibility rules.                                                                       | RESOLVED: no minimum for SAVE10 or FREESHIP (D-34, human assumption)                           |
| OQ-11 | No expiry is confirmed (D-02). Remaining question: should the config support an optional expiry anyway?                                                                     | REQ-02 scope.                                                                            | OPEN (partly resolved)                                                                         |
| OQ-12 | Does "installment hint" mean the cart footer hint at `Cart.tsx:59-70`? Should it be Total / max installments?                                                               | REQ-08.                                                                                  | RESOLVED: yes, the cart footer hint; Total / max installments (D-39)                           |
| OQ-13 | The Checkout confirmation is currently an `alert()` with Subtotal. Keep the alert and show the final Total, and in what format (should it also list Discount and Shipping)? | AC-08 says "the confirmation shows the final Total including the discount and shipping". | RESOLVED: keep the alert, final Total only (D-38)                                              |
| OQ-14 | If the cart becomes empty while a code is applied, is the code cleared? Does the "ineligible" message appear?                                                               | Empty-cart behavior.                                                                     | RESOLVED in principle (D-17); message text and display location are new questions OQ-20, OQ-21 |
| OQ-15 | Does a rejected code leave the previously applied code active?                                                                                                              | REQ-04 / AC-03 behavior.                                                                 | RESOLVED: a rejected code leaves the previous one active (D-33)                                |
| OQ-16 | Is the Discount display for a free-shipping code $0.00, or is the code name shown on the Discount line?                                                                     | REQ-05 "Discount (with the applied code)".                                               | OPEN                                                                                           |

Blocking questions still open: none. All 9 original blocking questions (OQ-01 to OQ-09) are resolved, as are OQ-17 and OQ-18, which were raised later.

OQ-19 (RESOLVED by D-22; see OQ-22 for the residual hint-rounding question) (non-blocking, new, raised by D-13): "each monetary calculation step" (D-13) is not enumerated. Does it include the installment hint (Total divided by the maximum installments, `Cart.tsx:59-70`), or only Discount, Shipping and Total? The existing hint is formatted by `formatPrice`; changing its rounding would alter existing behavior (NFR-06). Status: OPEN.

## 11. Decision log

Confirmed decisions only. Open items are in Section 10, not here.

| ID   | Date       | Decision                                                                                                                                                                                                                                                                                                                             | Source                        |
| ---- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------- |
| D-01 | 2026-12-04 | Codes: SAVE10 = 10% off; FLAT5 = $5.00 off with a $30.00 minimum spend; FREESHIP = free shipping.                                                                                                                                                                                                                                    | Human answer, 2026-12-04      |
| D-02 | 2026-12-04 | No code expires.                                                                                                                                                                                                                                                                                                                     | Human answer, 2026-12-04      |
| D-03 | 2026-12-04 | Free-shipping threshold amount and before/after-discount evaluation are not in the story. They were recorded as open clarifications (OQ-02, OQ-03) with no value assumed. (The flat shipping fee was also open at this point; see D-05. The threshold amount was later answered; see D-06.)                                          | Human answer, 2026-12-04      |
| D-04 | 2026-12-04 | Phase 1 is not approved. Status stays `Pending human review` until the blocking questions are answered.                                                                                                                                                                                                                              | Human instruction, 2026-12-04 |
| D-05 | 2026-12-04 | The flat shipping fee is $5.00. Resolves OQ-01. It applies when none of the free-shipping conditions in REQ-06 holds (how those conditions combine is resolved by D-09).                                                                                                                                                             | Human answer, 2026-12-04      |
| D-06 | 2026-12-04 | The free-shipping threshold amount is $100.00. Resolves OQ-02 (amount only). Before/after discount is resolved by D-07 and whether exactly $100.00 qualifies by D-08.                                                                                                                                                                | Human answer, 2026-12-04      |
| D-07 | 2026-12-04 | The free-shipping threshold is evaluated on the Subtotal before discount. Resolves OQ-03. Consequence: a discount never changes whether the threshold is met (for example, $105.00 with SAVE10 still qualifies).                                                                                                                     | Human answer, 2026-12-04      |
| D-08 | 2026-12-04 | The free-shipping threshold is met at exactly $100.00: Subtotal >= $100.00 qualifies. Resolves OQ-17. Boundary tests: $99.99 pays shipping; $100.00 and above ships free.                                                                                                                                                            | Human answer, 2026-12-04      |
| D-09 | 2026-12-04 | Any one free-shipping condition makes Shipping $0.00: (a) all cart items have isFreeShipping, (b) FREESHIP is the active code, or (c) Subtotal >= $100.00. Otherwise the $5.00 flat fee applies. Resolves OQ-09.                                                                                                                     | Human answer, 2026-12-04      |
| D-10 | 2026-12-04 | The percentage discount (SAVE10, 10%) applies to the Subtotal only; shipping is excluded from the base. Resolves OQ-05. Rounding of the result is still open (OQ-04).                                                                                                                                                                | Human answer, 2026-12-04      |
| D-11 | 2026-12-04 | FLAT5's $30.00 minimum is checked against the pre-discount Subtotal. Resolves OQ-08. Whether $30.00 itself qualifies is resolved by D-12. The exact rejection wording for non-whole-dollar shortfalls (for example $29.99, a $0.01 shortfall) is not confirmed; AC-04 gives only the $10.00 example.                                 | Human answer, 2026-12-04      |
| D-12 | 2026-12-04 | FLAT5's minimum is inclusive: Subtotal >= $30.00 qualifies. Resolves OQ-18. Boundary tests: $29.99 is rejected; $30.00 is accepted. Also fixes the AC-07 boundary: a cart that drops to $30.00 keeps FLAT5; below $30.00 removes it.                                                                                                 | Human answer, 2026-12-04      |
| D-13 | 2026-12-04 | Rounding: standard currency rounding (round half up) to 2 decimal places, applied at each monetary calculation step. Resolves OQ-04. Worked example from this rule: 10% of $12.34 = $1.234, rounded to $1.23; 10% of $12.35 = $1.235, rounded to $1.24. Which steps count as "monetary calculation steps" is not enumerated (OQ-19). | Human answer, 2026-12-04      |
| D-14 | 2026-12-04 | Success message: `Promo code "{CODE}" applied successfully.` Resolves OQ-06. `{CODE}` is the applied code name. The code's canonical form (for example SAVE10) versus the shopper's typed text (for example " save10 ") is not stated; the draft reads it as the canonical code name (assumption A-05).                              | Human answer, 2026-12-04      |
| D-15 | 2026-12-04 | Auto-removal message: `Promo code "{CODE}" was removed because the cart no longer meets the eligibility requirements.` Resolves OQ-07.                                                                                                                                                                                               | Human answer, 2026-12-04      |

### 11.1 Decisions recorded after Phase 3 (human instruction, 2026-12-04)

| ID   | Decision                                                                                                                                                                                               | Resolves                |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------- |
| D-16 | Shortfall amounts are shown as exact values with two-decimal currency formatting, for example "Add $29.99 more to use this code". Currency is formatted as `$10.00` (no space after `$`) consistently. | DR-08 items 1 and 2     |
| D-17 | When the cart becomes empty, the applied promo code is removed automatically, Discount returns to $0.00, and a message explains why the code was removed.                                              | OQ-14, DR-03            |
| D-18 | Apply is disabled for empty or whitespace-only input.                                                                                                                                                  | DR-08 item 4            |
| D-19 | Validation and status messages are shown in an accessible alert region.                                                                                                                                | DR-07, DR-08            |
| D-20 | Messages stay visible until the next Apply, Remove, or cart modification.                                                                                                                              | D-D                     |
| D-21 | When the cart is empty, the promo input and Apply button are hidden. No empty-cart Apply message is required.                                                                                          | D-E                     |
| D-22 | The promo code section is placed above the pricing breakdown. Display of all monetary values is rounded to two decimal places.                                                                         | D-F (order only), OQ-19 |

New questions raised by these decisions (not answered, nothing assumed):

- OQ-20 (RESOLVED by D-36): what is the exact text of the D-17 empty-cart removal message?
- OQ-21: with the input hidden when empty (D-21), where does the D-17 message appear? Its region must stay mounted when the cart is empty.
- OQ-22 (RESOLVED by D-40): does D-22 mean the installment hint is formatted with `formatPrice` (`toFixed(2)`) as today, or rounded half-up in integer cents first (D-13)? The two can differ on exact ties.
- OQ-23 (RESOLVED by D-37): D-20 "until the next ... cart modification": does the D-15 / D-17 message clear on the same modification that produced it?
- OQ-24: D-F fixes only the order. Footer height and pinned versus scrolling layout are still undecided.
- Still open from DR-08: re-applying the same code, OQ-15 (rejected code and the previous code), the no-code installment hint now including shipping, and the checkout alert label.

### 11.2 Decisions given with the Phase 4 approval (human, Akshaya EV, 2026-12-04)

| ID   | Decision as given                                                                                                                                          | What it does and does not resolve                                                                                                                                                                                                                                                   |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-23 | Use integer cents internally for all calculations; convert to currency only for display.                                                                   | Confirms D-B and DR-01. It does NOT answer OQ-10 (whether SAVE10 and FREESHIP have a minimum spend). OQ-10 stays open; the config keeps an optional minimum field and none is set.                                                                                                  |
| D-24 | Expiry validation is supported by the design, but no active promo code requires expiry handling now.                                                       | Conflicts with the accepted DR-12 trim (no `expiresAt` field, no clock argument) and the plan's "OQ-11 not covered". Needs the human to choose: keep the trim (no expiry support) or add optional `expiresAt` support, with no code using it. Until then T-03 adds no expiry field. |
| D-25 | Use standard financial rounding to 2 decimal places for display values.                                                                                    | Consistent with D-13 and D-22. It does NOT answer A-05 (whether `{CODE}` in messages is the canonical uppercase name). A-05 stays open. It also does not settle OQ-22 (hint rounding method).                                                                                       |
| D-26 | DR-02: fix the `useCart` test mock; no production change. In T-10 make the minimal update (`products`, `isOpen`, `setIsOpen`); add promo fields in T-11.   | Resolves the T-10/T-11 ordering question.                                                                                                                                                                                                                                           |
| D-27 | When the cart becomes empty, remove the promo code, reset Discount to $0.00, and show a message explaining the code was removed because the cart is empty. | Restates D-17 and gives the reason ("because the cart is empty"). The exact wording (OQ-20) was not given, so no text is invented; OQ-20 and OQ-21 stay open.                                                                                                                       |
| D-28 | Messages remain visible until the next Apply, Remove, or cart modification.                                                                                | Restates D-20. OQ-23 stays open.                                                                                                                                                                                                                                                    |
| D-29 | Hide the promo input and Apply button when the cart is empty.                                                                                              | Restates D-21.                                                                                                                                                                                                                                                                      |
| D-30 | Promo section above the pricing breakdown.                                                                                                                 | Restates D-22 (order only). OQ-24 (footer height/layout) stays open.                                                                                                                                                                                                                |
| D-31 | Display all monetary values with two decimal places.                                                                                                       | Restates D-22 / OQ-19.                                                                                                                                                                                                                                                              |

Proceed instruction: "Proceed with the approved task order."

Follow-up (human, Akshaya EV, 2026-12-04): **D-32** resolves OQ-11 and the D-24 conflict: use **no expiry support**. The promo config has no `expiresAt` field and no clock argument, consistent with D-02 and the accepted DR-12 trim. D-24 is superseded by D-32.

### 11.3 Decisions given after T-10 (human, Akshaya EV, 2026-12-04)

| ID   | Decision as given                                                                                                                                                                                      | Resolves                                |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- |
| D-33 | A rejected code leaves the previously applied code active (AC-03, REQ-04).                                                                                                                             | OQ-15; accepts proposed criterion P-06  |
| D-34 | SAVE10 and FREESHIP have no minimum spend. Only FLAT5 has a minimum ($30.00). The human labelled this an assumption.                                                                                   | OQ-10, A-01                             |
| D-35 | `{CODE}` in messages is the uppercase canonical code name.                                                                                                                                             | A-05                                    |
| D-36 | The empty-cart removal message is exactly `Promo code removed because the cart is empty.` It has no `{CODE}`, unlike D-15.                                                                             | OQ-20; gives the text for D-17 and D-27 |
| D-37 | A message clears on the next Apply, Remove, or cart change. A message set by a cart change (D-15, D-36) is therefore cleared by the next one.                                                          | OQ-23; completes D-20 and D-28          |
| D-38 | The Checkout confirmation stays an `alert()` and shows the final Total only, with no Discount or Shipping lines. The label is the existing `Checkout - ` prefix with `Total:` in place of `Subtotal:`. | OQ-13; the alert label; AC-08           |
| D-39 | "Installment hint" means the cart footer hint (`OR UP TO N x ...`). It is the final Total divided by the maximum `installments` across the cart products.                                              | OQ-12; REQ-08; P-07 accepted            |
| D-40 | The hint is rounded half up in integer cents first (D-13), then formatted for display.                                                                                                                 | OQ-22                                   |
| D-41 | A cart with no code also bases the hint on the Total (which includes shipping), not the Subtotal.                                                                                                      | the no-code hint base                   |
| D-42 | The amount in the Checkout alert is formatted `$55.00`, with no space after the currency symbol, as in the breakdown. The installment hint keeps its existing `$ 6.11` format.                         | Phase 6 review R-03                     |

These supersede the "stays open" notes on OQ-10, A-05, OQ-20 and OQ-23 in 11.1 and 11.2.

D-38 to D-41 were given by the human (Akshaya EV, 2026-12-04) by accepting the proposals for T-16 in session. They supersede the "OPEN" status of OQ-12, OQ-13 and OQ-22 and the open notes on the no-code hint base and the checkout alert label. Still open: OQ-16, OQ-21, OQ-24 (needs a browser check) and re-applying the same code. The display format of the amount inside the alert (`$55.00`, as in the breakdown) was not stated at that point; it was confirmed by the human as D-42 in the Phase 6 review.

Still open after these: OQ-21 (where the D-36 message is shown while the input is hidden), OQ-22 (hint rounding method), OQ-24 (footer height and layout), OQ-12, OQ-13, OQ-16, re-applying the same code, the no-code installment hint including shipping, and the checkout alert label.

## 12. Approval

Not approved. Resubmitted for human review on 2026-12-04 after all blocking questions were answered (D-05 to D-15). Approval must be recorded by a named human in `docs/approvals.md`. Architecture must not start until then. No Phase 1 row has been added to `docs/approvals.md`.

Items the reviewer should look at before approving:

- Non-blocking open questions OQ-10 to OQ-16 and OQ-19 (Section 10). Approving with them open means they carry into Phase 2 as open items.
- Assumptions A-01, A-04 and A-05 (Section 5).
- The 7 PROPOSED criteria P-01 to P-07 (Section 7.2): accept or reject each.
- The requirement text was copied from my extraction of the .docx; no line-by-line comparison against the original has been done.
