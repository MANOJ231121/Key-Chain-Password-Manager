# Database

Key-Chain uses one local SQLite database file. There is no MongoDB, cloud database, or database server.

## Location

```text
%APPDATA%\key-chain\key-chain.db
```

Development and tests can override this with `DB_PATH`:

```powershell
$env:DB_PATH = "$env:TEMP\key-chain-dev.db"
npm run dev
```

The schema is created automatically when the backend connects to a new database.

## Tables

### `vault_config`

Stores the wrapped data key and KDF parameters.

| Column group | Contents |
| --- | --- |
| Identity | `id`, `version` |
| KDF | `kdf_algorithm`, `kdf_memory_cost`, `kdf_time_cost`, `kdf_parallelism`, `kdf_key_length`, `kdf_salt` |
| Wrapped key | `wrapped_algorithm`, `wrapped_iv`, `wrapped_ciphertext`, `wrapped_auth_tag` |
| Timestamps | `created_at`, `updated_at` |

The master password is never stored here.

### `vault_recovery`

Stores the second independent wrap of the same data key. The table is created with `CREATE TABLE IF NOT EXISTS`, so existing databases gain it on the next start without a destructive migration.

| Column group | Contents |
| --- | --- |
| Identity | `id`, `version` |
| KDF | `key_algorithm`, `salt` |
| Wrapped key | `wrapped_algorithm`, `wrapped_iv`, `wrapped_ciphertext`, `wrapped_auth_tag` |
| Setup state | `acknowledged` |
| Timestamps | `created_at`, `updated_at` |

The plaintext recovery key is never stored. Legacy vaults without a row here generate one after a successful authenticated unlock.

### `credentials`

Stores readable display fields and encrypted sensitive fields.

| Column group | Contents |
| --- | --- |
| Identity | `id` |
| Readable | `website`, `domain` |
| Encrypted username | `username_iv`, `username_ciphertext`, `username_auth_tag` |
| Encrypted password | `password_iv`, `password_ciphertext`, `password_auth_tag` |
| Encrypted notes | `notes_iv`, `notes_ciphertext`, `notes_auth_tag` |
| Timestamps | `created_at`, `updated_at` |

Indexes exist on `domain` and `updated_at DESC`.

### `notes`

Stores encrypted secure notes.

| Column group | Contents |
| --- | --- |
| Identity | `id` |
| Encrypted title | `title_iv`, `title_ciphertext`, `title_auth_tag` |
| Encrypted content | `content_iv`, `content_ciphertext`, `content_auth_tag` |
| Timestamps | `created_at`, `updated_at` |

An index exists on `updated_at DESC`.

### `app_settings`

Stores local preferences only.

| Column | Contents |
| --- | --- |
| `auto_lock_minutes` | Inactivity timeout in minutes |
| `theme` | `light` or `dark` |
| `created_at`, `updated_at` | Timestamps |

## Encryption columns

Sensitive fields use AES-256-GCM. Every write generates a fresh 12-byte IV. Each field also has an authentication tag and field-specific additional authenticated data.

For credentials:

```text
key-chain:credential:v1:<id>:username
key-chain:credential:v1:<id>:password
key-chain:credential:v1:<id>:notes
```

For notes:

```text
key-chain:note:v1:<id>:title
key-chain:note:v1:<id>:content
```

This prevents ciphertext from one field or record being copied into another without detection. Decryption failures fail closed with `500 DECRYPTION_FAILED`.

## Master password and recovery changes

Changing the master password does not re-encrypt every credential or note. Key-Chain unwraps the existing data key with the old derived key, wraps the same data key with the new derived key, and invalidates old sessions. Existing encrypted records remain decryptable.

Recovery follows the same model: the recovery key wraps the same data key. A successful recovery resets the master password wrapper and invalidates old sessions while leaving credentials and notes untouched. Regenerating a recovery key replaces only the recovery wrapper.

## Backup and recovery

Copy `key-chain.db` while Key-Chain is closed:

```powershell
Copy-Item "$env:APPDATA\key-chain\key-chain.db" "C:\Backups\key-chain.db"
```

Keep the backup, master password, and recovery PDF in separate trusted locations. A database copy alone cannot be unlocked.

<ScreenshotFrame caption="The Settings drawer shows database status in the running app." src="/screenshots/settings-security2.png" />

## Tests

The backend test suite uses isolated SQLite files and covers crypto, Argon2id setup/unlock, credential CRUD, secure note CRUD, tamper detection, generation, settings, and master-password changes:

```bash
npm --prefix backend test
```
