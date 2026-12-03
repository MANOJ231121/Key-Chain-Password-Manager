# Installation Guide

Thank you for choosing **Key-Chain**, an open-source desktop password manager designed to help you securely manage your passwords locally.

Follow the instructions below to install and run Key-Chain.

## System Requirements

- Operating System: Windows 10/11 x64
- Internet connection: Required for downloading the installer or project dependencies.
- Storage: Sufficient space for application installation.
- Node.js 24.7.0 or newer: Required only for building/running from source.

## Download and Install

### Step 1: Download Key-Chain

1. Visit the Key-Chain GitHub repository:

   ```text
   https://github.com/MANOJ231121/Key-Chain-Password-Manager
   ```

2. Navigate to the **Releases** section.
3. Download the latest Windows installer.
4. Make sure you download the appropriate `.exe` installer.

### Step 2: Install Key-Chain

1. Locate the downloaded installer.
2. Double-click the installer.
3. Follow the installation instructions.
4. Launch Key-Chain after installation.

### Step 3: Start Using Key-Chain

Once installed, open Key-Chain and follow the initial setup instructions.

On first launch, create your master password, then save the generated recovery PDF and confirm the mandatory Secure Your Vault step. The recovery key is the only way to reset a forgotten master password.

You can now start managing your passwords.

## Automatic Updates

Installed versions of Key-Chain check GitHub Releases when the app starts and every 30 minutes while it is open.

You only need to install the desktop app once. After version 0.2.0, future version releases are downloaded and installed by the app itself, so you do not need to download or run another installer manually. If you are still using version 0.1.0, install version 0.2.0 once; older builds were created before automatic updates were added.

When a newer version is available:

1. The update downloads in the background.
2. Settings → Updates shows the status and download progress.
3. The update installs automatically the next time you close Key-Chain.
4. You can also choose **Check now** or **Install now** in Settings → Updates.

An internet connection is needed only for update checks and downloads. Your password vault is still stored locally and is never uploaded.

## Building from Source

Developers who want to run Key-Chain locally can follow these steps.

### Prerequisites

- Node.js 24.7.0 or newer
- npm
- Git

Check your versions:

```bash
git --version
node -v
npm -v
```

### Clone the Repository

```bash
git clone https://github.com/MANOJ231121/Key-Chain-Password-Manager.git
```

### Navigate to the Project

```bash
cd Key-Chain-Password-Manager
```

### Install Dependencies

```bash
npm install
npm --prefix backend install
npm --prefix frontend install
```

### Run the Application

```bash
npm run dev
```

**Note:** This starts Vite, the backend, and Electron in development mode. Press `Ctrl+C` to stop everything.

For a separate development vault, set `DB_PATH` before running:

```powershell
$env:DB_PATH = "$env:TEMP\key-chain-dev.db"
npm run dev
```

## Database

Key-Chain uses SQLite for local data storage.

The vault file is stored at:

```text
%APPDATA%\key-chain\key-chain.db
```

Users do not need to install or configure a separate database server.

## Troubleshooting

If you encounter installation problems:

- Ensure your Windows version is supported.
- Download the latest available release.
- Try reinstalling the application.
- For source builds, make sure Node.js is 24.7.0 or newer.
- Report any installation issues through GitHub Issues.

## Need Help?

If you encounter a problem, open an issue in the GitHub repository:

```text
https://github.com/MANOJ231121/Key-Chain-Password-Manager/issues
```

Thank you for using Key-Chain!
