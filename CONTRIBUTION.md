# Contributing to Key-Chain

First of all, thank you for considering contributing to **Key-Chain**!

Key-Chain is an open-source desktop password manager, and contributions from the community are welcome.

Whether you are fixing bugs, improving the interface, adding features, or updating documentation, every contribution matters.

## Getting Started

Before contributing, make sure you have:

- Git installed.
- Node.js installed.
- npm installed.
- A GitHub account.

## How to Contribute

### 1. Find an Issue

- Browse the existing GitHub Issues.
- Look for issues labelled `good first issue` if you are a beginner.
- Issues labelled `help wanted` are also open for contributions.
- If you have a new idea, open an issue and discuss it before starting development.

### 2. Fork the Repository

Fork the Key-Chain repository to your GitHub account.

### 3. Clone Your Fork

```bash
git clone https://github.com/YOUR_USERNAME/Key-Chain.git
```

Navigate into the project:

```bash
cd Key-Chain
```

### 4. Create a New Branch

Create a separate branch for your contribution.

```bash
git checkout -b feature/your-feature-name
```

For bug fixes:

```bash
git checkout -b fix/your-bug-name
```

### 5. Install Dependencies

```bash
npm install
```

### 6. Make Your Changes

- Follow the existing project structure.
- Keep your code clean and readable.
- Avoid unnecessary changes.
- Test your implementation before submitting a PR.

### 7. Commit Your Changes

Use clear and descriptive commit messages.

Example:

```bash
git add .
git commit -m "feat: add password strength indicator"
```

### 8. Push Your Changes

```bash
git push origin feature/your-feature-name
```

### 9. Create a Pull Request

- Open your fork on GitHub.
- Click **Compare & pull request**.
- Provide a clear description of your changes.
- Link the related issue using `Closes #ISSUE_NUMBER`.
- Complete the Pull Request template.

## Screenshots and Video Requirements

Visual evidence is important for reviewing contributions.

Please follow these requirements:

| Contribution Type | Required Evidence |
|---|---|
| New UI feature | Screenshots and video demonstration |
| UI improvement | Before-and-after screenshots |
| Bug fix | Screenshot or video demonstrating the fix |
| Backend changes | Relevant test results |
| Documentation | No screenshots required |

Please attach screenshots and videos directly to your Pull Request description when applicable.

## Code Guidelines

- Follow the existing coding style.
- Write readable and maintainable code.
- Avoid introducing unnecessary dependencies.
- Test your changes before submitting a PR.
- Do not commit sensitive information, credentials, API keys, or passwords.

## Security Guidelines

Since Key-Chain is a password manager, security is a priority.

- Never expose passwords or sensitive user information in logs.
- Do not introduce insecure password storage practices.
- Do not commit credentials or secrets.
- Report security vulnerabilities privately rather than publishing sensitive exploit details in public issues.

## Pull Request Guidelines

Before submitting your PR, ensure:

- [ ] Your code works as expected.
- [ ] You have tested your changes.
- [ ] Your PR references the relevant issue.
- [ ] Screenshots or videos are attached where applicable.
- [ ] You have followed the project's coding conventions.
- [ ] No sensitive information has been committed.

## Need Help?

If you are unsure about something, feel free to comment on the relevant GitHub issue.

We appreciate every contribution to Key-Chain!

Thank you for helping make Key-Chain better.
