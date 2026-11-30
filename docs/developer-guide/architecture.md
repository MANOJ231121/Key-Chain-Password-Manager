# Architecture

Key-Chain is an Electron desktop application with three main parts: a React renderer, an Electron main process with a secure preload bridge, and a local Express/SQLite backend.

## Technology stack

| Layer | Technology |
| --- | --- |
| Desktop shell | Electron |
| Renderer | React, Tailwind CSS, Vite |
| Secure bridge | Electron preload + `contextBridge` |
| Local API | Express on `127.0.0.1:3001` |
| Storage | SQLite via `node:sqlite` |
| Cryptography | Argon2id + AES-256-GCM |
| Packaging | electron-builder NSIS installer |
| Updates | `electron-updater` + GitHub Releases |
| Documentation | VitePress |

## Runtime flow

```text
Launch Key-Chain
        │
        ▼
Electron main process
  ├─ starts local Express API
  ├─ creates small login window
  └─ keeps backend session token in memory
        │
        ▼
Preload whitelist (window.keychain)
        │
        ▼
React renderer
  ├─ create vault / unlock
  ├─ credentials, notes, settings, generator
  └─ update status and actions
        │
        ▼
Local backend
  ├─ Argon2id derives key from master password
  ├─ AES-256-GCM encrypts fields
  └─ SQLite vault file on disk
```

The renderer never calls the Express API directly. It invokes named IPC channels through the preload bridge. The Electron main process forwards requests to the local API and keeps the bearer token private.

## Process boundaries

### Electron main process

- Starts and stops the local backend.
- Creates the login and dashboard windows.
- Owns clipboard writes.
- Enforces inactivity lock.
- Handles auto-update lifecycle and broadcasts plain update state.
- Keeps the backend session token in memory.

### Preload bridge

`electron/preload.js` exposes a small `window.keychain` object. Only allowlisted invoke channels and the `update:state` event are available. No Node module, filesystem path, or raw updater object is exposed.

Main IPC groups:

| Group | Channels |
| --- | --- |
| Auth | `auth:status`, `auth:setup`, `auth:unlock`, `auth:change-password`, `auth:lock` |
| Credentials | `credentials:list`, `credentials:create`, `credentials:update`, `credentials:delete` |
| Notes | `notes:list`, `notes:create`, `notes:update`, `notes:delete` |
| Generator | `password:generate` |
| Settings | `settings:get`, `settings:update` |
| App | `health:get`, `app:version`, `window:unlocked`, `clipboard:write` |
| Updates | `update:status`, `update:check`, `update:install` |

### Renderer

`frontend/src/context/VaultContext.jsx` wraps the preload bridge and stores UI state. The login page handles setup and unlock; the dashboard handles credentials, notes, settings, generation, and update status.

### Local backend

The backend is split into configuration, controllers, middleware, routes, security, services, and utilities:

```text
backend/src/
├── config/         environment and SQLite connection/schema
├── controllers/    HTTP request handlers
├── middleware/     origin check, vault session, errors
├── routes/         /api/* routers
├── security/       Argon2id, AES-GCM, session, login guard
├── services/       vault, credential, note, settings logic
├── utils/          validation, URL normalization, encrypted fields
├── app.js          Express app
└── server.js       HTTP listener
```

Packaged builds run the backend with `runtime/win-x64/node.exe`, because Electron's embedded Node does not implement `crypto.argon2`.

## Auto-update design

Installed builds configure `electron-updater` with the GitHub provider from `package.json`. The main process:

- enables background download and install-on-quit,
- disables prereleases and downgrades,
- broadcasts sanitized state to both windows,
- clears the session and stops the backend before `update:install`.

Development runs do not check for updates. See [Publishing an update](https://github.com/MANOJ231121/Key-Chain-Password-Manager#publishing-an-update) for the release workflow.

## API overview

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Backend and SQLite health |
| POST | `/api/auth/setup` | First-run vault creation |
| POST | `/api/auth/unlock` | Unlock with master password |
| POST | `/api/auth/change-master-password` | Rewrap the data key |
| POST | `/api/auth/lock` | Clear the active session |
| GET/POST/PUT/DELETE | `/api/credentials` | Credential CRUD |
| GET/POST/PUT/DELETE | `/api/notes` | Secure note CRUD |
| POST | `/api/password/generate` | Generate a password |
| GET/PUT | `/api/settings` | Read or update settings |
