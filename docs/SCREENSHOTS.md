# Screenshot Checklist

This page is an internal checklist for documentation images. It is linked from [Contributing](/developer-guide/contributing) and is intentionally not shown in the main sidebar.

## How to add a screenshot

1. Capture the screen without real passwords, usernames, emails, or personal vault data.
2. Save a PNG in `docs/public/screenshots/` using one of the filenames below.
3. Replace the matching placeholder component in a Markdown page.

Before:

```md
<ScreenshotFrame caption="The login window." hint="docs/public/screenshots/login-window.png" />
```

After:

```md
<ScreenshotFrame src="/screenshots/login-window.png" caption="The login window." />
```

Images in `docs/public/` are copied as-is into the built site. The URL always starts with `/screenshots/`.

## Recommended image quality

- Use PNG for UI screenshots.
- Use a consistent window size, for example 1600 × 900 for the dashboard.
- Crop tightly around the relevant panel.
- Hide or blur real account data.
- Keep file names lowercase with hyphens.
- Use light mode for general pages and dark mode only when demonstrating theming.

## Planned screenshots

| File | Used on | Shows |
| --- | --- | --- |
| `installation-download.png` | Installation | GitHub Releases download page |
| `installation-wizard.png` | Installation | NSIS setup wizard |
| `login-window.png` | Installation, First Setup | Compact login window |
| `first-setup-create-password.png` | First Setup | Master password creation |
| `first-setup-unlock.png` | First Setup | Unlock form |
| `settings-panel.png` | First Setup | Settings drawer |
| `dashboard-passwords.png` | First Setup, Managing Passwords | Password dashboard |
| `credential-form.png` | Managing Passwords | Credential entry form |
| `credential-actions.png` | Managing Passwords | Copy/reveal/delete actions |
| `password-generator.png` | Password Generator | Generator options |
| `password-generator-result.png` | Password Generator | Generated password actions |
| `secure-notes.png` | Personal Notes | Secure notes view |
| `secure-notes-actions.png` | Personal Notes | Note search and copy actions |
| `settings-security.png` | Security | Security-related settings |
| `settings-database.png` | Database | Database status in Settings |

## Optional future images

| File | Idea |
| --- | --- |
| `dark-mode.png` | Dashboard in dark theme |
| `update-ready.png` | Update-ready badge in the sidebar |
| `update-progress.png` | Settings update progress |
| `auto-lock-settings.png` | Auto-lock selector |
| `master-password-change.png` | Master password change form |

## Verification

After adding images, run:

```bash
npm run docs:dev
npm run docs:build
```

Check each page in the browser and make sure no screenshot is stretched or shows private data.
