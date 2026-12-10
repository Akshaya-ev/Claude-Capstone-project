---
description: Draft a truthful PR and changelog entry for human approval.
---

Use the `pr-author` subagent. Draft the PR body with Summary, Changes Made, Test Evidence, Known Limitations, and Reviewer Checklist, plus the corresponding `CHANGELOG.md` entry. Base claims only on approved artifacts and actual test output.

Include that pricing is client-side only and totals must be revalidated server-side later when applicable. Include the proposed owner/repository, head and base branches, title, body, draft state and requested reviewers. Present the draft and validation evidence for human review. Create or update the PR through the GitHub MCP (`github-pr`) only after the human explicitly authorizes those exact PR details, and verify the returned PR number, URL and head SHA. The branch must already be pushed; the server cannot push. Do not push without explicit authorization. Never expose the PAT. Once an authorized PR is published, hand off to Phase 9 for a separate merge-readiness assessment. PR publication does not authorize merging.
