const { app, BrowserWindow, clipboard, dialog, ipcMain } = require('electron');
const { spawn } = require('node:child_process');
const http = require('node:http');
const path = require('node:path');

const PORT = Number(process.env.KEYCHAIN_PORT || 3001);
const BASE_URL = `http://127.0.0.1:${PORT}`;

let backendProcess = null;
let mainWindow = null;
let loginWindow = null;
let sessionToken = null;
let lastActivityAt = Date.now();
let autoLockMinutes = 5;
let autoLocking = false;
let shuttingDown = false;

// Packaged launches have no console; forwarding child output there only risks
// asynchronous EPIPE errors. Keep the output for development runs.
process.stdout.on('error', () => {});
process.stderr.on('error', () => {});

function writeLine(stream, message) {
  if (app.isPackaged) return;
  try {
    stream.write(message);
  } catch {
    // Diagnostics must never stop a development run either.
  }
}

function backendRoot() {
  // The backend lives outside the asar so Node can require its dependencies.
  return app.isPackaged
    ? path.join(process.resourcesPath, 'backend')
    : path.join(__dirname, '..', 'backend');
}

function backendExecutable() {
  // Electron's embedded Node does not include Argon2 support, so the packaged
  // app ships a standard Node runtime. Development uses the Node on PATH.
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'runtime', 'win-x64', 'node.exe');
  }
  return process.env.KEYCHAIN_NODE || 'node';
}

