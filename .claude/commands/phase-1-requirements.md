---
description: Clarify and document the product requirements.
---

Use the `requirements-analyst` subagent. Read the user-provided product story and relevant repository context. Ask batched questions for all unresolved business decisions, including promo names/values, flat shipping fee, free-shipping threshold, and expiry. Wait for the user's answers before drafting final requirements.

Create `docs/requirements.md` with functional/non-functional requirements, assumptions, out of scope, and testable Given/When/Then criteria. Preserve AC-01 through AC-08 and REQ-01 through REQ-08 exactly as supplied. Start with `Status: Pending human review`, show the traceability and open questions, and stop for a human approval recorded in `docs/approvals.md`.
