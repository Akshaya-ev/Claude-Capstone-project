const fs = require('node:fs');
const path = require('node:path');

const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const planPath = path.join(root, 'docs', 'impl-plan.md');
const approvalsPath = path.join(root, 'docs', 'approvals.md');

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

function allStrings(value, output = []) {
  if (typeof value === 'string') {
    output.push(value);
  } else if (Array.isArray(value)) {
    value.forEach((item) => allStrings(item, output));
  } else if (value && typeof value === 'object') {
    Object.values(value).forEach((item) => allStrings(item, output));
  }
  return output;
}

function sourcePath(value) {
  return /(^|[\\/])src[\\/]/i.test(value) || /^src[\\/]/i.test(value);
}

function patchTouchesSource(value) {
  const headers = value.matchAll(
    /^\*\*\* (?:Add|Update|Delete|Move to):\s+(.+)$/gm
  );
  for (const header of headers) {
    if (sourcePath(header[1].trim())) return true;
  }
  const diffHeaders = value.matchAll(/^\+\+\+\s+(?:b\/)?(.+)$/gm);
  for (const header of diffHeaders) {
    if (sourcePath(header[1].trim())) return true;
  }
  return false;
}

function hasSourceTarget(value, key = '') {
  if (typeof value === 'string') {
    if (/patch/i.test(key) && patchTouchesSource(value)) return true;
    return /path|file|uri|target/i.test(key) && sourcePath(value.trim());
  }
  if (Array.isArray(value)) {
    return value.some((item) => hasSourceTarget(item, key));
  }
  if (value && typeof value === 'object') {
    return Object.keys(value).some((childKey) =>
      hasSourceTarget(value[childKey], childKey)
    );
  }
  return false;
}

function hasShellSourceWrite(toolName, input) {
  if (!/^(Bash|PowerShell)$/i.test(toolName)) return false;
  const command = allStrings(input).join('\n');
  const touchesSource = /(^|[\s"'`])(?:\.\/)?src[\\/]/im.test(command);
  const directWrite =
    /\b(?:tee|Set-Content|Out-File|Add-Content|New-Item|Remove-Item|Move-Item|Copy-Item|apply_patch|git\s+(?:apply|restore|checkout)|sed\s+-i|perl\s+-i|cp|mv|rm)\b|(?:>>?\s*["']?(?:\.\/)?src[\\/])/i.test(
      command
    );
  const scriptedWrite =
    /\b(?:python(?:3)?|node)\b[\s\S]*(?:writeFile(?:Sync)?|write_text|open\s*\([^)]*['"]w|fs\.write)/i.test(
      command
    );
  return touchesSource && (directWrite || scriptedWrite);
}

function planIsApproved() {
  if (!fs.existsSync(planPath) || !fs.existsSync(approvalsPath)) return false;
  const plan = fs.readFileSync(planPath, 'utf8');
  const approvals = fs.readFileSync(approvalsPath, 'utf8');
  const hasStatus =
    /^Status: Approved by .+,\s*\d{4}-\d{2}-\d{2}\s*$/m.test(
      plan.split(/\r?\n/).slice(0, 5).join('\n')
    );
  const hasLedgerEntry =
    /^\|\s*Phase 4: Planning\s*\|\s*docs\/impl-plan\.md\s*\|\s*[^|]+\|\s*\d{4}-\d{2}-\d{2}\s*\|\s*Approved\s*\|/m.test(
      approvals
    );
  return hasStatus && hasLedgerEntry;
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

async function main() {
  const event = await readInput();
  const toolName = event.tool_name || '';
  const input = event.tool_input || {};
  const text = allStrings(input).join('\n');
  const secretPatterns = [
    /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/,
    /\bAKIA[0-9A-Z]{16}\b/,
    /\bgh[pousr]_[A-Za-z0-9_]{30,}\b/,
    /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
    /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/,
    /\bsk_live_[A-Za-z0-9]{16,}\b/,
    /\bxox[baprs]-[A-Za-z0-9-]{20,}\b/,
    /\b(?:api[_-]?key|secret|password|token)\s*[:=]\s*["']?[A-Za-z0-9+/=_-]{24,}/i,
  ];

  if (secretPatterns.some((pattern) => pattern.test(text))) {
    deny(
      'A secret-like value was detected in the requested change. Remove it and use a safe placeholder or environment variable.'
    );
    return;
  }

  // Block any access to real environment files (.env, .env.local, ...).
  // .env.example / .env.sample / .env.template are placeholders and allowed.
  const envRef = /(^|[\s"'`=\\/])\.env(?:\.[A-Za-z0-9_-]+)?(?=$|[\s"'`;|&)\\/])/gm;
  const touchesEnv = Array.from(text.matchAll(envRef)).some(
    (m) => !/\.env\.(example|sample|template)$/i.test(m[0].trim())
  );
  if (touchesEnv) {
    deny(
      'Access to .env files is blocked. Use .env.example with placeholder values; never read or write real environment files.'
    );
    return;
  }

  const sourceEditTools = /^(Write|Edit|MultiEdit|NotebookEdit)$/i.test(
    toolName
  );
  const sourceChange =
    (sourceEditTools && hasSourceTarget(input)) ||
    patchTouchesSource(text) ||
    hasShellSourceWrite(toolName, input);

  if (sourceChange && !planIsApproved()) {
    deny(
      'Phase 5 is locked. A human must approve docs/impl-plan.md, mark its status with their name and date, and record Phase 4 approval in docs/approvals.md before src/ can be edited.'
    );
  }
}

main().catch((error) => {
  process.stderr.write(`Claude Code pre-tool hook failed: ${error.message}\n`);
  process.exitCode = 2;
});
