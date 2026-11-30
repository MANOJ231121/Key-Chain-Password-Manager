# Contributing

Thank you for considering contributing to Key-Chain. Contributions to code, tests, documentation, and UI polish are welcome.

## Before you start

- Use a GitHub account.
- Install Git, Node.js 24.7.0 or newer, and npm.
- Read the [Security](/security) page before changing crypto, IPC, or storage code.
- Open an issue first for large features so the approach can be discussed.

## Local setup

```bash
git clone https://github.com/YOUR_USERNAME/Key-Chain-Password-Manager.git
cd Key-Chain-Password-Manager
npm install
npm --prefix backend install
npm --prefix frontend install
npm run dev
```

Use a separate development vault:

```powershell
$env:DB_PATH = "$env:TEMP\key-chain-dev.db"
npm run dev
```

## Branch naming

```bash
git checkout -b feature/your-feature-name
git checkout -b fix/your-bug-name
git checkout -b docs/your-docs-topic
```

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm test` | Run backend tests |
| `npm run build:ui` | Build the React UI |
| `npm run dev` | Run Vite, backend, and Electron in development |
| `npm run dir:win` | Build an unpacked Windows app |
| `npm run dist:win` | Build the Windows installer |
| `npm run docs:dev` | Start the VitePress documentation server |
| `npm run docs:build` | Build the documentation site |

## Making changes

- Follow the existing project structure and naming.
- Keep commits focused and descriptive.
- Avoid unnecessary dependencies.
- Add or update tests for backend changes.
- Never commit real credentials, passwords, tokens, or personal vault files.
- Do not log request bodies containing secrets.

Example commit:

```bash
git add .
git commit -m "feat: add password strength indicator"
```

## Pull requests

1. Push your branch to your fork.
2. Open a pull request against `main`.
3. Describe what changed and why.
4. Link the related issue with `Closes #ISSUE_NUMBER`.
5. Include test results and screenshots where applicable.
6. Confirm that no secrets were committed.

### Evidence guidelines

| Contribution | Suggested evidence |
| --- | --- |
| New UI feature | Screenshots and a short video |
| UI improvement | Before-and-after screenshots |
| Bug fix | Screenshot or video demonstrating the fix |
| Backend change | Test output |
| Documentation | No screenshots required |

See the [screenshot checklist](/SCREENSHOTS) for the documentation image filenames and placeholder locations.

## Security contributions

Report vulnerabilities privately instead of publishing exploit details in a public issue. Do not weaken Electron isolation, expose the session token to the renderer, bypass AES-GCM authentication, or introduce network uploads of vault data.

## Documentation

The documentation site lives in `docs/` and uses VitePress. After editing Markdown:

```bash
npm run docs:dev
npm run docs:build
```

Fix broken links before opening a documentation pull request.
