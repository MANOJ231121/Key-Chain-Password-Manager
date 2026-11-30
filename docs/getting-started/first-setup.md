# First Setup

This guide explains what happens the first time you open Key-Chain and how to configure the essentials before saving your first credential.

## 1. Open Key-Chain

Launch Key-Chain from the desktop shortcut or Start menu. A small window appears with the Key-Chain logo, the `KEY-CHAIN` label, and a master password field.

<ScreenshotFrame caption="First launch shows the compact login window." hint="docs/public/screenshots/login-window.png" />

## 2. Create your master password

On a new installation, choose **Create vault** and enter a master password twice.

- The password must be between **12 and 128 characters**.
- Use a long, unique password you do not use anywhere else.
- A passphrase made of several random words is a good choice.

::: danger No password recovery
Your master password is never sent anywhere and is not stored in the vault. If you forget it, the vault cannot be unlocked. The forgot-password feature is not implemented yet.
:::

<ScreenshotFrame caption="Creating the master password." hint="docs/public/screenshots/first-setup-create-password.png" />

## 3. Unlock the vault

Once the vault exists, enter your master password and choose **Unlock**. The small window closes and the full dashboard opens.

Wrong passwords are rejected by AES-GCM authentication. After several failed attempts, unlocks are temporarily limited.

<ScreenshotFrame caption="Unlocking an existing vault." hint="docs/public/screenshots/first-setup-unlock.png" />

## 4. Configure your workspace

Open **Settings** from the dashboard to adjust:

| Setting | Options | Default |
| --- | --- | --- |
| Theme | Light or dark | Light |
| Auto-lock | 1, 5, 15, 30 minutes, or never | 5 minutes |
| Updates | Check now and install available updates | Automatic |
| Master password | Change the master password | — |

<ScreenshotFrame caption="The Settings drawer with theme, auto-lock, and update controls." hint="docs/public/screenshots/settings-panel.png" />

## 5. Add your first credential

Go to the **Passwords** view and use the quick entry form on the left:

1. Enter the website name and URL.
2. Enter the username.
3. Type a password or generate one.
4. Optionally add a note.
5. Save the credential.

See [Managing Passwords](/user-guide/managing-passwords) for the full workflow.

<ScreenshotFrame caption="The dashboard with the credential form and saved-password list." hint="docs/public/screenshots/dashboard-passwords.png" />

## 6. Lock when you are done

Choose **Lock** in the app, or let the inactivity timer lock the vault automatically. Locking removes the decrypted key from memory and returns you to the small login window.

## Back up your vault

Your vault is stored at:

```text
%APPDATA%\key-chain\key-chain.db
```

Copy this file to a trusted backup location while Key-Chain is closed. Keep your master password safe separately; a database backup alone cannot unlock the vault.
