# Installation and setup

Back to the [README](README.md).

This file is the complete runbook for two groups:

1. **End users** — install and run the Windows app.
2. **Contributors** — clone the repo, run it in development, test it, and build a new installer.

---

## 1. End-user quick start

### Requirements

- Windows 10/11 x64.
- No MongoDB.
- No database server.
- No separate Node.js installation.

The packaged app includes its own backend runtime at:

```text
runtime\win-x64\node.exe
```

Vault data is stored locally at:

```text
%APPDATA%\key-chain\key-chain.db
```

### Get the installer

Current local artifact:

```text
C:\vs code\Key-Chain\release\Key-Chain-Setup-0.1.0.exe
```

Current SHA-256:

```text
E0A5434CCAAA0B8D19FBAE2E2387D34CB1DB60D828398A4B8ABA8EDC34A067CC
```

Optional verification in PowerShell:

```powershell
Get-FileHash -Algorithm SHA256 'C:\vs code\Key-Chain\release\Key-Chain-Setup-0.1.0.exe'
```

If your clone does not include the installer, build it yourself using the contributor steps below.

### Install

1. Double-click:

   ```text
   Key-Chain-Setup-0.1.0.exe
   ```

2. Choose an install directory when prompted.
3. Keep the default shortcuts if you want Start Menu and Desktop icons.
4. Finish the installer.
5. Launch **Key-Chain** from the Start Menu, Desktop, or installed folder.

The default per-user install location is:

```text
%LOCALAPPDATA%\Programs\Key-Chain
```

The executable is:

```text
%LOCALAPPDATA%\Programs\Key-Chain\Key-Chain.exe
```

### SmartScreen warning

The installer is unsigned because no code-signing certificate was configured. Windows may show:

```text
Windows protected your PC
```

If you trust the build, click:

```text
More info → Run anyway
```

### First run

On a clean first run, the small login window should show:

```text
KEY-CHAIN
Create your vault
```

It has:

- the Key-Chain logo
- a create master password field
- a confirm master password field
- compact show/hide eye toggle
- a **Create vault** button

Master password rules:

- minimum 12 characters
- maximum 128 characters
- no recovery if forgotten

After creating the master password, the full dashboard window opens.

### Normal later launches

After the vault has been created, the small login window shows:

```text
KEY-CHAIN
Unlock your vault
```

Enter the master password you created. Use **Lock vault** or the configured inactivity timer to return to the small login window.

### Where your data lives

Vault database:

```text
%APPDATA%\key-chain\key-chain.db
```

SQLite helper files:

```text
%APPDATA%\key-chain\key-chain.db-wal
%APPDATA%\key-chain\key-chain.db-shm
```

Electron's local app data lives in the same folder.

Do not edit the database manually unless you know what you are doing. Passwords in `credentials` are encrypted, and the master password is never stored.

### Check the database quickly

PowerShell:

```powershell
$db = "$env:APPDATA\key-chain\key-chain.db"
Get-Item -LiteralPath $db | Select-Object FullName, Length, LastWriteTime
```

To quickly open the folder:

1. Press **Win + R**
2. Paste:

   ```text
   %APPDATA%\key-chain
   ```

3. Press **Enter**

To browse tables, install **DB Browser for SQLite** and open `key-chain.db`.

Expected tables:

```text
vault_config
credentials
app_settings
```

After a clean first run, before creating the master password:

```text
vault_config: 0
credentials: 0
app_settings: 0
```

After creating the master password:

```text
vault_config: 1
credentials: 0
app_settings: 0
```

After saving credentials:

```text
vault_config: 1
credentials: 1 or more
app_settings: 0 or more
```

### Update or uninstall

To update:

1. Close Key-Chain.
2. Run the newer installer.
3. Install over the existing directory.
4. Launch Key-Chain and unlock with the same master password.

To uninstall:

1. Close Key-Chain.
2. Open **Settings → Apps → Installed apps**.
3. Select **Key-Chain**.
4. Choose **Uninstall**.

Uninstalling the app removes the program files, but it does not delete the vault database automatically. If you want a clean reset, manually remove the database files from:

```text
%APPDATA%\key-chain
```

Only do this if you are certain you no longer need the vault. There is no password recovery.

---

## 2. Contributor quick start

### Prerequisites

Install these on Windows 10/11 x64:

1. **Git**

   Verify:

   ```powershell
   git --version
   ```

2. **Node.js 24.7.0 or newer**

   Tested with Node v26.13.0. Node 24.7.0+ is required because the backend uses built-in `crypto.argon2`; `node:sqlite` is also required.

   Verify:

   ```powershell
   node -v
   npm -v
   ```

   If `node` is not recognized, close and reopen your terminal after installing Node.

3. **npm**

   Comes with Node.js.

4. **Python 3 with Pillow** — optional

   Only needed if you regenerate Windows icons:

   ```powershell
   npm run build:icon
   ```

   The script is `scripts\make_icon.py` and requires Pillow. Normal users and normal builds do not need Python.

### Clone the repo

```powershell
git clone https://github.com/MANOJ231121/Key-Chain-Password-Manager.git
cd Key-Chain-Password-Manager
```

All commands below assume you are in the repository root.

### Install dependencies

Run these once after cloning:

```powershell
npm install
npm --prefix backend install
npm --prefix frontend install
```

This installs:

- root Electron and electron-builder tooling
- backend Express and dotenv
- frontend React, Vite, Tailwind, and Lucide icons

### Run in developer mode

```powershell
npm run dev
```

This starts:

- Vite on `http://127.0.0.1:5173`
- backend on `http://127.0.0.1:3001`
- Electron pointed at the Vite URL

Expected first-run UI:

```text
KEY-CHAIN
Create your vault
```

Expected small login window content size:

```text
408x458
```

After setup, the dashboard window should open at roughly:

```text
1266x754
```

Stop everything with:

```text
Ctrl+C
```

### Use an isolated development vault

This is recommended so development never touches your real `%APPDATA%` vault:

```powershell
$env:DB_PATH = "$env:TEMP\key-chain-dev.db"
npm run dev
```

To start totally fresh, close the app and remove the isolated files:

```powershell
Remove-Item "$env:TEMP\key-chain-dev.db*" -Force -ErrorAction SilentlyContinue
```

### Run the built frontend without Vite

```powershell
npm run build:ui
npm start
```

`npm start` runs Electron against:

```text
frontend\dist\index.html
```

### Run pieces separately

Backend only:

```powershell
npm run dev:backend
```

Frontend only:

```powershell
npm run dev:ui
```

Electron only, using the built frontend:

```powershell
npm run dev:electron
```

### Check that services are healthy

Backend health:

```powershell
Invoke-RestMethod http://127.0.0.1:3001/api/health
```

Expected status includes:

```text
status: ok
```

Vite:

```powershell
Invoke-WebRequest http://127.0.0.1:5173 -UseBasicParsing
```

Expected status code:

```text
200
```

### Run tests

```powershell
npm test
```

This runs the backend `node:test` suite with 27 tests covering:

- Argon2id and AES-GCM
- setup/unlock/change master password
- credential CRUD
- tamper detection
- password generator
- settings
- login guard

### Initialize the database manually

This is optional. The backend creates the schema automatically, but you can run:

```powershell
npm run init:db
```

### Build a Windows installer

```powershell
npm run dist:win
```

This runs:

1. `npm run build:ui`
2. `electron-builder --win`

Output:

```text
release\Key-Chain-Setup-0.1.0.exe
release\win-unpacked\
```

Build the unpacked directory only:

```powershell
npm run dir:win
```

Regenerate app icons from the official logo:

```powershell
npm run build:icon
```

---

## 3. Configuration reference

Development backend defaults live in:

```text
backend\.env
```

Example:

```text
HOST=127.0.0.1
PORT=3001
# DB_PATH=C:\path\to\isolated-vault.db
NODE_ENV=development
```

| Variable | Where it is read | Default | Purpose |
|---|---|---:|---|
| `HOST` | backend | `127.0.0.1` | Keeps the API bound to loopback only |
| `PORT` | backend | `3001` | Backend HTTP port |
| `KEYCHAIN_PORT` | Electron main | `3001` | Tells Electron which backend port to launch/contact |
| `DB_PATH` | Electron main + backend | `%APPDATA%\key-chain\key-chain.db` | Overrides the SQLite vault file |
| `KEYCHAIN_UI_PORT` | dev script | `5173` | Vite port used by `npm run dev` |
| `NODE_ENV` | backend | `development` in dev, `production` in packaged app | Runtime mode |
| `KEYCHAIN_DEV_URL` | Electron main | set by dev script | Internal Vite URL for development only |