function startBackend() {
  const root = backendRoot();
  // Electron injects many process-specific variables. The backend only needs
  // a small, explicit set; inheriting Electron's environment can interfere
  // with the standalone Node runtime (especially on first installed launch).
  const passthrough = [
    'PATH', 'SystemRoot', 'COMSPEC', 'TEMP', 'TMP',
    'USERPROFILE', 'HOMEDRIVE', 'HOMEPATH', 'APPDATA', 'LOCALAPPDATA', 'DB_PATH',
  ];
  const environment = {};
  for (const key of passthrough) {
    if (process.env[key] !== undefined) environment[key] = process.env[key];
  }
  Object.assign(environment, {
    NODE_ENV: app.isPackaged ? 'production' : 'development',
    HOST: '127.0.0.1',
    PORT: String(PORT),
  });

  backendProcess = spawn(backendExecutable(), [path.join(root, 'src', 'server.js')], {
    cwd: root,
    env: environment,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  backendProcess.stdout.on('data', (data) => writeLine(process.stdout, `[backend] ${data}`));
  backendProcess.stderr.on('data', (data) => writeLine(process.stderr, `[backend] ${data}`));

  backendProcess.on('exit', (code) => {
    if (shuttingDown) return;
    writeLine(process.stderr, `[Key-Chain] Backend exited unexpectedly with code ${code}.\n`);
    dialog.showErrorBox(
      'Key-Chain backend stopped',
      'The local backend stopped unexpectedly. Restart Key-Chain and try again.',
    );
  });
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function checkBackend() {
  return new Promise((resolve) => {
    const request = http.get(`${BASE_URL}/api/health`, (response) => {
      let text = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => { text += chunk; });
      response.on('end', () => {
        try {
          resolve(response.statusCode === 200 && JSON.parse(text).status === 'ok');
        } catch {
          resolve(false);
        }
      });
    });
    request.setTimeout(1000, () => request.destroy());
    request.on('error', () => resolve(false));
  });
}

async function waitForBackend() {
  // First launch of an installed copy may be slowed by antivirus scanning of
  // the bundled Node runtime, so allow a full minute for backend readiness.
  for (let attempt = 0; attempt < 600; attempt += 1) {
    if (await checkBackend()) return true;
    await delay(100);
  }
  return false;
}

function api(endpoint, { method = 'GET', body, auth = true } = {}) {
  return new Promise((resolve, reject) => {
    const payload = body === undefined ? null : JSON.stringify(body);
    const headers = {};
    if (payload !== null) {
      headers['content-type'] = 'application/json';
      headers['content-length'] = Buffer.byteLength(payload);
    }
    if (auth && sessionToken) headers.authorization = `Bearer ${sessionToken}`;

    const request = http.request(`${BASE_URL}/api${endpoint}`, { method, headers }, (response) => {
      let text = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => { text += chunk; });
      response.on('end', () => {
        let data = null;
        if (text) {
          try {
            data = JSON.parse(text);
          } catch {
            data = text;
          }
        }
        if (response.statusCode < 200 || response.statusCode >= 300) {
          const error = new Error(data?.error?.message || `Request failed (${response.statusCode}).`);
          error.code = data?.error?.code || 'REQUEST_FAILED';
          reject(error);
          return;
        }
        resolve(data);
      });
    });

    request.setTimeout(10000, () => request.destroy(new Error('Backend request timed out.')));
    request.on('error', reject);
    if (payload !== null) request.write(payload);
    request.end();
  });
}

function ok(data) {
  return { ok: true, data: data === undefined ? null : data };
}

function fail(error) {
  return {
    ok: false,
    error: {
      code: error.code || 'ERROR',
      message: error.message || 'Unexpected error.',
    },
  };
}

function handle(channel, handler) {
  ipcMain.handle(channel, async (_event, payload) => {
    lastActivityAt = Date.now();
    try {
      return ok(await handler(payload || {}));
    } catch (error) {
      return fail(error);
    }
  });
}

async function loadAutoLockSetting() {
  try {
    const settings = await api('/settings');
    autoLockMinutes = settings.autoLockMinutes;
  } catch {
    autoLockMinutes = 5;
  }
}

function setupIpc() {
  handle('auth:status', async () => {
    const status = await api('/auth/status', { auth: Boolean(sessionToken) });
    if (!status.unlocked && sessionToken) sessionToken = null;
    return status;
  });

  handle('auth:setup', async (payload) => {
    const result = await api('/auth/setup', {
      method: 'POST',
      body: { masterPassword: payload.masterPassword },
      auth: false,
    });
    sessionToken = result.token;
    await loadAutoLockSetting();
    // Deliberately do not send the token to the renderer.
    return { status: result.status };
  });

  handle('auth:unlock', async (payload) => {
    const result = await api('/auth/unlock', {
      method: 'POST',
      body: { masterPassword: payload.masterPassword },
      auth: false,
    });
    sessionToken = result.token;
    await loadAutoLockSetting();
    return { status: result.status };
  });

  handle('auth:change-password', async (payload) => {
    const result = await api('/auth/change-master-password', {
      method: 'POST',
      body: {
        currentPassword: payload.currentPassword,
        newMasterPassword: payload.newMasterPassword,
      },
    });
    sessionToken = result.token;
    return { status: result.status };
  });

  handle('auth:lock', async () => {
    const result = await api('/auth/lock', { method: 'POST' });
    sessionToken = null;
    // Let the IPC reply reach the dashboard before it is closed.
    setImmediate(() => showLoginWindow());
    return result;
  });

  handle('credentials:list', () => api('/credentials'));

  handle('credentials:create', (payload) =>
    api('/credentials', {
      method: 'POST',
      body: {
        website: payload.website,
        username: payload.username,
        password: payload.password,
        notes: payload.notes,
      },
    }),
  );

  handle('credentials:update', (payload) => {
    const { id, ...fields } = payload;
    return api(`/credentials/${id}`, { method: 'PUT', body: fields });
  });

  handle('credentials:delete', (payload) => api(`/credentials/${payload.id}`, { method: 'DELETE' }));

  handle('notes:list', () => api('/notes'));

  handle('notes:create', (payload) =>
    api('/notes', {
      method: 'POST',
      body: {
        title: payload.title,
        content: payload.content,
      },
    }),
  );

  handle('notes:update', (payload) => {
    const { id, ...fields } = payload;
    return api(`/notes/${id}`, { method: 'PUT', body: fields });
  });

  handle('notes:delete', (payload) => api(`/notes/${payload.id}`, { method: 'DELETE' }));

  handle('password:generate', (payload) =>
    api('/password/generate', {
      method: 'POST',
      body: {
        length: payload.length,
        uppercase: payload.uppercase,
        lowercase: payload.lowercase,
        numbers: payload.numbers,
        special: payload.special,
      },
    }),
  );

  handle('settings:get', () => api('/settings'));

  handle('settings:update', async (payload) => {
    const settings = await api('/settings', {
      method: 'PUT',
      body: {
        autoLockMinutes: payload.autoLockMinutes,
        theme: payload.theme,
      },
    });
    autoLockMinutes = settings.autoLockMinutes;
    lastActivityAt = Date.now();
    return settings;
  });

  handle('health:get', () => api('/health', { auth: false }));
  handle('app:version', () => app.getVersion());
  handle('window:unlocked', () => {
    showDashboard();
    return true;
  });

  handle('clipboard:write', (payload) => {
    clipboard.writeText(String(payload.text || ''));
    return true;
  });
}

function startAutoLockTimer() {
  setInterval(async () => {
    if (!sessionToken || !autoLockMinutes || autoLocking) return;
    if (Date.now() - lastActivityAt < autoLockMinutes * 60 * 1000) return;

    autoLocking = true;
    try {
      await api('/auth/lock', { method: 'POST' });
      sessionToken = null;
      showLoginWindow();
    } catch (error) {
      writeLine(process.stderr, `[Key-Chain] Auto-lock failed: ${error.message}\n`);
    } finally {
      autoLocking = false;
    }
  }, 1000);
}

function loadView(target, view) {
  const devUrl = process.env.KEYCHAIN_DEV_URL;
  if (devUrl) {
    const url = new URL(devUrl);
    url.searchParams.set('view', view);
    target.loadURL(url.toString());
  } else {
    target.loadFile(path.join(__dirname, '..', 'frontend', 'dist', 'index.html'), {
      query: { view },
    });
  }
}

function windowOptions(width, height, extra = {}) {
  return {
    width,
    height,
    title: 'Key-Chain',
    icon: path.join(__dirname, '..', 'build', 'icon.ico'),
    show: false,
    ...extra,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  };
}

/** Small, fixed login window used whenever the vault is locked. */
function showLoginWindow() {
  if (loginWindow && !loginWindow.isDestroyed()) {
    loginWindow.focus();
    return;
  }

  loginWindow = new BrowserWindow(
    windowOptions(420, 520, {
      resizable: false,
      maximizable: false,
      minimizable: true,
      center: true,
    }),
  );
  loadView(loginWindow, 'login');
  loginWindow.once('ready-to-show', () => loginWindow?.show());
  loginWindow.on('closed', () => {
    loginWindow = null;
  });

  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.close();
    mainWindow = null;
  }
}

