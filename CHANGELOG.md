# Changelog

## [Unreleased]

### Added

- Promo codes in the cart: a labelled promo code input with an Apply button, shown whenever the cart has items. Codes are matched ignoring case and surrounding spaces.
  - `SAVE10`: 10% off the Subtotal.
  - `FLAT5`: $5.00 off when the Subtotal is at least $30.00. Below the minimum, the code is rejected with the exact shortfall (for example "Add $10.00 more to use this code").
  - `FREESHIP`: free shipping.
  - Only one code is active at a time. A new valid code replaces the current one, and a rejected code leaves the current one active. The shopper can remove the applied code.
- Itemized pricing breakdown in the cart footer: Subtotal, Discount (with the applied code), Shipping and Total, with Total = Subtotal - Discount + Shipping and never negative.
- Shipping rule: $5.00 flat fee, free when all items are flagged free shipping, when `FREESHIP` is active, or when the Subtotal is $100.00 or more.
- Automatic re-validation when items are added, removed or change quantity. A code that no longer qualifies is removed with a visible message, including when the cart becomes empty.
- Pure pricing functions in `src/utils/pricing`, calculated in integer cents with round-half-up, with boundary tests.
- `typecheck` npm script (`tsc --noEmit`).
- Git and GitHub MCP tooling for Claude Code: `git`, `github-pr` and `github-actions` servers in `.mcp.json` (the GitHub servers run the official Docker image through `scripts/github-mcp-launcher.cjs`), permission rules, a commit gate for MCP commits, and a guard that blocks PR creation and merge unless the matching human approval is recorded in `docs/approvals.md`.

### Changed

- The Checkout confirmation now shows the final Total (`Checkout - Total: $55.00` style) instead of the Subtotal.
- The installment hint is now calculated from the final Total, including shipping, instead of the Subtotal.
- `@types/react` and `@types/react-dom` raised to ^18 to match React 18, so the dev server compiles without type warnings.
- The old single SUBTOTAL footer block is replaced by the pricing breakdown, and the footer text colours of the new controls were raised for contrast (calculated, not yet checked in a browser).

### Known limitations

- Pricing is client-side only. Totals must be revalidated server-side when a backend or real checkout is added (when applicable).
- No promo expiry support.
- The GitHub MCP write tools (create, update and merge a PR) have not been exercised yet; only a read-only call has.
- Open items: Discount line wording for `FREESHIP` (OQ-16), placement of the empty-cart removal message (OQ-21), footer layout (OQ-24), and re-applying the same code.
