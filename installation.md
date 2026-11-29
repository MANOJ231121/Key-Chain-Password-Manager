# Installation and setup

Back to the [README](README.md).

## Requirements

### Running the installed app

- Windows 10/11 x64.
- No database server and no separate Node.js installation are required. The app ships a standard Node runtime for the backend (`runtime\win-x64\LICENSE.node.txt` contains its license notice).
- Vault data is stored in a local SQLite file at `%APPDATA%\key-chain\key-chain.db` (with SQLite WAL sidecar files).

### Development / rebuilding

- Node.js 24.7.0 or newer. Tested with v26.13.0; built-in `crypto.argon2` was added in v24.7.0, and `node:sqlite` is available in the bundled runtime.
- npm.

The app is local/offline: it uses only a local SQLite file, does not rely on any cloud service, and needs no internet access at runtime.

## Install and run

1. Run `release\Key-Chain-Setup-0.1.0.exe` and choose an install directory.
2. Launch **Key-Chain** from the Start menu, desktop shortcut, or installed folder.
3. On first launch, create a master password. There is no recovery if it is forgotten.
4. Unlock with the master password. Use **Lock vault** or the configured inactivity timer to return to the locked state.
5. Your encrypted vault is persisted at `%APPDATA%\key-chain\key-chain.db` (with SQLite WAL sidecar files).

The installer is unsigned (no code-signing certificate was configured), so Windows may show a SmartScreen warning for a locally built installer.

## Configuration

Development backend defaults live in `backend\.env` (copy from `backend\.env.example` if needed):

```text
HOST=127.0.0.1
PORT=3001
# DB_PATH=C:\path\to\isolated-vault.db
```

The server binds to loopback only. The Electron main process uses `KEYCHAIN_PORT` (default `3001`) and forwards `DB_PATH` when set; otherwise the backend uses `%APPDATA%\key-chain\key-chain.db`. The backend child receives a small explicit environment; it does not inherit Electron's internal variables.

To use an isolated vault while developing:

```powershell
$env:DB_PATH = 'C:\Users\<you>\AppData\Local\Temp\key-chain-dev.db'
npm run dev
```

## Developer mode

Start Vite with hot reload and Electron in one command:

```powershell
npm run dev
```

This waits for Vite on `http://127.0.0.1:5173`, then launches Electron with `KEYCHAIN_DEV_URL` pointing at it. The backend is spawned by Electron using the Node on your PATH, so Node 24.7.0+ is required. Press `Ctrl+C` to stop both processes together.

If port 5173 is taken, set `$env:KEYCHAIN_UI_PORT = '5174'` before `npm run dev`.

## Commands

From `C:\vs code\Key-Chain`:

```powershell
npm --prefix backend install    # one-time dependency install
npm --prefix frontend install   # one-time dependency install
npm install                     # one-time Electron/dev tooling install

npm test                        # backend test suite
npm run init:db                 # create the SQLite schema if needed

npm run dev                     # one-command dev mode: Vite + Electron
npm run dev:electron            # Electron only, loading the built frontend
npm run dev:backend             # backend only, with Node --watch
npm run dev:ui                  # Vite dev server only
npm start                       # Electron using the built frontend

npm run build:ui                # production React build
npm run build:icon              # regenerate icon artifacts from the logo
npm run dir:win                 # unpacked Windows app in release/win-unpacked
npm run dist:win                # NSIS installer in release/
```

## Build and developer verification (2026-11-29)

- `npm run dist:win` succeeded with `electron-builder@26.18.0`.
- Installer: `release\Key-Chain-Setup-0.1.0.exe`, **149,920,813 bytes**.
- Silent install (`/S /D=...`) exited `0`; installed resources contain `backend`, `backend/node_modules` (`express`, `dotenv`, no `mongoose`), `runtime/win-x64/node.exe`, `app.asar`, and `elevate.exe`.
- A fresh installed copy launched with a visible **Key-Chain** window and a healthy backend on `127.0.0.1:3001`.
- `npm run dev` with an isolated `DB_PATH` returned Vite HTTP `200` and backend health `environment: "development"` pointing at that SQLite file.

## Historical note

MongoDB was used only during early development. Current releases use SQLite; there is no Mongoose dependency, no MongoDB service to start, and no migration step for end users.
