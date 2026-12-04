---
paths:
  - '**/*.test.ts'
  - '**/*.test.tsx'
  - '**/*.spec.ts'
  - '**/*.spec.tsx'
---

# Tests

- Use the repository's Jest and React Testing Library patterns and existing fixtures/mocks.
- Prefer assertions on observable behavior and outputs over implementation details.
- Cover acceptance criteria, invalid or ineligible inputs, cart changes, empty-cart behavior, and boundary cases that apply to the approved requirement.
- Keep snapshots only when they add useful coverage; update them only after reviewing the intentional UI change.
- Run the focused test first, then `npm test -- --watchAll=false` before completing a phase.
