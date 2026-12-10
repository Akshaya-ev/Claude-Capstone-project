// PreToolUse hook for Bash/PowerShell and the Git MCP commit tool
// (mcp__git__git_commit): before a commit, run the staged
// secret check and the full Jest suite. Denies the commit if the secret check
// fails or any test fails beyond the 9 known baseline snapshot failures.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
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

function tail(result) {
  return `${result.stdout || ''}${result.stderr || ''}`.trim().slice(-2000);
}

async function main() {
  const event = await readInput();
  const toolName = event.tool_name || '';
  // The Git MCP server's commit tool is a commit too and gets the same gate.
  const isMcpCommit = /^mcp__git__git_commit$/i.test(toolName);
  if (!isMcpCommit) {
    if (!/^(Bash|PowerShell)$/i.test(toolName)) return;
    const command = String((event.tool_input || {}).command || '');
    // Match `git [global flags] commit`, not any command that merely mentions both words.
    const gitCommit =
      /(?:^|[;&|\n(]\s*)git(?:\s+-{1,2}[\w-]+(?:=\S+)?(?:\s+(?!commit\b)[^\s-]\S*)?)*\s+commit\b/i;
    if (!gitCommit.test(command)) return;
  }

  const root = process.env.CLAUDE_PROJECT_DIR || event.cwd || process.cwd();

  const secrets = spawnSync(
    'node',
    [
      path.join(
        root,
        '.claude',
        'hooks',
        'scripts',
        'check-staged-secrets.cjs'
      ),
    ],
    { encoding: 'utf8', cwd: root }
  );
  if (secrets.status !== 0) {
    deny(`Commit blocked by staged secret check:\n${tail(secrets)}`);
    return;
  }

  // The Git MCP server commits without running git hooks (verified in a scratch
  // repo), so Husky's commit-msg and pre-commit steps would be skipped. Run the
  // same two here: commitlint on the message, then lint-staged (prettier).
  if (isMcpCommit) {
    const message = String((event.tool_input || {}).message || '');
    const lint = spawnSync('npx', ['--no-install', 'commitlint'], {
      encoding: 'utf8',
      shell: true,
      cwd: root,
      input: message,
      timeout: 60000,
    });
    if (lint.status !== 0) {
      deny(`Commit blocked by commitlint:\n${tail(lint)}`);
      return;
    }
    const staged = spawnSync('npx', ['--no-install', 'lint-staged'], {
      encoding: 'utf8',
      shell: true,
      cwd: root,
      timeout: 120000,
    });
    if (staged.status !== 0) {
      deny(`Commit blocked by lint-staged:\n${tail(staged)}`);
      return;
    }
  }

  // Run the suite with a JSON report. A commit is blocked only by failures
  // beyond the known baseline (.claude/hooks/baseline-test-failures.json, from
  // docs/phase-0-baseline.md). Suites that fail to run, or a missing report,
  // also block.
  const reportPath = path.join(
    os.tmpdir(),
    `claude-commit-guard-${process.pid}.json`
  );
  const tests = spawnSync(
    'npm',
    [
      'test',
      '--',
      '--watchAll=false',
      '--json',
      `--outputFile="${reportPath}"`,
    ],
    {
      encoding: 'utf8',
      shell: true,
      cwd: root,
      timeout: 540000,
      env: { ...process.env, CI: 'true' },
    }
  );

  let report;
  try {
    report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  } catch (error) {
    deny(
      `Commit blocked: the test run produced no readable result (exit ${
        tests.status
      }). Missing evidence is not a pass.\n${tail(tests)}`
    );
    return;
  } finally {
    try {
      fs.unlinkSync(reportPath);
    } catch (error) {
      // report may not exist
    }
  }

  let baseline;
  try {
    baseline = new Set(
      JSON.parse(
        fs.readFileSync(
          path.join(root, '.claude', 'hooks', 'baseline-test-failures.json'),
          'utf8'
        )
      ).failures
    );
  } catch (error) {
    deny(
      `Commit blocked: cannot read .claude/hooks/baseline-test-failures.json (${error.message}).`
    );
    return;
  }

  const rootPrefix = `${root.split('\\').join('/').replace(/\/?$/, '/')}`;
  const relative = (file) =>
    String(file).split('\\').join('/').replace(rootPrefix, '');
  const newFailures = [];
  for (const suite of report.testResults || []) {
    const file = relative(suite.name);
    const results = suite.assertionResults || [];
    if (suite.status === 'failed' && results.length === 0) {
      newFailures.push(`${file} :: suite failed to run`);
    }
    for (const result of results) {
      if (result.status === 'failed') {
        const id = `${file} :: ${result.fullName}`;
        if (!baseline.has(id)) newFailures.push(id);
      }
    }
  }

  if (newFailures.length > 0) {
    deny(
      `Commit blocked: ${newFailures.length} test failure(s) beyond the ${
        baseline.size
      } known baseline failures:\n- ${newFailures.join('\n- ')}`
    );
  }
}

main().catch((error) => {
  process.stderr.write(
    `Claude Code pre-commit hook failed: ${error.message}\n`
  );
  process.exitCode = 2;
});
