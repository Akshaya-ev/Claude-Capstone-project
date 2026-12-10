// PreToolUse hook for the GitHub MCP write tools (github-pr server).
// It enforces the human gates recorded in docs/approvals.md:
//   create_pull_request / update_pull_request need a Phase 8 row marked Approved.
//   merge_pull_request needs a Phase 9 row marked Approved and an explicit merge_method.
// It reads only the approval log. It never reads or prints credentials.
// A passing check is not human authorization of the exact PR: the permission
// prompt and the conversation still have to carry that.
const fs = require('node:fs');
const path = require('node:path');

function readInput() {
  let input = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => {
    input += chunk;
  });
  return new Promise((resolve, reject) => {
    process.stdin.on('end', () => {
      try {
        resolve(JSON.parse(input));
      } catch (error) {
        reject(error);
      }
    });
  });
}

function deny(reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: reason,
      },
    })
  );
}

function hasApprovedRow(approvals, phase) {
  // A table row whose first cell starts with "Phase N" and whose Decision cell
  // starts with "Approved".
  const row = new RegExp(
    `^\\|\\s*Phase ${phase}\\b[^|]*\\|(?:[^|\\n]*\\|)*\\s*Approved\\b`,
    'm'
  );
  return row.test(approvals);
}

async function main() {
  const event = await readInput();
  const tool = String(event.tool_name || '');
  const match = tool.match(
    /^mcp__github-pr__(create_pull_request|update_pull_request|merge_pull_request)$/
  );
  if (!match) return;

  const action = match[1];
  const root = process.env.CLAUDE_PROJECT_DIR || event.cwd || process.cwd();
  let approvals;
  try {
    approvals = fs.readFileSync(
      path.join(root, 'docs', 'approvals.md'),
      'utf8'
    );
  } catch (error) {
    deny(
      `${action} blocked: docs/approvals.md cannot be read, so the human approval cannot be confirmed.`
    );
    return;
  }

  if (action === 'merge_pull_request') {
    if (!hasApprovedRow(approvals, 9)) {
      deny(
        'merge_pull_request blocked: docs/approvals.md has no Phase 9 row marked Approved. Run the Phase 9 merge-readiness assessment, then the human records the decision for the exact PR and merge method. PR publication does not authorize a merge.'
      );
      return;
    }
    const method = String((event.tool_input || {}).merge_method || '');
    if (!/^(merge|squash|rebase)$/.test(method)) {
      deny(
        'merge_pull_request blocked: pass merge_method explicitly (merge, squash or rebase) as the human authorized. The method is never inferred.'
      );
    }
    return;
  }

  if (!hasApprovedRow(approvals, 8)) {
    deny(
      `${action} blocked: docs/approvals.md has no Phase 8 row marked Approved. The human must approve the PR draft before a PR is created or updated.`
    );
  }
}

main().catch((error) => {
  process.stderr.write(
    `Claude Code github-pr guard failed: ${error.message}\n`
  );
  process.exitCode = 2;
});
