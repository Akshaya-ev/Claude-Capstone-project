const { spawnSync } = require('node:child_process');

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

function hasNpmScript(name, cwd) {
  try {
    const pkg = JSON.parse(
      require('node:fs').readFileSync(
        require('node:path').join(cwd, 'package.json'),
        'utf8'
      )
    );
    return Boolean(pkg.scripts && pkg.scripts[name]);
  } catch (error) {
    return false;
  }
}

function runNpm(args, cwd) {
  const result = spawnSync('npm', args, {
    encoding: 'utf8',
    shell: true,
    timeout: 170000,
    cwd,
  });
  return {
    args,
    status: result.status,
    output: `${result.stdout || ''}${result.stderr || ''}`.trim(),
    error: result.error,
  };
}

async function main() {
  const event = await readInput();
  const toolName = event.tool_name || '';
  const input = event.tool_input || {};
  const inputText = allStrings(input).join('\n');
  const cwd = process.env.CLAUDE_PROJECT_DIR || event.cwd || process.cwd();
  const sourceEditTool = /^(Write|Edit|MultiEdit|NotebookEdit)$/i.test(
    toolName
  );
  const sourceEdit =
    (sourceEditTool && hasSourceTarget(input)) ||
    patchTouchesSource(inputText) ||
    hasShellSourceWrite(toolName, input);

  if (!sourceEdit) return;

  // package.json has no "typecheck" script yet; fall back to tsc directly.
  const typecheckArgs = hasNpmScript('typecheck', cwd)
    ? ['run', 'typecheck']
    : ['exec', '--', 'tsc', '--noEmit'];
  const results = [runNpm(typecheckArgs, cwd), runNpm(['run', 'lint'], cwd)];
  const failures = results.filter((result) => result.status !== 0);

  if (failures.length === 0) {
    process.stdout.write(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PostToolUse',
          additionalContext:
            'Post-edit checks passed: npm run typecheck and npm run lint.',
        },
      })
    );
    return;
  }

  const details = failures
    .map((result) => {
      const error = result.error ? `\n${result.error.message}` : '';
      return `npm ${result.args.join(' ')} failed (exit ${result.status}).\n${result.output.slice(-2500)}${error}`;
    })
    .join('\n\n');
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PostToolUse',
        additionalContext: `Post-edit checks failed. Fix the failures before continuing:\n${details}`,
      },
    })
  );
}

main().catch((error) => {
  process.stderr.write(`Claude Code post-tool hook failed: ${error.message}\n`);
  process.exitCode = 2;
});
