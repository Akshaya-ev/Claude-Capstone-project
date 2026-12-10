---
name: bdd-testing
description: Use when translating approved Given/When/Then shopping-cart acceptance criteria into focused Jest and React Testing Library tests.
---

# BDD testing

Use this skill when translating an approved acceptance criterion into an automated test.

1. Identify the exact REQ/AC and write its Given/When/Then behavior in the test description or setup.
2. Add the test before implementation and verify that it fails for the intended missing behavior.
3. Use Jest and the repository's React Testing Library helpers, fixtures, and cart-context patterns. Assert observable UI, state, and accessible behavior rather than private implementation details.
4. Cover relevant invalid input, eligibility boundaries, empty-cart and cart-change cases without duplicating unrelated scenarios.
5. Run the focused test, then `npm test -- --watchAll=false`, `npm run typecheck`, and `npm run lint` as appropriate.
6. Report the exact commands and results. Do not update snapshots or claim a test passed without reviewing the output.
