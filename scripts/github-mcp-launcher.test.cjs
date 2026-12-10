const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const {
  buildDockerArgs,
  launchServer,
  readTokenFromEnvFile,
} = require('./github-mcp-launcher.cjs');

function withEnvFile(contents, run) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'github-mcp-launcher-'));
  const envFile = path.join(directory, '.env');

  try {
    fs.writeFileSync(envFile, contents, { encoding: 'utf8' });
    return run(envFile);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

test('reads only the configured key from a dotenv assignment', () => {
  withEnvFile(
    'OTHER_SETTING=not-used\nexport GITHUB_PERSONAL_ACCESS_TOKEN="dummy-token" # comment\n',
    (envFile) => {
      assert.equal(readTokenFromEnvFile(envFile), 'dummy-token');
    }
  );
});
test('fails safely when the configured key is absent or ambiguous', () => {
  withEnvFile('OTHER_SETTING=dummy-token\n', (envFile) => {
    assert.throws(() => readTokenFromEnvFile(envFile), /is missing from \.env/i);
  });

  withEnvFile(
    'GITHUB_PERSONAL_ACCESS_TOKEN=first\nGITHUB_PERSONAL_ACCESS_TOKEN=second\n',
    (envFile) => {
      assert.throws(() => readTokenFromEnvFile(envFile), /appears more than once/i);
    }
  );
});

test('passes the PAT through the Docker process environment, never command arguments', () => {
  withEnvFile('GITHUB_PERSONAL_ACCESS_TOKEN=dummy-token\n', (envFile) => {
    const child = new EventEmitter();
    let invocation;
    const previousExitCode = process.exitCode;

    try {
      launchServer('pr', {
        envFile,
        spawnImpl: (command, args, options) => {
          invocation = { command, args, options };
          return child;
        },
        writeError: () => {},
      });

      assert.equal(invocation.command, 'docker');
      assert.ok(invocation.args.includes('GITHUB_PERSONAL_ACCESS_TOKEN'));
      assert.ok(!invocation.args.includes('dummy-token'));
      assert.ok(
        invocation.args.includes(
          '--tools=create_pull_request,list_pull_requests,pull_request_read,update_pull_request,merge_pull_request'
        )
      );
      assert.equal(
        invocation.options.env.GITHUB_PERSONAL_ACCESS_TOKEN,
        'dummy-token'
      );
      child.emit('exit', 0, null);
      assert.equal(process.exitCode, 0);
    } finally {
      process.exitCode = previousExitCode;
    }
  });
});
test('limits the Actions server to read-only Actions tools', () => {
  const args = buildDockerArgs('actions');
  assert.ok(args.includes('--read-only'));
  assert.ok(
    args.includes('--tools=actions_get,actions_list,get_job_logs')
  );

  withEnvFile('GITHUB_PERSONAL_ACCESS_TOKEN=dummy-token\n', (envFile) => {
    const child = new EventEmitter();
    let invocation;

    launchServer('actions', {
      envFile,
      spawnImpl: (command, dockerArgs, options) => {
        invocation = { command, args: dockerArgs, options };
        return child;
      },
      writeError: () => {},
    });

    assert.ok(
      invocation.args.includes('--tools=actions_get,actions_list,get_job_logs')
    );
    assert.ok(invocation.args.includes('--read-only'));
    assert.ok(!invocation.args.includes('dummy-token'));
  });
});

test('does not disclose the token when .env has no valid key', () => {
  withEnvFile('UNEXPECTED_KEY=private-dummy-value\n', (envFile) => {
    let output = '';
    const previousExitCode = process.exitCode;

    try {
      const child = launchServer('pr', {
        envFile,
        spawnImpl: () => {
          assert.fail('Docker must not start when the key is missing');
        },
        writeError: (message) => {
          output += message;
        },
      });

      assert.equal(child, null);
      assert.match(output, /is missing from \.env/i);
      assert.ok(!output.includes('private-dummy-value'));
    } finally {
      process.exitCode = previousExitCode;
    }
  });
});
