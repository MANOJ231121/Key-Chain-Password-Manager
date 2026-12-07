const { app, BrowserWindow, Menu, clipboard, dialog, ipcMain } = require('electron');
const { autoUpdater } = require('electron-updater');
const { spawn } = require('node:child_process');
const http = require('node:http');
const path = require('node:path');
const { exportRecoveryPdf, RECOVERY_KEY_PATTERN } = require('./recovery-pdf');

const PORT = Number(process.env.KEYCHAIN_PORT || 3001);
const BASE_URL = `http://127.0.0.1:${PORT}`;
const UPDATE_START_DELAY_MS = 10 * 1000;
const UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000;

let backendProcess = null;
let mainWindow = null;
let loginWindow = null;
let sessionToken = null;
let lastActivityAt = Date.now();
let autoLockMinutes = 5;
let autoLocking = false;
let shuttingDown = false;
let updateCheckInProgress = false;
let updateStartTimer = null;
let updateCheckTimer = null;
let updateState = {
  status: 'idle',
  currentVersion: '',
  availableVersion: null,
  progress: 0,
  message: '',
  error: null,
};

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

function isAuthorizedIpcSender(event) {
  const sender = event?.sender;
  const frame = event?.senderFrame;
  if (!sender || !frame || frame !== sender.mainFrame) return false;

  const senderWindow = BrowserWindow.fromWebContents(sender);
  if (!senderWindow || senderWindow.isDestroyed()) return false;
  if (senderWindow !== loginWindow && senderWindow !== mainWindow) return false;

  const devUrl = process.env.KEYCHAIN_DEV_URL;
  try {
    const frameUrl = new URL(frame.url);
    if (devUrl) {
      return frameUrl.origin === new URL(devUrl).origin;
    }
    const expectedPath = path.resolve(__dirname, '..', 'frontend', 'dist', 'index.html');
    return (
      frameUrl.protocol === 'file:' &&
      path.resolve(decodeURIComponent(frameUrl.pathname.replace(/^\/([A-Za-z]:)/, '$1'))) === expectedPath
    );
  } catch {
    return false;
  }
}

function getWindowState(win) {
  if (!win || win.isDestroyed()) {
    return { minimizable: false, maximizable: false, maximized: false };
  }
  return {
    minimizable: win.isMinimizable(),
    maximizable: win.isMaximizable(),
    maximized: win.isMaximized(),
  };
}

function sendWindowState(win) {
  if (!win || win.isDestroyed() || win.webContents.isDestroyed()) return;
  win.webContents.send('window:state', getWindowState(win));
}

function attachWindowStateEvents(win) {
  const sync = () => sendWindowState(win);
  win.on('maximize', sync);
  win.on('unmaximize', sync);
  win.on('enter-full-screen', sync);
  win.on('leave-full-screen', sync);
}

function handle(channel, handler) {
  ipcMain.handle(channel, async (event, payload) => {
    if (!isAuthorizedIpcSender(event)) {
      return {
        ok: false,
        error: { code: 'UNAUTHORIZED_SENDER', message: 'Unauthorized IPC sender.' },
      };
    }
    lastActivityAt = Date.now();
    try {
      const senderWindow = BrowserWindow.fromWebContents(event.sender);
      return ok(await handler(payload || {}, senderWindow));
    } catch (error) {
      return fail(error);
    }
  });
}

/** Keep raw HTTP headers/stack traces out of the renderer-facing state. */
function shortUpdaterError(error) {
  const raw = String(error?.message || error || 'Unknown updater error.');
  if (raw.includes('Cannot find latest.yml')) {
    return 'The latest GitHub Release is missing latest.yml.';
  }
  if (raw.includes('404')) return 'Update metadata was not found on GitHub Releases.';
  return raw.split('\n')[0].slice(0, 240);
}

/** Send updater state to both windows; the renderer never sees updater internals. */
function sendUpdateState(patch = {}) {
  updateState = {
    ...updateState,
    ...patch,
    currentVersion: patch.currentVersion || updateState.currentVersion || app.getVersion(),
  };

  for (const target of [loginWindow, mainWindow]) {
    if (target && !target.isDestroyed() && !target.webContents.isDestroyed()) {
      target.webContents.send('update:state', updateState);
    }
  }

  writeLine(process.stdout, `[updater] ${updateState.status}: ${updateState.message}\n`);
}

