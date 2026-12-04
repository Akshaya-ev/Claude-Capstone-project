const { spawnSync } = require('node:child_process');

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

function runGit(args) {
  const result = spawnSync('git', args, {
    encoding: 'utf8',
    shell: true,
  });
  if (result.status !== 0) {
    throw new Error((result.stderr || 'git command failed').trim());
  }
  return result.stdout || '';
}

try {
  const files = runGit(['diff', '--cached', '--name-only', '--diff-filter=ACMR'])
    .split(/\r?\n/)
    .filter(Boolean);
  const envFile = files.find((file) => {
    const name = file.replace(/\\/g, '/').split('/').pop();
    return /^\.env(?:\..+)?$/.test(name) && name !== '.env.example';
  });

  if (envFile) {
    process.stderr.write(
      `Blocked staged environment file "${envFile}". Keep real environment files out of version control; use .env.example for placeholders.\n`
    );
    process.exit(1);
  }

  const diff = runGit(['diff', '--cached', '--unified=0', '--']);
  const addedLines = diff
    .split(/\r?\n/)
    .filter((line) => line.startsWith('+') && !line.startsWith('+++'))
    .map((line) => line.slice(1));
  const match = addedLines.find((line) =>
    secretPatterns.some((pattern) => pattern.test(line))
  );

  if (match) {
    process.stderr.write(
      'Blocked a staged change containing a secret-like value. Remove it and use a safe placeholder or environment variable.\n'
    );
    process.exit(1);
  }

  process.stdout.write('Staged secret check passed.\n');
} catch (error) {
  process.stderr.write(`Staged secret check failed: ${error.message}\n`);
  process.exit(1);
}
