Status: Pending human review

# PR draft: Promo codes and itemized pricing breakdown (User Story 1)

- Proposed PR (for the human to confirm; nothing has been created):
  - Repository: `Akshaya-ev/Claude-Capstone-project` (remote `capstone`; `origin` is still the upstream author's repository and is not the target).
  - Head: `feature/claude-sdlc`, at `05cf2bf` when this was written. Base: `main` at `069c143`, the unchanged upstream `main`.
  - Title: `feat(cart): add promo codes and itemized pricing breakdown`.
  - Draft state: not a draft. Requested reviewer: `Akshaya-ev` (named by the human on 2026-12-10). GitHub does not allow requesting the pull request author as a reviewer, so if the PR is created under that same account the request is expected to be rejected; the result will be reported, not assumed.
- This is a draft for human review. On 2026-12-10 the human pushed both branches to the `capstone` remote, and `git ls-remote` showed `main` at `069c143` and `feature/claude-sdlc` at `05cf2bf`, matching the local branches. No PR has been created and no reviewer has signed off. The branch will gain at least one more commit if this draft is committed, and then needs another push before the PR is opened.

> **Pricing is client-side only.** Promo rules, shipping rules and all totals are computed in the browser. The repository has no backend, and no server validates any of it. Totals shown in the cart and in the Checkout alert are not authoritative. They must be revalidated server-side when a backend or real checkout is added (when applicable).

> **Everything described here is committed.** The React 18 type fix (`4fba41b`) and the docs (`e6eed4a`) were committed on 2026-12-05 at the human's request. `.vscode/` and `User Story/` are now in `.gitignore` (commit `05cf2bf`) and are not part of the PR.

## Summary

Adds promo-code support and an itemized pricing breakdown to the cart, as specified in `docs/requirements.md` (REQ-01 to REQ-08, AC-01 to AC-08).

- A shopper with items in the cart gets a promo code input with an Apply button and a breakdown of Subtotal, Discount (with the applied code), Shipping and Total.
- Three configured codes: SAVE10 (10% off the Subtotal), FLAT5 ($5.00 off, Subtotal of at least $30.00) and FREESHIP (free shipping). None expires.
- Only one code is active at a time. The code is re-validated when the cart changes and is removed with a visible message if it no longer qualifies.
- The Checkout alert and the installment hint now use the final Total instead of the Subtotal.
- All money is calculated in integer cents in pure functions under `src/utils/pricing` and displayed with two decimals through the existing `formatPrice`.

Business rules come from the story and `docs/requirements.md` (decisions D-01 to D-42). Where the story gives no wording, the exact message text rests on those recorded decisions.

## Changes Made

These items are in the branch history. `git rev-list --count main..feature/claude-sdlc` gave 30 at `05cf2bf` on 2026-12-10, before any commit that updates this draft. Confirm with `git log main..HEAD --oneline`.

**Pricing module (new, pure, no React): `src/utils/pricing/`**

- Promo configuration, code normalization (trim and uppercase), cents Subtotal.
- Discount (percentage and fixed, capped at the Subtotal), shipping ($5.00 flat fee; free for all-free-shipping carts, FREESHIP, or Subtotal of $100.00 or more), breakdown (Total never negative), code validation with exact shortfall, re-validation, installment hint in integer cents, and message builders.
- Unit tests beside each module, including boundary tests at $29.99 and $30.00, $99.99 and $100.00, and odd-cent rounding.

**Cart state: `src/contexts/cart-context/`**

- `CartContextProvider.tsx` holds the applied code and message and runs the re-validation effect.
- New `usePromoCode.ts` (apply, remove, derived breakdown), exposed additively through `useCart.ts`.
- `useCartTotal.ts` and `useCartProducts.ts` are unchanged.
- The `useCart` test mock was fixed (test only).

**UI: `src/components/Cart/`**

- New `PromoCode` component: labelled input, form submit, Apply disabled for empty or whitespace input, always-mounted alert region, focus returned to the input after Remove, hidden when the cart is empty.
- New `PricingBreakdown` component replacing the old SUBTOTAL block.
- `Cart.tsx` and `style.ts`: footer wiring, Checkout alert now reads `Checkout - Total: $55.00` style (final Total only, D-38, D-42), installment hint based on the final Total (D-39 to D-41) and hidden when no item is bought.
- Phase 6 review fixes: quantity-0 lines are ignored for shipping and for the hint (R-01); label, input border and breakdown text colours raised to `#b4b3b8` and `#8b8a90` (R-02, calculated 8.30:1 and 5.05:1 on `#1b1a20`, not checked in a browser).

**Tests added or extended**

- Component tests for `PromoCode` and `PricingBreakdown`, footer and checkout tests, integration tests for AC-01 to AC-08, boundary tests through real quantity changes, `promoReconcile` and `usePromoCode` tests.

**Tooling and docs in the branch history**

- `package.json`: `typecheck` script (`tsc --noEmit`).
- `.claude/hooks`: the commit gate blocks only test failures beyond the 9 baseline failures (approved by Akshaya EV, 2026-12-04, per `docs/approvals.md`).
- SDLC framework and phase documents under `docs/` (requirements, architecture, design review, implementation plan, code review, baseline records).

**Git and GitHub MCP tooling for Claude Code (commits `c501c32`, `924054c`, `05cf2bf`)**

- `.mcp.json` configures three MCP servers: `git` (`uvx mcp-server-git`), `github-pr` and `github-actions`. The two GitHub servers start through `scripts/github-mcp-launcher.cjs`, which runs the official `ghcr.io/github/github-mcp-server` image in Docker with a fixed tool allowlist and passes the token through the process environment only.
- `.claude/settings.json`: read tools allowed; add, commit, reset, checkout, create-branch and the PR create, update and merge tools ask for permission; `git_merge` is denied.
- Hooks: `pre-commit-guard.cjs` now also gates `mcp__git__git_commit` (secret check, commitlint, lint-staged, full Jest suite), because the MCP commit tool does not run git hooks. New `github-pr-guard.cjs` blocks PR create and update unless `docs/approvals.md` has a Phase 8 row marked Approved, and blocks merge unless it has a Phase 9 row marked Approved and an explicit `merge_method`.
- Agents (`orchestration`, `merge-agent`, `pr-author`), the Phase 8 and 9 commands, `CLAUDE.md`, `docs/mcp-setup.md` and `docs/github-mcp-verification.md` were updated. `.gitignore` now ignores the dotenv file that holds the token, `.vscode/` and `User Story/`.
- This is workflow tooling. It changes no application behaviour.

**React 18 type fix (commit `4fba41b`)**

- `package.json` and `package-lock.json`: `@types/react` and `@types/react-dom` raised from ^17 to ^18 (npm placed them in `devDependencies`).
- `CartContextProvider.tsx` and `ProductsContextProvider.tsx`: typed `FC<PropsWithChildren>`.
- Three test files in `src/contexts/cart-context/__tests__` (`promoReconcile.test.tsx`, `useCartProducts.test.tsx`, `usePromoCode.test.tsx`): wrapper typing and a module cast. No behaviour change.

**Verification and delivery docs (commit `e6eed4a`)**

- `docs/verification.md`, the Phase 6 and Phase 7 rows in `docs/approvals.md`, this draft, and `CHANGELOG.md`.

Untracked and unrelated to the change: `.vscode/` and `User Story/`. They are not intended for this PR unless the human decides otherwise.

## Test Evidence

Only commands that were actually run are listed. All runs used Node v26.12.0 (the project pins 14.17.3) with dependencies resolved fresh, not from the lockfile. The agent that drafted this text ran none of them; the figures come from `docs/verification.md` and from results the main session reported.

**Latest full run, after the React 18 type fix (run by the main session on the working tree before it was committed; the commits added only that code and docs)**

- Tests: 39 suites passed, 304 tests passed.
- Snapshots: 12 passed.
- `tsc --noEmit`: 0 errors.
- `npm run lint`: 7 errors and 2 warnings, all in files this change does not touch (unchanged from the baseline).
- `npm start` compiled with "No issues found" on a temporary port (main session) and, per the human, on port 3001.

**Coverage (re-run on 2026-12-05 after the type fix, on the committed tree)**

- Command: `CI=true npx react-scripts test --coverage --watchAll=false`. Exit code 0, no coverage-threshold failure reported by jest.
- All files: statements 95.69%, branches 90%, functions 94.92%, lines 96.18%, against the configured thresholds of 90%, 64%, 90% and 90% (statements, branches, functions, lines).
- Same run: 39 suites passed, 304 tests passed, 12 snapshots passed.
- These figures are the same as the earlier measurement, which was taken while the 9 baseline snapshot tests were failing. The reason those 9 now pass is still unexplained, and no snapshot file was changed.

**Earlier run before the type fix (`docs/verification.md` sections 3.2 to 3.5, superseded for typecheck and snapshots)**

- Full suite: 9 failed, 295 passed, 304 total; 9 snapshot failures, all class-hash drift in tests this feature did not change.
- `tsc --noEmit`: 10 errors, identical in file and count to `docs/phase-0-baseline.md`.
- Lint: 7 errors and 2 warnings.

**GitHub MCP tooling checks (2026-12-10)**

- Token-free MCP handshake with a dummy token: `github-pr` listed exactly 5 tools and `github-actions` (read-only) exactly 3.
- `node --test scripts/github-mcp-launcher.test.cjs`: 5 of 5 passed (run by the human; output seen by Claude; dummy tokens only).
- `github-pr-guard.cjs`: 6 of 6 synthetic cases behaved as designed. The MCP commit gate was checked with a staged fake key (denied) and a non-conventional message (denied by commitlint).
- Live read-only call after a restart: `list_pull_requests` on `Akshaya-ev/Claude-Capstone-project` returned an empty list (the repository had no PRs). No create, update or merge call has been made.

**Manual UAT (reported by the human, not observed by any agent)**

- Akshaya EV reported on 2026-12-05 that AC-01 to AC-08 passed in a browser on `http://localhost:3001`.
- Only a per-AC summary was given. The per-step Pass and Fail cells in `docs/verification.md` section 5 are blank, and no browser name, version or viewport was reported.

**Not verified**

- Footer layout (OQ-24) at mobile and 450 px widths, and the possible clipping of the footer shadow.
- Keyboard use, screen reader announcements, and colour contrast measured in a browser.
- Node 14.17.3.
- A real `alert()` dialog and real Enter-key submission (jsdom simulations only).
- The production catalog (Firebase URL).

## Known Limitations

- **Client-side pricing only.** All promo validation, discounts, shipping and totals are calculated in the browser. There is no backend. Totals must be revalidated server-side later, when a backend or real checkout is added (when applicable). The promo configuration and thresholds are in client code.
- **Editor deprecation notices.** VS Code's Problems panel shows three notices from its own bundled TypeScript: `baseUrl` deprecated, `target=ES5` deprecated and `moduleResolution=node10` deprecated, all "will stop functioning in TypeScript 7.0". The project uses TypeScript 4.6.3, where `tsc` reports 0 errors. `tsconfig.json` is unchanged since the original migration commit (`db8c4bf`) and this PR does not touch it. `baseUrl` is how imports such as `utils/pricing` resolve, and changing these options needs a tooling upgrade (react-scripts and TypeScript), which is out of scope.
- **Unexplained snapshot result.** The 9 baseline snapshot tests now pass and the reason is unknown. The 12 passing snapshots should not be read as proof that markup is unchanged.
- **Lint is not clean.** 7 errors and 2 warnings remain in files this change does not touch.
- **Environment.** Only Node v26.12.0 was used. Node 14.17.3 is untested. The lockfile was out of sync with `package.json` at baseline, so dependency versions were resolved fresh.
- **Manual checks outstanding.** Footer layout (OQ-24), keyboard, screen reader and browser contrast were not verified. R-02 contrast values are calculations only.
- **Open decisions, not defects:**
  - OQ-16: whether the Discount line for FREESHIP shows `$0.00` or the code name. It currently shows `Discount (FREESHIP)` and `$0.00`.
  - OQ-21: where the empty-cart removal message shows while the input is hidden. It currently shows in the always-mounted alert region.
  - OQ-24: footer height and pinned versus scrolling layout.
  - Re-applying the same already-applied code is undefined and untested by design.
- **Deferred scope.** No expiry support (D-32): the promo configuration has no `expiresAt` field and no clock argument, so the expiry check in REQ-02 is not exercised.
- **Deferred review findings** (`docs/code-review.md`):
  - R-04: the alert region is assertive for success messages, an identical repeated message may not be announced again, and the input has no `aria-describedby`.
  - R-05: duplicate `sku` values in `Cart.checkout.test.tsx` produce React key warnings.
  - R-06: dead styled exports in `Cart/style.ts`, substring assertions in UI tests, and Enter simulated with `fireEvent.submit`.
- **Display formats differ on purpose.** The Checkout alert amount is `$55.00` (D-42) and the installment hint keeps its existing `$ 6.11` format.
- **100% or oversized discounts** are tested only with injected rules at unit level. No configured code can reach them in the UI.
- **Catalog limits.** The exact story figures ($20.00, $29.99, $30.00, $35.00, $99.99) cannot be built from the real catalog and are covered by automated tests with fixtures.
- **GitHub MCP is only partly exercised.** Only a read-only `list_pull_requests` call has been made. The token's Pull requests write permission is untested until the PR is created, and merging has never been run. The MCP commit tool skips git hooks, so the guard script stands in for commitlint and lint-staged on MCP commits. Docker Desktop must be running for the GitHub servers.
- **Approval state of source documents.** `docs/approvals.md` records Phases 0 to 6 as approved by Akshaya EV, a Phase 7 row (the user's instruction to proceed), and a Phase 8 row ("I approve Phase 8", given on 2026-12-05 for the earlier draft; this refreshed draft needs the human's confirmation). The `Status:` lines in `docs/requirements.md`, `docs/architecture.md`, `docs/design-review.md`, `docs/code-review.md` and `docs/verification.md` still read `Pending human review`. The Phase 7 row records the user's instruction to proceed, not an explicit "Approve Phase 7". The line-by-line human comparison of the requirements against the story document has not been done.
- **Dependency and lockfile change.** The type fix (`4fba41b`) changes `@types/react` and `@types/react-dom` in `package.json` and edits `package-lock.json`. `docs/impl-plan.md` (ER-2) said not to commit lockfile changes as part of this story. The commit was made at the human's request, and the human should confirm this is acceptable or ask for the lockfile change to be split out.

## Reviewer Checklist

- [ ] Confirm the commit list with `git log main..HEAD --oneline`.
- [ ] Decide whether the `package-lock.json` change in commit `4fba41b` is acceptable, given ER-2 in `docs/impl-plan.md`.
- [ ] Re-run `npm run typecheck`, `npm run lint` and `npm test -- --watchAll=false` and compare with the Test Evidence section.
- [ ] Re-run `npm test -- --coverage --watchAll=false` and compare with the 90/64/90/90 thresholds. Last measured on 2026-12-05 at 95.69 / 90 / 94.92 / 96.18.
- [ ] Investigate why the 9 baseline snapshot tests now pass, and confirm no snapshot file differs from `main`.
- [ ] Confirm that client-side-only pricing is acceptable for now, and that server-side revalidation of totals is tracked for when a backend exists.
- [ ] Compare the exact message texts in `docs/verification.md` section 2 with the story and decisions D-14, D-15, D-16, D-36, D-38 and D-42.
- [ ] Complete the manual checks not yet done: footer layout at mobile and 450 px (OQ-24), keyboard use, screen reader, and contrast (R-02).
- [ ] Decide the open items: OQ-16, OQ-21, OQ-24 and re-applying the same code.
- [ ] Decide whether deferred findings R-04, R-05 and R-06 are acceptable for this PR or need follow-up.
- [ ] Confirm that Phase 7 is approved, or correct the Phase 7 row in `docs/approvals.md`.
- [ ] Review the `Status:` lines of the phase documents and update them yourself where appropriate.
- [ ] Confirm that `.vscode/` and `User Story/` stay out of the PR (they are now in `.gitignore`).
- [ ] Confirm the PR target is `Akshaya-ev/Claude-Capstone-project` (not `origin`, the upstream repository), head `feature/claude-sdlc`, base `main`, and confirm the title, draft state and the `Akshaya-ev` reviewer request.
- [ ] Check that the token is scoped to this repository with Pull requests read and write and Actions read, and that the PR create call is the first write test.
- [ ] Review the MCP gates: `docs/mcp-setup.md`, `.claude/settings.json` and `github-pr-guard.cjs`.
- [ ] Authorize the exact PR details explicitly before creation. Merging needs a separate Phase 9 assessment, a Phase 9 decision recorded in `docs/approvals.md`, and a named merge method.
