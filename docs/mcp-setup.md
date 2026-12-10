Status: Pending human review

# Git and GitHub MCP setup (Claude Code)

`.mcp.json` at the repository root configures three MCP servers. Claude Code reads it at startup, so restart Claude Code after any change, and approve the servers if it asks.

| Server           | Starts with                                    | Exposes                                                                                                                                                   |
| ---------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `git`            | `uvx mcp-server-git --repository .`            | status, diff, diff_staged, diff_unstaged, log, show, branch, remote, add, commit, reset, checkout, create_branch (and merge, which is denied in settings) |
| `github-pr`      | `node scripts/github-mcp-launcher.cjs pr`      | `create_pull_request`, `list_pull_requests`, `pull_request_read`, `update_pull_request`, `merge_pull_request`                                             |
| `github-actions` | `node scripts/github-mcp-launcher.cjs actions` | `actions_get`, `actions_list`, `get_job_logs`, with the server in `--read-only` mode                                                                      |

## Prerequisites

- **uv** (provides `uvx`) on `PATH`, for the Git server. No token is needed.
- **Docker Desktop**, running. The GitHub servers run the official `ghcr.io/github/github-mcp-server` image with `docker run --rm --interactive`.
- **A fine-grained GitHub token** in the project's ignored dotenv file under the key name `GITHUB_PERSONAL_ACCESS_TOKEN`. Restrict it to this repository, with Pull requests read and write and Actions read. The tool allowlists limit what the server offers, not what the token can do, so keep both least-privilege.

## How the token is handled

The launcher (`scripts/github-mcp-launcher.cjs`) reads only `GITHUB_PERSONAL_ACCESS_TOKEN` from the dotenv file and gives it to Docker through the child process environment. It is not placed in `.mcp.json`, Docker arguments, launcher output, tests or documentation. A missing file, a missing or duplicated key, an empty value, or a stopped Docker daemon gives a short error that does not include the value.

Do not paste the token into chat or have an assistant read it. The dotenv file must be listed in `.gitignore`; check with `git check-ignore -v` on that file before any commit. If the token may have been exposed, revoke it on GitHub and create a replacement. Anyone with access to the Docker daemon may be able to see a running container's environment.

## Human gates

- The write tools (`create_pull_request`, `update_pull_request`, `merge_pull_request`) are set to ask in `.claude/settings.json`.
- `.claude/hooks/scripts/github-pr-guard.cjs` denies create and update unless `docs/approvals.md` has a Phase 8 row marked Approved. It denies merge unless there is a Phase 9 row marked Approved and `merge_method` is passed explicitly.
- These checks do not replace the human authorizing the exact PR (repository, head, base, title, body, draft state, reviewers) and, separately, the exact PR and merge method for a merge.
- The Git server has no push tool, and the GitHub server is not given one. Push the branch before creating the PR.

## Verification status

See `docs/github-mcp-verification.md`. A running server or a valid JSON file does not prove a tool call works; startup and live read-only calls are recorded separately there.
