---
layout: home

hero:
  name: "Key-Chain"
  text: "Secure passwords. Stored locally."
  tagline: A local-first Windows password manager for credentials and private notes, encrypted end to end on your own machine.
  image:
    src: /logo.png
    alt: Key-Chain logo
  actions:
    - theme: brand
      text: Get Started
      link: /getting-started/installation
    - theme: alt
      text: Explore the User Guide
      link: /user-guide/managing-passwords

features:
  - icon: 🔐
    title: Local by design
    details: Your vault is a SQLite file on your PC. There is no cloud account, database server, or separate Node.js setup for end users.
  - icon: 🧠
    title: Strong key protection
    details: Argon2id derives a key from your master password; AES-256-GCM protects the data key and every encrypted field.
  - icon: ⚡
    title: Fast daily use
    details: Search with Ctrl+K, copy credentials in one click, reveal passwords when needed, and let the app lock itself after inactivity.
  - icon: 📝
    title: Secure notes
    details: Keep private notes alongside your credentials. Titles and content use the same field-level encryption as passwords.
  - icon: 🔄
    title: Automatic updates
    details: Installed builds check GitHub Releases, download in the background, and install on app quit. No manual reinstall for each release.
  - icon: 🪟
    title: Made for Windows
    details: A compact login window, a full dashboard, and an NSIS installer for Windows 10/11 x64.
---
