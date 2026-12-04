---
description: Review the architecture and present findings for one phase-level human decision.
---

Use the `design-reviewer` subagent. Review the approved requirements and draft architecture as a read-only senior reviewer. Examine pricing/rounding, revalidation when cart contents change, 100% or oversized discounts, state synchronization, empty-cart behavior, and snapshot regressions.

Produce `docs/design-review.md` with evidence-based findings, severity, impact, and recommendations. Present the complete review for one consolidated Phase 3 human decision; do not request separate approvals for individual findings. Do not update the architecture until the human approves Phase 3 and specifies which recommendations to apply. Record the phase decision in `docs/approvals.md`; never mark the artifact approved on the human's behalf.
