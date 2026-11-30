# Managing Passwords

The **Passwords** view is the main workspace. A quick entry form sits on the left and your saved credentials are listed on the right.

<ScreenshotFrame caption="The Passwords view with the entry form and credential table." hint="docs/public/screenshots/dashboard-passwords.png" />

## Add a credential

1. Open the **Passwords** view.
2. Fill in the website name and URL.
3. Add the username or email address.
4. Type a password, or open the generator to create one.
5. Add an optional note.
6. Choose **Save**.

Key-Chain normalizes the website into a domain for display and search. Brand logos are bundled locally, so known services show their icon without making network requests. Unknown sites fall back to a colored initials badge.

### Field limits

| Field | Rule |
| --- | --- |
| Website | Required, up to 300 characters |
| Username | Required, up to 320 characters |
| Password | Required, up to 512 characters |
| Notes | Optional, up to 2,000 characters |

<ScreenshotFrame caption="The credential form with the password generator open." hint="docs/public/screenshots/credential-form.png" />

## Find a credential

Use the search box above the credential table. Search matches the website, domain, username, and readable notes metadata. Press **Ctrl+K** (or **Cmd+K**) from anywhere in the dashboard to focus the search field.

The table shows the newest credentials first. Each row includes the site icon, website, username, and action buttons.

## Copy and reveal

- Use the copy button beside a username or password to place it on the clipboard.
- Use the eye icon to reveal or hide a password in the form or table.
- Clipboard writes happen in the Electron main process; the renderer never receives the vault key.

::: tip
After copying a password, clear your clipboard when you are finished, especially on a shared computer.
:::

<ScreenshotFrame caption="Credential actions: reveal, copy username, and copy password." hint="docs/public/screenshots/credential-actions.png" />

## Edit a credential

Select **Edit** on a row, update the fields, and save. Each changed encrypted field gets a fresh IV and authentication tag. The website and domain remain readable so the list can be searched without decrypting every record.

## Delete a credential

Select **Delete** and confirm the prompt. Deletion removes the record from the SQLite vault immediately.

::: warning
Deleted credentials cannot be recovered from Key-Chain. Restore them from a vault backup if you have one.
:::

## Keep the vault safe

- Lock the app when you step away.
- Use a unique master password of at least 12 characters.
- Back up `%APPDATA%\key-chain\key-chain.db` while Key-Chain is closed.
- Let automatic updates install, or check **Settings → Updates** manually.
