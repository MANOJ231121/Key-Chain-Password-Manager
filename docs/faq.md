# Frequently Asked Questions

## Where is my vault stored?

At:

```text
%APPDATA%\key-chain\key-chain.db
```

There is no cloud copy. You can override the path for development with the `DB_PATH` environment variable.

## Does Key-Chain need an internet connection?

Not for daily password management. Internet is needed to download the installer, receive automatic updates, and build from source. Your vault works offline.

## Do I need to reinstall the app for every update?

No. After installing version 0.2.0, future releases are downloaded and installed by Key-Chain itself. If you are still on version 0.1.0, install version 0.2.0 once because older builds do not include the updater.

An update installs when the app closes, or immediately when you choose **Settings → Updates → Install now**.

## Can I recover my master password?

Not from the app alone. Every vault has a locally generated recovery key. Choose **Forgot Master Password?** on the login screen, enter that key, and set a new master password. Vault data is preserved. If you have lost both the master password and the recovery key, the vault cannot be recovered. There is no email or cloud reset.

## What happens if I enter the wrong master password?

AES-GCM authentication fails and Key-Chain returns `401 INVALID_MASTER_PASSWORD`. Repeated failures are rate-limited to 5 attempts per 30 seconds.

## Can I change my master password?

Yes. Open **Settings → Security** and use the master password change form. Existing credentials and notes stay decryptable because the data key is rewrapped, and old sessions are invalidated.

## Is the vault encrypted?

Yes. Usernames, passwords, credential notes, secure note titles, and secure note contents are encrypted with AES-256-GCM. The data key is wrapped independently by an Argon2id-derived master key and an HKDF-derived recovery key. Website names and domains remain readable for search and display.

## Why are website names readable?

Readable website and domain fields allow the credential list to render and search quickly without decrypting every record. Sensitive fields remain encrypted.

## Can I use Key-Chain on Mac, Linux, Android, or iOS?

Not currently. The supported platform is Windows 10/11 x64.

## Why does Windows warn about the installer?

The current installer is unsigned. SmartScreen shows a warning until Authenticode signing is configured. Download installers only from the official GitHub Releases page.

## Why does the packaged app include Node.js?

Argon2id is provided by `crypto.argon2`, which is available in the bundled standard Node runtime but not in Electron's embedded Node. The runtime is included in the installer, so end users do not install Node separately.

## How do I back up Key-Chain?

Close the app, then copy `%APPDATA%\key-chain\key-chain.db` to a trusted location. Store the master password separately.

## How do I lock the app manually?

Choose **Lock** in the dashboard. You can also set an auto-lock timeout in **Settings → Security**. The default is 5 minutes.

## How do I report a bug?

Open an issue on the [GitHub repository](https://github.com/MANOJ231121/Key-Chain-Password-Manager/issues). Include your Windows version, Key-Chain version, steps to reproduce, and screenshots when useful. Never include passwords or real vault data.

## Where can I add screenshots?

The Markdown pages already contain screenshot placeholders. See the [screenshot checklist](/SCREENSHOTS) for filenames and replacement examples.
