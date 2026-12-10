Status: Pending human review

# Verification: GitHub MCP integration for Claude Code

Scope: the GitHub MCP configuration, launcher, hook and rules added on 2026-12-10, ported from the design of a separate reference project (read only; nothing in it was changed). No application source was changed.

## Verified by Claude (2026-12-10)

| Check                                                                                               | Result                                                                                                                                                                                                                                      |
| --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Docker CLI and daemon                                                                               | Docker 29.6.1, daemon running                                                                                                                                                                                                               |
| Official image `ghcr.io/github/github-mcp-server`                                                   | Present, version v2.3.0, digest `sha256:f8ee4dedc7d5c8cb32854ab91cc92a31c55a8a5510708cf8742e9f9427588ca6`                                                                                                                                   |
| Token-free MCP handshake, `pr` configuration (a dummy token value was used)                         | `tools/list` returned exactly 5 tools: create_pull_request, list_pull_requests, merge_pull_request, pull_request_read, update_pull_request                                                                                                  |
| Token-free MCP handshake, `actions` configuration with `--read-only` (a dummy token value was used) | `tools/list` returned exactly 3 tools: actions_get, actions_list, get_job_logs                                                                                                                                                              |
| `github-pr-guard.cjs` with synthetic events                                                         | 6 of 6 cases as designed: create allowed with a Phase 8 Approved row; merge denied without a Phase 9 row; merge denied without `merge_method`; merge allowed with both; create denied when Phase 8 is not approved; unrelated tools ignored |

## Done by the human in session, output seen by Claude (2026-12-10)

| Check                                                                                                       | Result                                                                                                  |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `scripts/github-mcp-launcher.cjs` and its test file copied from the reference project (which was only read) | Both present in this project; the launcher is byte-identical to the reference copy (checked with `cmp`) |
| `node --test scripts/github-mcp-launcher.test.cjs` (dummy tokens only)                                      | 5 of 5 passed                                                                                           |
| The dotenv file added to `.gitignore`                                                                       | `git check-ignore -v` reports it ignored (`.gitignore:25`); it no longer appears as untracked           |
| Reference project unchanged                                                                                 | `git status` and `git diff` there show no change from these steps                                       |

## Not verified

- Claude Code has not been restarted since the configuration changed, so it has not been seen starting `github-pr` or `github-actions`, and none of their tools has been called.
- The token has not been read, validated or tested by Claude. Whether the key is present, correctly named, and has the needed permissions is unknown until the launcher starts. No live GitHub call, read or write, has been made.
- No PR was created or merged through MCP.

## Pending human actions

1. Restart Claude Code, approve the new servers, and confirm `git`, `github-pr` and `github-actions` all connect.
2. Make one read-only call, such as `list_pull_requests` for the target repository, and report the result. Do not test create, update or merge without the Phase 8 or Phase 9 approval.
3. Record the outcome here and your decision in `docs/approvals.md`.
