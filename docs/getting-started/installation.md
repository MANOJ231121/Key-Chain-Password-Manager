# Installation

Key-Chain is a Windows desktop application. The installer bundles the Electron shell, React interface, Express backend, Node runtime, and SQLite storage support, so there is no separate server to configure.

## System requirements

| Requirement | Details |
| --- | --- |
| Operating system | Windows 10 or Windows 11, 64-bit |
| Internet | Needed to download the installer and receive updates |
| Storage | Enough space for the app and your local vault |
| Node.js | Only needed when building from source (24.7.0 or newer) |

## Download the installer

1. Open the [Key-Chain repository](https://github.com/MANOJ231121/Key-Chain-Password-Manager).
2. Go to **Releases**.
3. Download the latest `Key-Chain-Setup-<version>.exe` file.

<ScreenshotFrame caption="The latest release page with the Windows installer." hint="docs/public/screenshots/installation-download.png" />

## Run the installer

1. Locate the downloaded `.exe` file.
2. Double-click it.
3. Choose an installation directory when prompted.
4. Complete the setup wizard.
5. Launch Key-Chain from the desktop shortcut or Start menu.

<ScreenshotFrame caption="The Key-Chain installation wizard." hint="docs/public/screenshots/installation-wizard.png" />

::: tip SmartScreen warning
The current installer is unsigned. Windows SmartScreen may show a warning the first time you run it. This is expected until Authenticode signing is configured. Only download installers from the official GitHub Releases page.
:::

## First launch

After installation, Key-Chain opens a small login window. On a fresh machine you will be asked to create a master password. See [First Setup](/getting-started/first-setup) for the complete flow.

<ScreenshotFrame caption="The compact Key-Chain login window." hint="docs/public/screenshots/login-window.png" />

## Automatic updates

Installed versions check GitHub Releases on startup and every 30 minutes. When a newer version is available, Key-Chain downloads it in the background and installs it when the app closes, or immediately when you choose **Settings → Updates → Install now**.

You only install the app manually once. After version 0.2.0, later releases update themselves. If you are upgrading from version 0.1.0, install version 0.2.0 once because older builds do not include the updater.

## Build from source

Developers can run Key-Chain from source:

```bash
git clone https://github.com/MANOJ231121/Key-Chain-Password-Manager.git
cd Key-Chain-Password-Manager
npm install
npm --prefix backend install
npm --prefix frontend install
npm run dev
```

To use a separate development vault:

```powershell
$env:DB_PATH = "$env:TEMP\key-chain-dev.db"
npm run dev
```

## Troubleshooting

- Make sure you downloaded the `.exe` from the official Releases page.
- Check that your Windows installation is 64-bit.
- For source builds, confirm `node --version` is 24.7.0 or newer.
- If an update fails, continue using the installed version and download the latest installer manually from GitHub Releases.
