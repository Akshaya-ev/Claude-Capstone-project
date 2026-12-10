---
description: Implement approved plan work test-first with a consolidated human phase gate.
---

Use the `implementer` subagent. Implement the user-authorized work from the human-approved `docs/impl-plan.md`. Respect dependencies, blocked-by decisions, and REQ/AC scope. Complete related approved work without stopping for a separate approval after each small edit. Write focused failing BDD tests before the corresponding implementation.

Run focused tests, type-check, and lint. At the end of Phase 5, show the consolidated diff and real command results, then stop for the human's phase-level decision. Do not commit or push before explicit Phase 5 approval.
