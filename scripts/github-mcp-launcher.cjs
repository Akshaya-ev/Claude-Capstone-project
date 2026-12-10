const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const IMAGE = 'ghcr.io/github/github-mcp-server';
const TOKEN_ENV_NAME = 'GITHUB_PERSONAL_ACCESS_TOKEN';

const SERVER_CONFIG = {
  pr: {
    tools:
      'create_pull_request,list_pull_requests,pull_request_read,update_pull_request,merge_pull_request',
    readOnly: false,
  },
  actions: {
    tools: 'actions_get,actions_list,get_job_logs',
    readOnly: true,
  },
};

function parseToken(contents) {
  const entries = [];

  for (const rawLine of contents.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const match = line.match(
      /^(?:export\s+)?GITHUB_PERSONAL_ACCESS_TOKEN\s*=\s*(.*)$/
    );
    if (!match) continue;

    let value = match[1].trim();
    if (value.startsWith('"') || value.startsWith("'")) {
      const quote = value[0];
      const quoted = value.match(new RegExp(`^${quote}(.*?)${quote}(?:\\s+#.*)?$`));
      if (!quoted) {
        throw new Error(`${TOKEN_ENV_NAME} has invalid quoting in .env.`);
      }
      value = quoted[1];
    } else {
      value = value.replace(/\s+#.*$/, '').trim();
    }

    entries.push(value);
  }

  if (entries.length === 0) {
    throw new Error(`${TOKEN_ENV_NAME} is missing from .env.`);
  }
  if (entries.length > 1) {
    throw new Error(`${TOKEN_ENV_NAME} appears more than once in .env.`);
  }
  if (!entries[0]) {
    throw new Error(`${TOKEN_ENV_NAME} is empty in .env.`);
  }
  if (/\s/.test(entries[0])) {
    throw new Error(`${TOKEN_ENV_NAME} must not contain whitespace.`);
  }

  return entries[0];
}

function readTokenFromEnvFile(envFile) {
  let contents;
  try {
    contents = fs.readFileSync(envFile, 'utf8');
  } catch {
    throw new Error('Could not read the project .env file.');
  }
  return parseToken(contents);
}

function getServerConfig(serverName) {
  const config = SERVER_CONFIG[serverName];
  if (!config) {
    throw new Error('Choose a supported GitHub MCP server: "pr" or "actions".');
  }
  return config;
}

function buildDockerArgs(serverName) {
  const config = getServerConfig(serverName);
  const args = [
    'run',
    '--rm',
    '--interactive',
    '--env',
    TOKEN_ENV_NAME,
    IMAGE,
    'stdio',
    `--tools=${config.tools}`,
  ];

  if (config.readOnly) args.push('--read-only');
  return args;
}

function launchServer(
  serverName,
  {
    envFile = path.resolve(__dirname, '..', '.env'),
    spawnImpl = spawn,
    writeError = (message) => process.stderr.write(message),
  } = {}
) {
  let config;
  let token;
  try {
    config = getServerConfig(serverName);
    token = readTokenFromEnvFile(envFile);
  } catch (error) {
    writeError(`GitHub MCP launcher: ${error.message}\n`);
    process.exitCode = 1;
    return null;
  }

  let child;
  try {
    child = spawnImpl('docker', buildDockerArgs(serverName), {
      stdio: 'inherit',
      env: {
        ...process.env,
        [TOKEN_ENV_NAME]: token,
      },
    });
  } catch {
    writeError('GitHub MCP launcher: Docker could not be started.\n');
    process.exitCode = 1;
    return null;
  }

  child.once('error', () => {
    writeError('GitHub MCP launcher: Docker could not be started.\n');
    process.exitCode = 1;
  });
  child.once('exit', (code, signal) => {
    process.exitCode = signal || code === null ? 1 : code;
  });
  return child;
}

if (require.main === module) {
  launchServer(process.argv[2]);
}

module.exports = {
  buildDockerArgs,
  launchServer,
  parseToken,
  readTokenFromEnvFile,
};
