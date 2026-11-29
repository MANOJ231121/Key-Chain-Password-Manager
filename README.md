# Key-Chain

<p align="center">
  <img src="frontend/public/logo.png" alt="Key-Chain logo" width="350" />
  <br />
  <sub>Official logo: <a href="frontend/public/logo.png">frontend/public/logo.png</a></sub>
</p>

A simple, secure, local Windows password manager. Philosophy: **Store once. Find instantly. Copy easily.**

**Status:** The React UI, Electron shell, secure IPC, SQLite-backed backend, and Windows desktop build are implemented and smoke-tested from a clean install. Setup details are in [installation.md](installation.md); test results are under [Verification performed](#verification-performed-2026-11-29). For Contribution please refer [CONTRIBUTION.md](CONTRIBUTION.md);

## Tech stack

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-20232A?style=for-the-badge&amp;logo=react&amp;logoColor=61DAFB" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&amp;logo=tailwindcss&amp;logoColor=white" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&amp;logo=vite&amp;logoColor=white" />
  <img alt="Electron" src="https://img.shields.io/badge/Electron-2F3243?style=for-the-badge&amp;logo=electron&amp;logoColor=white" />
  <img alt="Express" src="https://img.shields.io/badge/Express-000000?style=for-the-badge&amp;logo=express&amp;logoColor=white" />
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-5FA04E?style=for-the-badge&amp;logo=node.js&amp;logoColor=white" />
  <img alt="SQLite" src="https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&amp;logo=sqlite&amp;logoColor=white" />
  <img alt="Windows" src="https://img.shields.io/badge/Windows-0078D6?style=for-the-badge&amp;logo=windows&amp;logoColor=white" />
</p>

<p align="center">
  <img alt="Argon2id KDF" src="https://img.shields.io/badge/Argon2id-KDF-6C4CF6?style=for-the-badge" />
  <img alt="AES-256-GCM encryption" src="https://img.shields.io/badge/AES--256--GCM-Encryption-D97757?style=for-the-badge" />
</p>

Everything runs locally/offline against a SQLite vault; there is no cloud service or database server.

## Architecture

```mermaid
flowchart TD
    Start([Launch Key-Chain]) --> Main[Electron main process<br/>contextIsolation + sandbox]

    subgraph Desktop
        Login[Small login window<br/>React + Tailwind]
        Config{Vault configured?}
        Setup[Create master password]
        Unlock[Unlock with master password]
        Bridge[Preload bridge<br/>whitelisted IPC only]
        Dashboard[Full dashboard window<br/>search, copy, edit, generate]
        Lock[Lock / inactivity auto-lock]
    end

    subgraph Local backend
        API[Local Express API<br/>127.0.0.1:3001]
        Crypto[Argon2id + AES-256-GCM<br/>in-memory session only]
        DB[(SQLite vault file<br/>encrypted at rest)]
    end

    Main --> Login
    Login --> Config
    Config -- No --> Setup
    Config -- Yes --> Unlock
    Setup --> Bridge
    Unlock --> Bridge
    Bridge --> API
    API --> Crypto
    Crypto --> DB
    Crypto -- authenticated --> Dashboard
    Dashboard -- credential actions --> Bridge
    Dashboard --> Lock
    Lock --> Login
```

The renderer talks only through the preload whitelist; the backend session token stays in the Electron main process.

## Features

- Dedicated small login window showing only the Key-Chain logo, `KEY-CHAIN`, the master password field(s) with a small show/hide toggle, and the unlock/create action. A full dashboard window opens after a successful unlock; locking or auto-lock returns to the small window.
- First-run master password setup, unlock, immediate lock, and inactivity auto-lock (1/5/15/30 minutes or never; default 5 minutes).
- Two-panel dashboard: quick entry on the left, searchable saved credentials on the right.
- Create, edit, delete (with confirmation), reveal/hide, copy username, and copy password.
- `Ctrl+K` / `Cmd+K` focuses the search field.
- Password generator with selectable character sets and an “Use” action.
- Settings drawer: auto-lock duration, dark/light theme, database status, app version.
- Master password change: credentials remain decryptable and old sessions are invalidated.

## Security model

```text
master password + random 16-byte salt
        │
        ▼
Argon2id (64 MiB, 3 passes, 1 lane, 32-byte output)  →  key encryption key (KEK)
        │
        ▼
AES-256-GCM(KEK, fresh IV, purpose AAD)  →  wrapped 32-byte data key in vault_config
        │
        ▼
data key held only in the backend's in-process session, addressed by a random bearer token
```

- The master password, KEK, and unwrapped data key are never written to the SQLite file or returned by an API.
- `vault_config` stores only KDF parameters, salt, wrapped key, IV, auth tag, version, and timestamps.
- AES-GCM tags are verified on unwrap; wrong passwords fail with `401 INVALID_MASTER_PASSWORD`.
- Session tokens and keys disappear on restart or lock.
- Failed unlocks are limited to 5 per 30 seconds; unrelated HTTP origins are rejected with 403.
- Electron uses `contextIsolation: true`, `nodeIntegration: false`, and `sandbox: true`. The renderer has no direct Node access and never receives the backend session token; all privileged calls go through a named IPC whitelist. Clipboard writes happen in the main process.
- The packaged backend runs under the bundled standard Node runtime because Electron's embedded Node does not implement `crypto.argon2`.

## Credential storage

Each credential stores a readable `website` and normalized `domain` for display/search, while `username`, `password`, and optional `notes` are AES-256-GCM ciphertext with their own IV and auth tag. Credentials use random UUID v4 ids. Each field uses AAD `key-chain:credential:v1:<id>:<field>`, so ciphertext cannot be swapped between records or fields. Create/update generates fresh 12-byte IVs; decryption failures fail closed with `500 DECRYPTION_FAILED`.

## Project layout

```text
Key-Chain/
├── backend/
│   ├── scripts/init-db.js              # creates the SQLite schema if needed
│   ├── tests/                          # node:test security + HTTP integration tests
│   └── src/
│       ├── config/                     # environment + SQLite connection/schema
│       ├── controllers/                # health, auth, credential, settings, generator
│       ├── middleware/                 # origin, vault session, 404 + errors
│       ├── routes/                     # /api/* routers
│       ├── security/                   # argon2, aes-gcm, session, login-guard
│       ├── services/                   # vault, credential, settings
│       ├── utils/                      # errors, URL normalization, encrypted-field mapping
│       └── app.js / server.js
├── electron/
│   ├── main.js                         # backend lifecycle, secure IPC, auto-lock
│   └── preload.js                      # restricted window.keychain bridge
├── frontend/
│   ├── public/logo.png                 # official logo
│   ├── src/assets/logo.png             # official logo (byte-for-byte copy)
│   └── src/
│       ├── components/                 # form, table, settings panel, logo
│       ├── context/VaultContext.jsx    # renderer-side IPC calls and state
│       └── pages/                      # LoginPage, DashboardPage
├── runtime/win-x64/node.exe            # bundled standard Node for Argon2id
├── build/                              # Windows app icon and installer icon sources
├── release/                            # packaged Windows artifacts
├── scripts/make_icon.py                # regenerates icon artifacts from the logo
└── package.json                        # root scripts + electron-builder config
```

## API

| Method | Path | Auth | Result |
|---|---|---|---|
| GET | `/api/health` | none | Process + SQLite status (503 if DB not open) |
| POST | `/api/auth/setup` | none | `201 {status, token}`; first launch only |
| POST | `/api/auth/unlock` | none | `200 {status, token}` |
| POST | `/api/auth/change-master-password` | Bearer | `200 {status, token}`; old token invalidated |
| POST | `/api/auth/lock` | Bearer | `200 {status:"locked"}` |
| GET | `/api/auth/status` | optional token | `{configured, unlocked}` |
| GET | `/api/credentials` | Bearer | decrypted credential list, newest first |
| GET | `/api/credentials/:id` | Bearer | one decrypted credential |
| POST | `/api/credentials` | Bearer | `201` created credential |
| PUT | `/api/credentials/:id` | Bearer | `200` updated credential |
| DELETE | `/api/credentials/:id` | Bearer | `204` no content |
| POST | `/api/password/generate` | Bearer | generated password from selected options |
| GET | `/api/settings` | Bearer | `{autoLockMinutes, theme}` |
| PUT | `/api/settings` | Bearer | updated settings |

Master passwords must be 12–128 characters. Validation errors use `{error:{code,message}}`.

## Verification performed (2026-11-29)

**Backend and UI**

- `npm --prefix backend test` → **27/27 passing** against isolated SQLite test files: crypto, Argon2id, auth, encrypted credential CRUD, tamper detection, generator, settings, and master-password-change tests.
- `npm run build:ui` succeeded with Vite (`2179` modules transformed).
- `npm --prefix backend audit` and `npm --prefix frontend audit` → **0 vulnerabilities**.
- Root `npm audit` → **6 moderate advisories in electron-builder dev tooling only**; they are build-time dependencies, not shipped backend/runtime code.

**Fresh-installed app smoke test**

Verified through the Chrome DevTools Protocol against the final Windows build, using an isolated `DB_PATH`:

1. First-run setup screen and master password creation.
2. Credential create, list, and search filtering (`1 matching result(s)`).
3. Reveal password; copy password (Windows clipboard contained `SmokePassword123!`).
4. Password generator produced a 16-character password and applied it to the form.
5. Lock and unlock with the master password.
6. Restart persistence: the credential and configured vault survived an app restart and unlock.
7. Settings showed the SQLite database as `connected`, and theme changes saved.
8. Master password change, immediate lock, and unlock with the new password.
9. Credential edit and delete confirmation.
10. `Ctrl+K` search focus was verified on the earlier UI-identical build; the dashboard UI code remained unchanged.

**Login window verification (fresh installed build)**

- Startup/first run showed a fixed small window (`408x458` content area) containing only the logo, `KEY-CHAIN`, `Create your vault`, the two password fields with a compact show/hide icon, and `Create vault`; no tagline, guidance text, or extra icons.
- Setup opened the full dashboard window (`1266x754` content area); locking returned to the small window showing `Unlock your vault` with a single password field.
- Unlocking again returned to the dashboard.
- The compact show/hide icon toggled the master password field between `password` and `text` without changing the small window size.
- Inactivity auto-lock with a 1-minute setting returned to the small login window after 65 seconds.

**Database hygiene**

- Backend tests use temporary SQLite files that are deleted after each test file.
- Smoke tests used an isolated `DB_PATH`; no production vault at `%APPDATA%\key-chain\key-chain.db` was created or modified by those tests.

**Not verified**

- The 30-second failed-unlock cooldown expiry was not waited out (the cooldown trigger is covered by tests).
- Code-signing/SmartScreen behavior for an unsigned local build is documented in [installation.md](installation.md).