The Electron main process passes a small explicit environment to the packaged backend. It does not inherit arbitrary Electron variables.

If port 5173 is taken:

```powershell
$env:KEYCHAIN_UI_PORT = '5174'
npm run dev
```

If port 3001 is taken:

```powershell
$env:KEYCHAIN_PORT = '3011'
npm run dev
```

---

## 4. Project paths

```text
backend\                         Express API, SQLite, crypto, tests
backend\src\server.js            Backend entry point
backend\.env                     Local dev config; do not commit secrets
backend\.env.example             Template

electron\main.js                 BrowserWindows, backend lifecycle, IPC
electron\preload.js              Restricted window.keychain bridge

frontend\public\logo.png         Official logo used by README/app assets
frontend\src\assets\logo.png     Byte-for-byte logo copy used by the UI
frontend\dist\                   Generated production frontend

build\icon.ico                   Windows app/installer icon
build\icon.png                   Windows icon source image

runtime\win-x64\node.exe         Bundled standard Node runtime
release\Key-Chain-Setup-0.1.0.exe Windows installer artifact
release\win-unpacked\            Unpacked Windows app

scripts\dev.js                   One-command dev mode
scripts\make_icon.py             Regenerates icon.png/icon.ico
```

Do not commit:

```text
node_modules\
frontend\dist\
release\win-unpacked\
backend\.env
*.db
*.db-wal
*.db-shm
```

---

## 5. Troubleshooting

### It says “Unlock your vault” on what should be first run

That means a vault config already exists at the active `DB_PATH`.

Check the default database:

```text
%APPDATA%\key-chain\key-chain.db
```

If it has 0 credentials and you know it is only a test vault, close Key-Chain and remove:

```text
key-chain.db
key-chain.db-wal
key-chain.db-shm
```

Then relaunch the app. It should show **Create your vault**.

If it has credentials, do not delete it unless you are certain. You need the original master password.

### I forgot the master password

There is no recovery. The master password is never stored. If there are no saved credentials and the vault is only a test, resetting the empty database is the practical option.

### `node` or `npm` is not recognized

Install Node.js 24.7.0+, close the terminal, reopen it, and verify:

```powershell
node -v
npm -v
```

### Backend fails because `crypto.argon2` is missing

Your Node version is too old. Use Node 24.7.0 or newer.

### Port 3001 is already in use

Use a different backend port:

```powershell
$env:KEYCHAIN_PORT = '3011'
npm run dev
```

### Vite port 5173 is already in use

Use another UI port:

```powershell
$env:KEYCHAIN_UI_PORT = '5174'
npm run dev
```

### White screen or Electron cache error

Close all Key-Chain/Electron processes, then clear these folders in:

```text
%APPDATA%\key-chain
```

```text
Cache
Code Cache
GPUCache
DawnGraphiteCache
DawnWebGPUCache
GrShaderCache
ShaderCache
Shared Dictionary
```

Then launch again.

### GitHub README logo does not show

Use:

```text
frontend/public/logo.png
```

Do not use:

```text
main/frontend/public/logo.png
```

`main` is the branch name, not a folder inside the repo. GitHub would look for `main/main/frontend/public/logo.png`.

Also avoid `build/icon.png` in the README unless that file is committed to GitHub.

### Installer works but SmartScreen blocks it

The installer is unsigned. Click:

```text
More info → Run anyway
```

For public distribution, sign the installer with an Authenticode certificate.

### App opens but backend health fails

Check whether port 3001 is listening:

```powershell
Get-NetTCPConnection -LocalPort 3001 -State Listen
```

Then test:

```powershell
Invoke-RestMethod http://127.0.0.1:3001/api/health
```

If nothing is listening, close the app and start it again from a terminal:

```powershell
npm run dev
```

### Database changes do not appear in DB Browser

SQLite WAL mode may keep recent changes in the `-wal` file. Keep these files together:

```text
key-chain.db
key-chain.db-wal
key-chain.db-shm
```

Close Key-Chain before copying or inspecting the database.

---

## 6. Historical note

MongoDB was used only during early development. Current releases use SQLite; there is no Mongoose dependency, no MongoDB service to start, and no migration step for end users.
