# Security

Key-Chain is designed around one principle: the vault stays local, and the decrypted key exists only while the vault is unlocked.

## Security model

```text
master password + random 16-byte salt
        │
        ▼
Argon2id (64 MiB, 3 passes, 1 lane, 32-byte output)  →  key encryption key
        │
        ▼
AES-256-GCM(key encryption key, fresh IV, purpose AAD)
        │
        ▼
wrapped 32-byte data key in vault_config
        │
        ▼
data key held only in the local backend session
```

The master password, derived key encryption key, and unwrapped data key are never written to SQLite and are never returned by an API. Wrong passwords fail AES-GCM authentication with `401 INVALID_MASTER_PASSWORD`.

## What is stored in SQLite

| Data | Storage |
| --- | --- |
| Website name and normalized domain | Plain text for display and search |
| Username, password, credential notes | AES-256-GCM ciphertext with per-field IV and auth tag |
| Secure note title and content | AES-256-GCM ciphertext with per-field IV and auth tag |
| Master password | Never stored |
| Data key | Stored only as AES-GCM ciphertext wrapped by the derived key |
| Settings | Auto-lock duration and theme only |

Each encrypted field uses additional authenticated data such as `key-chain:credential:v1:<id>:<field>` or `key-chain:note:v1:<id>:<field>`. This binds ciphertext to its record and field, preventing swapped ciphertext from being accepted.

## Session and process isolation

- The local Express API listens only on `127.0.0.1:3001`.
- A successful setup or unlock creates a random in-memory bearer token.
- The token and decrypted key disappear on lock or restart.
- Electron runs with `contextIsolation: true`, `nodeIntegration: false`, and `sandbox: true`.
- The renderer has no direct Node access and never receives the backend session token.
- All privileged operations pass through a named preload IPC whitelist.
- Clipboard writes happen in the Electron main process.

<ScreenshotFrame caption="Settings shows vault status, auto-lock, theme, and update controls." hint="docs/public/screenshots/settings-security.png" />

## Local API protections

- Unrelated HTTP origins are rejected with HTTP 403.
- Failed unlock attempts are limited to 5 per 30 seconds.
- Credential, note, settings, and password-generation routes require an unlocked vault session.
- Validation errors return a structured `{ error: { code, message } }` response without logging request bodies.

## Auto-lock

Key-Chain locks automatically after 1, 5, 15, or 30 minutes of inactivity, or you can disable the timer with **Never**. The default is 5 minutes. Locking removes the key from memory and returns to the small login window.

## Updates and network access

The updater is the only intentional outbound network feature, and it runs only in installed builds. Development runs do not check for updates.

When an update is available, Key-Chain reads `latest.yml` from GitHub Releases and downloads the installer asset. Vault data is never uploaded. Update state crosses the preload whitelist as plain status information; renderer code never receives updater internals or filesystem access.

## Known limitations

::: warning Review these before trusting Key-Chain with critical data
- There is currently **no password recovery**. If the master password is lost, the vault cannot be unlocked.
- Windows installers are currently **unsigned**, so SmartScreen may warn during manual installation.
- Key-Chain does not provide cloud sync or multi-device access.
- Backups are the user's responsibility; copy the SQLite file while the app is closed.
- The forgot-password feature is deferred and not implemented.
:::

## Reporting a vulnerability

Report security issues privately through the repository's GitHub Security advisory flow or by contacting the maintainer. Do not publish exploit details in a public issue before a fix is available.
