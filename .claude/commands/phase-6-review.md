---
description: Review a change read-only and triage findings with a human.
---

Use the `code-reviewer` subagent. Review the implementation diff read-only against approved requirements and tests. Check behavior, regression risk, invalid/ineligible codes, empty-cart behavior, accessibility, and missing tests. Run no commands and make no edits.

Write actionable findings with evidence to `docs/code-review.md` if authorized, otherwise return them for the user to record. Present the consolidated review for one Phase 6 human decision; do not request separate approvals for every finding. Do not change the implementation without authorization.
