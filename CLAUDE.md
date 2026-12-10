# Claude Code instructions

## Project context

- This is a React 18 and TypeScript shopping-cart application. Follow the existing component, context, hook, Jest, React Testing Library, and styled-components patterns.
- Cart state and totals currently live under `src/contexts/cart-context`; inspect the current implementation before proposing changes.
- Keep pricing calculations in pure, testable functions where practical. The existing display formatter uses two decimal places; preserve that behavior.

## Engineering rules

- Treat the approved product story and `docs/requirements.md` as the only sources of business rules. Do not invent promotion values, eligibility, shipping fees or thresholds, expiry behavior, or rounding order. Ask the user when a decision is missing.
- Add or update focused tests for behavior changes. Preserve existing behavior unless an approved requirement explicitly changes it.
- Run `npm run typecheck`, `npm run lint`, and relevant Jest tests after implementation changes. Use `npm test -- --watchAll=false` for the full suite and `npm test -- --coverage --watchAll=false` for coverage.
- The configured coverage thresholds are 90% lines, functions, and statements, and 64% branches. Report actual results; do not lower thresholds to make a run pass.
- Do not add dependencies without a demonstrated need. Never put credentials or real customer data in source, tests, logs, or documentation.

## Human approval gates

- Work through the phases in the approved SDLC workflow. For every phase, show the proposed artifact and validation evidence, then stop for one consolidated human decision before advancing. Do not ask for separate approvals for each finding, file, or small action within a phase.
- Record each human decision in `docs/approvals.md`. Never mark a document approved or record a human approval on the user's behalf.
- Phase 5 source edits are blocked until `docs/impl-plan.md` is explicitly approved by a named human reviewer and recorded in the approval log. Once Phase 4 is approved, proceed within the approved plan without per-edit permission prompts.
- At the end of Phase 5, show the consolidated implementation diff and test results, then stop for the human's phase-level decision before Phase 6 or any commit. Never commit or push without explicit human approval.
- Treat Phase 8 PR publication and Phase 9 merge as separate gates. Phase 9 must assess live PR reviews, checks, permissions, mergeability, and unresolved blockers; missing evidence is not a pass. Never merge, bypass branch protection, or claim a merge without explicit human authorization for the exact PR and verification of the resulting merged state.
- Hooks and instructions are workflow safeguards, not a substitute for human review or repository permissions.

## Git operations and MCP

- The Git MCP server is configured in `.mcp.json` (`uvx mcp-server-git`, confined to this repository) and enabled in `.claude/settings.json`. Prefer its `mcp__git__*` tools for local Git work: status, diff, log, show, branch, add, commit, checkout and create-branch.
- The server has no push, pull, fetch or pull-request tool. Use the Git CLI for those. They still need explicit human authorization, as described above.
- `git_commit` is covered by the same commit gate as `git commit` (`.claude/hooks/scripts/pre-commit-guard.cjs`): the staged secret check and the full Jest suite. Commit, add, reset, checkout and create-branch always ask for permission. `git_merge` is denied; merging is a human-gated Phase 9 action.
- Role agents that have no shell (`pr-author`, `merge-agent`) get only read-only Git tools. Do not give subagents commit tools.
- If the MCP server is not connected (for example `uvx` is missing), fall back to the Git CLI, keep every gate, and say so in the report. Never claim an operation ran through MCP unless the tool call was made.

## GitHub MCP: pull requests and merge

- `.mcp.json` defines two more servers, `github-pr` and `github-actions`. Both start through `scripts/github-mcp-launcher.cjs`, which runs the official `ghcr.io/github/github-mcp-server` image in Docker with a fixed tool allowlist. Docker Desktop must be running.
- `github-pr` exposes only `create_pull_request`, `list_pull_requests`, `pull_request_read`, `update_pull_request` and `merge_pull_request`. `github-actions` is read-only: `actions_get`, `actions_list`, `get_job_logs`.
- The launcher reads the `GITHUB_PERSONAL_ACCESS_TOKEN` value from the project's ignored dotenv file and passes it to the container only through the process environment. Never read, print, log or commit the token, put it in arguments or documentation, or ask the user to paste it. If it may have leaked, the user must revoke and replace it.
- **Phase 8:** create or update the PR with `mcp__github-pr__create_pull_request` only after the human authorizes the exact owner/repository, head and base, title, body, draft state and reviewers. The server cannot push, so the branch must already be pushed. Verify the PR number, URL and head SHA afterwards.
- **Phase 9:** run the `merge-agent` read-only assessment first. Merge with `mcp__github-pr__merge_pull_request` only after the human authorizes that exact PR and merge method. Never enable auto-merge, bypass branch protection or substitute a local merge or push. Verify the merged state and merge commit from GitHub before saying it merged.
- Enforcement: the write tools always prompt for permission, and `.claude/hooks/scripts/github-pr-guard.cjs` blocks create and update unless `docs/approvals.md` has a Phase 8 row marked Approved, and blocks merge unless it has a Phase 9 row marked Approved and `merge_method` is given. These checks do not replace the human's authorization of the exact PR.
- The tool allowlists do not shrink what the PAT itself can do. Use a fine-grained token limited to this repository: Pull requests read and write, and Actions read.

## Claude Code roles and commands

- Role agents are defined in `.claude/agents/`. Invoke the desired role by its visible `@<name>` mention (for example `@planner` or `@implementer`); when using the Agent tool, select the same subagent name.
- Phase workflows are available as `/phase-0-setup` through `/phase-9-merge`.
- Use only the smallest relevant role delegation. Preserve the phase sequence, evidence, and human gates in the role instructions and phase commands.

## Reporting

- Distinguish verified facts from assumptions and open questions.
- Do not claim a test, build, review, manual browser check, approval, or PR action happened unless it actually did. Report failures and checks that could not be run.

@.claude/rules/docs.md
@.claude/rules/source.md
@.claude/rules/tests.md
