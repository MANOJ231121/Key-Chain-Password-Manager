# Installation

Back to the [README](README.md).

This file covers installation only: downloading, installing, verifying, updating, uninstalling, and building the installer from source.

---

## Requirements

### End user

- Windows 10/11 x64.
- No MongoDB.
- No database server.
- No separate Node.js installation.

The app includes its own backend runtime at:

```text
runtime\win-x64\node.exe
```

### Contributor / building from source

- Windows 10/11 x64.
- Git.
- Node.js 24.7.0 or newer.
- npm.
- Python 3 with Pillow — optional, only for regenerating icons.

Verify your tools:

```powershell
git --version
node -v
npm -v
```

Node 24.7.0+ is required because the backend uses built-in `crypto.argon2` and `node:sqlite`.

---

## Download the installer

Use the installer named:

```text
Key-Chain-Setup-0.1.0.exe
```

If it is not already available, build it from source using the contributor steps below.

---

## Install on Windows

1. Double-click:

   ```text
   Key-Chain-Setup-0.1.0.exe
   ```

2. If Windows SmartScreen appears, click:

   ```text
   More info → Run anyway
   ```

   The installer is unsigned because no code-signing certificate was configured.

3. Choose an installation directory.
4. Keep the default Start Menu and Desktop shortcuts if desired.
5. Complete the installer.
6. Launch **Key-Chain** from the Start Menu, Desktop, or installed folder.

Default per-user install location:

```text
%LOCALAPPDATA%\Programs\Key-Chain
```

Executable:

```text
%LOCALAPPDATA%\Programs\Key-Chain\Key-Chain.exe
```

---

## What gets installed

After installation, the app folder contains:

```text
Key-Chain.exe
Uninstall Key-Chain.exe
resources\app.asar
resources\backend\
resources\runtime\win-x64\node.exe
resources\elevate.exe
```

The backend dependencies are included under:

```text
resources\backend\node_modules\
```

No MongoDB package or service is included.

---

## Verify the installation

On a clean install, launching Key-Chain should open the small login window showing:

```text
KEY-CHAIN
Create your vault
```

Expected small window content size:

```text
408x458
```

If it shows:

```text
KEY-CHAIN
Unlock your vault
```

then a vault already exists at the active database path. See **Installation troubleshooting** below.

---

## Vault data location

Vault data is stored locally at:

```text
%APPDATA%\key-chain\key-chain.db
```

SQLite helper files:

```text
%APPDATA%\key-chain\key-chain.db-wal
%APPDATA%\key-chain\key-chain.db-shm
```

Open the folder quickly:

1. Press **Win + R**
2. Paste:

   ```text
   %APPDATA%\key-chain
   ```

3. Press **Enter**

Do not delete or edit these files while Key-Chain is running. The database contains encrypted credential fields; the master password is never stored.

---

## Update

1. Close Key-Chain.
2. Run the newer installer.
3. Install over the existing directory.
4. Launch Key-Chain again.

The existing vault database remains in `%APPDATA%\key-chain`.

---

## Uninstall

1. Close Key-Chain.
2. Open:

   ```text
   Settings → Apps → Installed apps
   ```

3. Select **Key-Chain**.
4. Choose **Uninstall**.

Uninstalling removes the program files but does not automatically delete the vault database. To fully remove the vault, delete the files in:

```text
%APPDATA%\key-chain
```

Only do this if you no longer need the vault. There is no recovery if the master password is forgotten.

---

## Contributor: fork, clone, install, and build

### 1. Fork the repository

Open:

```text
https://github.com/MANOJ231121/Key-Chain-Password-Manager
```

Click **Fork**, then create the fork under your own GitHub account.

### 2. Clone your fork

```powershell
git clone https://github.com/<your-username>/Key-Chain-Password-Manager.git
cd Key-Chain-Password-Manager
```

Example:

```powershell
git clone https://github.com/MANOJ231121/Key-Chain-Password-Manager.git
cd Key-Chain-Password-Manager
```

### 3. Install dependencies

```powershell
npm install
npm --prefix backend install
npm --prefix frontend install
```

### 4. Build the Windows installer

```powershell
npm run dist:win
```

Output:

```text
release\Key-Chain-Setup-0.1.0.exe
```

---

## Installation troubleshooting

### SmartScreen blocks the installer

The installer is unsigned. Click:

```text
More info → Run anyway
```

For public distribution, sign the installer with an Authenticode certificate.

### First launch shows “Unlock your vault” instead of “Create your vault”

A vault database already exists at the active path.

Check:

```text
%APPDATA%\key-chain\key-chain.db
```

If it is only a test vault with no saved credentials, close Key-Chain and remove:

```text
key-chain.db
key-chain.db-wal
key-chain.db-shm
```

Then launch Key-Chain again. If it contains real credentials, do not delete it; you need the original master password.

### `node` or `npm` is not recognized

Install Node.js 24.7.0+, close the terminal, reopen it, and verify:

```powershell
node -v
npm -v
```

### Build fails because `crypto.argon2` is missing

Your Node.js version is too old. Install Node 24.7.0 or newer.

### Old test install is still registered

If Windows shows an install from a temporary folder such as:

```text
C:\Users\<you>\AppData\Local\Temp\opencode\...
```

uninstall it from:

```text
Settings → Apps → Installed apps
```

Then run the current installer again.

### Electron cache error during launch

Close all Key-Chain/Electron processes, then remove these folders from:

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

Then launch Key-Chain again.

---

## Historical note

MongoDB was used only during early development. Current releases use SQLite; there is no Mongoose dependency, no MongoDB service to start, and no migration step for end users.
