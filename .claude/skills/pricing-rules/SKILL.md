---
name: pricing-rules
description: Use when analyzing, implementing, or testing approved shopping-cart promotion, shipping, eligibility, calculation-order, or rounding rules.
---

# Pricing rules

Use this skill when analyzing, implementing, or testing cart totals, promo codes, discounts, shipping, or displayed prices.

1. Read the human-approved `docs/requirements.md` and the product story. Treat them as the sole authority for promo names and values, eligibility, shipping fees and thresholds, expiry, calculation order, and rounding.
2. If any pricing rule or edge case is missing or contradictory, ask the user and wait. Do not infer business decisions from a promo name, example, current cart code, or UI copy.
3. Keep calculation logic pure and independently testable where practical. Revalidate eligibility whenever relevant cart state changes.
4. Follow the approved calculation order. Avoid intermediate floating-point rounding; use a consistent cents-based representation where it preserves the approved behavior, and round/display to two decimal places as required.
5. Test exact boundaries, empty carts, invalid and ineligible codes, cart changes, and discounts that approach or exceed the eligible subtotal.
6. Preserve the exact user-facing messages in the approved story, including `Promo code is not valid` and `Add $10.00 more to use this code` when those scenarios apply.

Before completing work, map each pricing behavior to its approved REQ/AC and test. State any unresolved decisions rather than silently choosing a rule.
