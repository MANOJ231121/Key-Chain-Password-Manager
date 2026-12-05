const { contextBridge, ipcRenderer } = require('electron');

// Only these named channels may cross from the renderer to the main process.
// No Node.js modules, filesystem access or unrestricted ipcRenderer are exposed.
const ALLOWED_CHANNELS = new Set([
  'auth:status',
  'auth:setup',
  'auth:unlock',
  'auth:lock',
  'auth:recover',
  'auth:recovery-regenerate',
  'auth:recovery-acknowledge',
  'auth:change-password',
  'credentials:list',
  'credentials:create',
  'credentials:update',
  'credentials:delete',
  'notes:list',
  'notes:create',
  'notes:update',
  'notes:delete',
  'password:generate',
  'recovery:export-pdf',
  'settings:get',
  'settings:update',
  'health:get',
  'app:version',
  'update:status',
  'update:check',
  'update:install',
  'clipboard:write',
  'window:unlocked',
  'window:state',
  'window:minimize',
  'window:toggle-maximize',
  'window:close',
]);

contextBridge.exposeInMainWorld(
  'keychain',
  Object.freeze({
    invoke(channel, payload) {
      if (!ALLOWED_CHANNELS.has(channel)) {
        return Promise.resolve({
          ok: false,
          error: { code: 'BLOCKED_CHANNEL', message: 'This IPC channel is not allowed.' },
        });
      }
      return ipcRenderer.invoke(channel, payload);
    },

    onAutoLock(callback) {
      if (typeof callback !== 'function') return () => {};
      const listener = () => callback();
      ipcRenderer.on('vault:auto-locked', listener);
      return () => ipcRenderer.removeListener('vault:auto-locked', listener);
    },

    onUpdaterState(callback) {
      if (typeof callback !== 'function') return () => {};
      const listener = (_event, state) => callback(state);
      ipcRenderer.on('update:state', listener);
      return () => ipcRenderer.removeListener('update:state', listener);
    },

    onWindowState(callback) {
      if (typeof callback !== 'function') return () => {};
      const listener = (_event, state) => callback(state);
      ipcRenderer.on('window:state', listener);
      return () => ipcRenderer.removeListener('window:state', listener);
    },
  }),
);
