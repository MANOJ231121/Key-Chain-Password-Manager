const { spawn } = require('node:child_process');
const http = require('node:http');
const path = require('node:path');

const UI_PORT = Number(process.env.KEYCHAIN_UI_PORT || 5173);
const DEV_URL = `http://127.0.0.1:${UI_PORT}`;

process.stdout.on('error', () => {});
process.stderr.on('error', () => {});

const children = [];
let stopping = false;

function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (!child.killed) child.kill();
  }
  process.exit(code);
}

function launch(name, command, args, env = process.env, options = {}) {
  const child = spawn(command, args, { stdio: 'inherit', env, ...options });
  children.push(child);

  child.on('exit', (code, signal) => {
    if (stopping) return;
    console.log(`\n[dev] ${name} exited (${signal || code}). Stopping developer mode.`);
    stop(code ?? 0);
  });

  child.on('error', (error) => {
    console.error(`[dev] Could not start ${name}: ${error.message}`);
    stop(1);
  });

  return child;
}

function waitForUrl(url, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;

  return new Promise((resolve, reject) => {
    function retry() {
      if (Date.now() >= deadline) {
        reject(new Error(`Timed out waiting for ${url}.`));
        return;
      }
      setTimeout(attempt, 250);
    }

    function attempt() {
      const request = http.get(url, (response) => {
        response.resume();
        if (response.statusCode >= 200 && response.statusCode < 400) resolve();
        else retry();
      });
      request.setTimeout(1000, () => request.destroy());
      request.on('error', retry);
    }

    attempt();
  });
}

async function main() {
  const frontendRoot = path.join(__dirname, '..', 'frontend');
  const viteBin = path.join(frontendRoot, 'node_modules', 'vite', 'bin', 'vite.js');

  console.log(`[dev] Starting Vite at ${DEV_URL}`);
  launch('Vite', process.execPath, [
    viteBin,
    '--host',
    '127.0.0.1',
    '--port',
    String(UI_PORT),
    '--strictPort',
  ], process.env, { cwd: frontendRoot });

  await waitForUrl(DEV_URL);
  console.log('[dev] Vite is ready. Starting Electron.');

  let electronPath;
  try {
    electronPath = require('electron');
  } catch {
    throw new Error('Electron is not installed. Run npm install first.');
  }

  launch('Electron', electronPath, ['.'], {
    ...process.env,
    NODE_ENV: 'development',
    KEYCHAIN_DEV_URL: DEV_URL,
  });

  console.log('[dev] Ready. Edit frontend files to hot-reload the UI.');
  console.log('[dev] Press Ctrl+C to stop Vite and Electron.');
}

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));

main().catch((error) => {
  console.error(`[dev] ${error.message}`);
  stop(1);
});
