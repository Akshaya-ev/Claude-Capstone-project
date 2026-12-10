---
description: Assess pull-request readiness and coordinate the final human-gated merge phase.
---

Run Phase 9 only for an identified pull request after Phase 8 has published it. Read the current approved artifacts and approval log, then delegate a bounded, read-only merge-readiness assessment to `merge-agent`.

Present the live PR identity/state, required reviews and checks, mergeability, verification/security evidence, unresolved comments, risks, unknowns, and the proposed `docs/merge-readiness.md`. Stop for one consolidated human Phase 9 decision. Do not mark the artifact approved or record a human decision.

If the human explicitly authorizes merging that exact PR and a named merge method, use `mcp__github-pr__merge_pull_request` for that PR only, passing that `merge_method`. The `github-pr-guard` hook blocks the call unless `docs/approvals.md` records Phase 9 as Approved. If checks, approvals, permissions, or the capability are missing, stop and report the blocker; never bypass branch protections or substitute a local merge/push. After a successful action, verify the PR's merged state and merge commit from GitHub. Do not claim a merge that cannot be verified.