function configureUpdater() {
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.allowDowngrade = false;
  autoUpdater.allowPrerelease = false;
  autoUpdater.logger = {
    info: (message) => writeLine(process.stdout, `[updater] ${message}\n`),
    warn: (message) => writeLine(process.stderr, `[updater] ${message}\n`),
    error: (message) => writeLine(process.stderr, `[updater] ${message}\n`),
    debug: (message) => writeLine(process.stdout, `[updater] ${message}\n`),
  };

  autoUpdater.on('checking-for-update', () => {
    updateCheckInProgress = true;
    sendUpdateState({ status: 'checking', message: 'Checking for updates...', error: null });
  });

  autoUpdater.on('update-available', (info) => {
    sendUpdateState({
      status: 'downloading',
      availableVersion: info?.version || null,
      progress: 0,
      message: `Version ${info?.version || ''} is downloading in the background.`.trim(),
      error: null,
    });
  });

  autoUpdater.on('update-not-available', (info) => {
    sendUpdateState({
      status: 'up-to-date',
      availableVersion: info?.version || null,
      progress: 0,
      message: 'You are on the latest version.',
      error: null,
    });
  });

  autoUpdater.on('download-progress', (progress) => {
    const percent = Math.max(0, Math.min(100, Math.round(progress.percent || 0)));
    sendUpdateState({
      status: 'downloading',
      progress: percent,
      message: `Downloading update ${percent}%`,
      error: null,
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    sendUpdateState({
      status: 'ready',
      availableVersion: info?.version || null,
      progress: 100,
      message: `Version ${info?.version || ''} is ready. It will install when Key-Chain closes.`.trim(),
      error: null,
    });
  });

  autoUpdater.on('error', (error) => {
    sendUpdateState({
      status: 'error',
      message: 'Could not check for updates.',
      error: shortUpdaterError(error),
    });
  });
}

async function checkForUpdates({ manual = false } = {}) {
  if (!app.isPackaged) {
    sendUpdateState({
      status: 'unavailable',
      message: 'Updates are available in the installed application only.',
      error: null,
    });
    return updateState;
  }

  // A completed download must remain visible until it is installed.
  if (updateCheckInProgress || ['downloading', 'ready', 'installing'].includes(updateState.status)) {
    return updateState;
  }

  updateCheckInProgress = true;
  sendUpdateState({ status: 'checking', message: 'Checking for updates...', error: null });

  try {
    const result = await autoUpdater.checkForUpdates();
    const remoteVersion = result?.updateInfo?.version;

    if (
      remoteVersion &&
      remoteVersion === app.getVersion() &&
      !['downloading', 'ready'].includes(updateState.status)
    ) {
      sendUpdateState({ status: 'up-to-date', message: 'You are on the latest version.' });
    }
  } catch (error) {
    sendUpdateState({
      status: 'error',
      message: 'Could not check for updates.',
      error: shortUpdaterError(error),
    });
    if (manual) throw error;
  } finally {
    updateCheckInProgress = false;
  }

  return updateState;
}

async function installUpdate() {
  if (!app.isPackaged) {
    throw new Error('Updates can only be installed from the installed application.');
  }
  if (updateState.status !== 'ready') {
    throw new Error('No downloaded update is ready to install.');
  }

  sendUpdateState({ status: 'installing', message: 'Installing update and restarting...' });

  // Do not leave decrypted vault material in memory across a restart.
  if (sessionToken) {
    try {
      await api('/auth/lock', { method: 'POST' });
    } catch {
      // The backend may already be gone; clearing the in-memory token is enough.
    }
    sessionToken = null;
  }

  shuttingDown = true;
  if (backendProcess && !backendProcess.killed) backendProcess.kill();

  // Give the renderer time to receive the final state before the app is replaced.
  setTimeout(() => autoUpdater.quitAndInstall(false, true), 300);
  return true;
}

function startUpdater() {
  configureUpdater();
  sendUpdateState({
    currentVersion: app.getVersion(),
    status: app.isPackaged ? 'idle' : 'unavailable',
    message: app.isPackaged
      ? 'Updates are checked automatically on startup.'
      : 'Updates are available in the installed application only.',
    error: null,
  });

  if (!app.isPackaged) return;

  updateStartTimer = setTimeout(() => {
    checkForUpdates().catch(() => {});
  }, UPDATE_START_DELAY_MS);

  updateCheckTimer = setInterval(() => {
    checkForUpdates().catch(() => {});
  }, UPDATE_CHECK_INTERVAL_MS);
}

async function loadAutoLockSetting() {
  try {
    const settings = await api('/settings');
    autoLockMinutes = settings.autoLockMinutes;
  } catch {
    autoLockMinutes = 5;
  }
}

/** Narrow validation at the IPC boundary; the backend validates again. */
function assertRecoveryKeyInput(value) {
  if (typeof value !== 'string' || !RECOVERY_KEY_PATTERN.test(value)) {
    const error = new Error('Enter the complete recovery key.');
    error.code = 'INVALID_RECOVERY_KEY';
    throw error;
  }
  return value;
}

function assertMasterPasswordInput(value) {
  if (typeof value !== 'string' || value.length < 12 || value.length > 128) {
    const error = new Error('Master password must be between 12 and 128 characters.');
    error.code = 'INVALID_MASTER_PASSWORD';
    throw error;
  }
  return value;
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
    // Deliberately do not send the token to the renderer. The recovery key is
    // one-time display material and is never kept in main-process memory.
    return {
      status: result.status,
      recoveryKey: result.recoveryKey,
      recoveryAcknowledged: result.recoveryAcknowledged,
    };
  });

  handle('auth:unlock', async (payload) => {
    const result = await api('/auth/unlock', {
      method: 'POST',
      body: { masterPassword: payload.masterPassword },
      auth: false,
    });
    sessionToken = result.token;
    await loadAutoLockSetting();
    return {
      status: result.status,
      recoveryKey: result.recoveryKey,
      recoveryAcknowledged: result.recoveryAcknowledged,
    };
  });

  handle('auth:recover', async (payload) => {
    const result = await api('/auth/recover', {
      method: 'POST',
      body: {
        recoveryKey: assertRecoveryKeyInput(payload.recoveryKey),
        newMasterPassword: assertMasterPasswordInput(payload.newMasterPassword),
      },
      auth: false,
    });
    sessionToken = result.token;
    await loadAutoLockSetting();
    return { status: result.status };
  });

  handle('auth:recovery-regenerate', async () => {
    const result = await api('/auth/recovery/regenerate', { method: 'POST' });
    return { recoveryKey: result.recoveryKey };
  });

  handle('auth:recovery-acknowledge', async () => {
    return api('/auth/recovery/acknowledge', { method: 'POST' });
  });

  handle('recovery:export-pdf', async (payload) => {
    const recoveryKey = assertRecoveryKeyInput(payload.recoveryKey);
    return exportRecoveryPdf(recoveryKey, BrowserWindow.getFocusedWindow());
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
  handle('update:status', () => updateState);
  handle('update:check', async () => {
    await checkForUpdates({ manual: true });
    return updateState;
  });
  handle('update:install', () => installUpdate());
  handle('window:unlocked', () => {
    // Let the IPC reply reach the renderer before its window is replaced.
    setImmediate(() => showDashboard());
    return true;
  });

  handle('window:state', (_payload, win) => getWindowState(win));

  handle('window:minimize', (_payload, win) => {
    if (win && !win.isDestroyed() && win.isMinimizable()) {
      win.minimize();
    }
    return true;
  });

  handle('window:toggle-maximize', (_payload, win) => {
    if (!win || win.isDestroyed() || !win.isMaximizable()) {
      return getWindowState(win);
    }
    if (win.isMaximized()) {
      win.unmaximize();
    } else {
      win.maximize();
    }
    return getWindowState(win);
  });

  handle('window:close', (_payload, win) => {
    if (win && !win.isDestroyed()) {
      win.close();
    }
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
    frame: false,
    autoHideMenuBar: true,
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
    windowOptions(500, 720, {
      resizable: false,
      maximizable: false,
      minimizable: true,
      center: true,
    }),
  );
  attachWindowStateEvents(loginWindow);
  loadView(loginWindow, 'login');
  loginWindow.once('ready-to-show', () => {
    loginWindow?.show();
    sendWindowState(loginWindow);
  });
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
    attachWindowStateEvents(mainWindow);
    loadView(mainWindow, 'dashboard');
    mainWindow.once('ready-to-show', () => {
      mainWindow?.show();
      sendWindowState(mainWindow);
    });
    mainWindow.on('closed', () => {
      mainWindow = null;
    });
  } else {
    mainWindow.show();
    sendWindowState(mainWindow);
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
    Menu.setApplicationMenu(null);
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
    startUpdater();
  });

  app.on('window-all-closed', () => app.quit());

  app.on('before-quit', () => {
    shuttingDown = true;
    if (updateStartTimer) clearTimeout(updateStartTimer);
    if (updateCheckTimer) clearInterval(updateCheckTimer);
    if (backendProcess && !backendProcess.killed) backendProcess.kill();
  });
}

initialize();
