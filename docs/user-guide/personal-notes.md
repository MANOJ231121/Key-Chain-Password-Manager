# Personal Notes

Use **Secure notes** for information that does not fit the credential form: recovery codes, software license keys, private URLs, Wi-Fi details, or other short text you want to keep encrypted with the vault.

<ScreenshotFrame caption="The Secure notes view with a note list and editor." hint="docs/public/screenshots/secure-notes.png" />

## Create a note

1. Open **Secure notes** from the sidebar.
2. Enter a title.
3. Write the note content.
4. Choose **Save**.

| Field | Rule |
| --- | --- |
| Title | Required, up to 120 characters |
| Content | Optional, up to 10,000 characters |

Both the title and the content are encrypted with AES-256-GCM before they are written to SQLite.

## Search and copy

The search box filters notes by their decrypted title and content while the vault is unlocked. Use the copy button on a note to copy its content to the clipboard.

<ScreenshotFrame caption="Searching and copying a secure note." hint="docs/public/screenshots/secure-notes-actions.png" />

## Edit and delete

Choose **Edit** to change a note, then save. Choose **Delete** and confirm to remove it. Edits generate fresh IVs and authentication tags, so old ciphertext is not reused.

::: warning
Deleting a note is permanent unless you restore the vault from a backup.
:::

## What notes are best for?

Good candidates:

- Backup or recovery codes
- License keys
- Secure question answers
- Wi-Fi passwords
- Short instructions for family members

Avoid storing extremely large documents here. Notes are limited to 10,000 characters and are intended for quick, private text.

## Security details

Notes use the same data key as credentials. Each field has its own IV and authentication tag, with field-specific additional authenticated data. This prevents ciphertext from being moved between notes or between a note and a credential without detection. See [Security](/security) for the full model.
