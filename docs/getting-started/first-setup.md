# First Setup

This guide explains what happens the first time you open Key-Chain and how to configure the essentials before saving your first credential.

## 1. Open Key-Chain

Launch Key-Chain from the desktop shortcut or Start menu. A small window appears with the Key-Chain logo, the `KEY-CHAIN` label, and a master password field.

<ScreenshotFrame caption="First launch shows the compact login window." src="/screenshots/first-setup-unlock.png" />

## 2. Create your master password

On a new installation, choose **Create vault** and enter a master password twice.

- The password must be between **12 and 128 characters**.
- Use a long, unique password you do not use anywhere else.
- A passphrase made of several random words is a good choice.

After you choose **Create vault**, review and accept the **Terms & Conditions**. The vault is not created until you accept them.

::: warning Store the recovery key
Your master password is never sent anywhere and is not stored in the vault. A randomly generated recovery key is created with the vault and shown once. Keep it safe; it is the only way to reset a forgotten master password.
:::

## 3. Secure Your Vault

After creating the master password, the mandatory **Secure Your Vault** step appears.

1. Read the explanation of the recovery key.
2. Choose **Download Recovery Key** and save the PDF outside the application and database folders.
3. Check **I have downloaded and securely stored my recovery key**.
4. Choose **Continue**.

The **Continue** button stays disabled until the PDF has been saved and the confirmation checkbox is checked. This step cannot be skipped.

## 4. Unlock the vault

Once the vault exists, enter your master password and choose **Unlock**. The small window closes and the full dashboard opens.

Wrong passwords are rejected by AES-GCM authentication. After several failed attempts, unlocks are temporarily limited.

<ScreenshotFrame caption="Unlocking an existing vault." src="/screenshots/first-setup-unlock.png" />

## 5. Configure your workspace

Open **Settings** from the dashboard to adjust:

| Setting | Options | Default |
| --- | --- | --- |
| Theme | Light or dark | Light |
| Auto-lock | 1, 5, 15, 30 minutes, or never | 5 minutes |
| Updates | Check now and install available updates | Automatic |
| Master password | Change the master password | — |

<ScreenshotFrame caption="The Settings drawer with theme, auto-lock, and update controls." src="/screenshots/settings-security1.png" />

## 6. Add your first credential

Go to the **Passwords** view and use the quick entry form on the left:

1. Enter the website name and URL.
2. Enter the username.
3. Type a password or generate one.
4. Optionally add a note.
5. Save the credential.

See [Managing Passwords](/user-guide/managing-passwords) for the full workflow.

<ScreenshotFrame caption="The dashboard with the credential form and saved-password list." src="/screenshots/password-dashboard.png" />

## 7. Lock when you are done

Choose **Lock** in the app, or let the inactivity timer lock the vault automatically. Locking removes the decrypted key from memory and returns you to the small login window.

## Back up your vault

Your vault is stored at:

```text
%APPDATA%\key-chain\key-chain.db
```

Copy this file to a trusted backup location while Key-Chain is closed. Keep your master password and recovery PDF safe separately; a database backup alone cannot unlock the vault.