/** Full dashboard window used only after a successful unlock. */
function showDashboard() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    mainWindow = new BrowserWindow(
      windowOptions(1280, 820, {
        minWidth: 1000,
        minHeight: 640,
      }),
    );
    loadView(mainWindow, 'dashboard');
    mainWindow.once('ready-to-show', () => mainWindow?.show());
    mainWindow.on('closed', () => {
      mainWindow = null;
    });
  } else {
    mainWindow.show();
  }

  if (loginWindow && !loginWindow.isDestroyed()) {
    loginWindow.close();
    loginWindow = null;
  }
  mainWindow.focus();
}

function initialize() {
  if (!app.requestSingleInstanceLock()) {
    app.quit();
    return;
  }

  app.on('second-instance', () => {
    const target = mainWindow && !mainWindow.isDestroyed() ? mainWindow : loginWindow;
    if (!target || target.isDestroyed()) return;
    if (target.isMinimized()) target.restore();
    target.focus();
  });

  app.whenReady().then(async () => {
    startBackend();
    const ready = await waitForBackend();

    if (!ready) {
      dialog.showErrorBox(
        'Key-Chain cannot start',
        `The local backend did not become ready on ${BASE_URL}. Try restarting Key-Chain.`,
      );
      app.quit();
      return;
    }

    setupIpc();
    startAutoLockTimer();
    showLoginWindow();
  });

  app.on('window-all-closed', () => app.quit());

  app.on('before-quit', () => {
    shuttingDown = true;
    if (backendProcess && !backendProcess.killed) backendProcess.kill();
  });
}

initialize();
