import { defineConfig } from 'vitepress'

const repo = 'MANOJ231121/Key-Chain-Password-Manager'
const siteUrl = 'https://manoj231121.github.io/Key-Chain-Password-Manager/'

export default defineConfig({
  title: 'Key-Chain Docs',
  description: 'Documentation for Key-Chain, a secure local Windows password manager.',
  siteUrl,
  // Set this to '/Key-Chain-Password-Manager/' when deploying to GitHub Pages.
  // base: '/Key-Chain-Password-Manager/',
  cleanUrls: true,
  lastUpdated: true,

  head: [
    ['link', { rel: 'icon', href: '/logo.png' }],
    ['meta', { name: 'theme-color', content: '#2563eb' }],
    ['meta', { name: 'description', content: 'Key-Chain documentation: installation, setup, user guide, security model, and developer guide.' }],
    ['meta', { property: 'og:title', content: 'Key-Chain Documentation' }],
    ['meta', { property: 'og:description', content: 'Secure passwords, notes, and local-first storage for Windows.' }],
    ['meta', { property: 'og:image', content: '/logo.png' }]
  ],

  themeConfig: {
    logo: '/logo.png',
    search: {
      provider: 'local'
    },
    outline: [2, 3],
    lastUpdatedText: 'Last updated',
    editLink: {
      pattern: `https://github.com/${repo}/edit/main/docs/:path`,
      text: 'Edit this page on GitHub'
    },
    docFooter: {
      prev: 'Previous page',
      next: 'Next page'
    },
    nav: [
      { text: 'Getting Started', link: '/getting-started/installation' },
      { text: 'User Guide', link: '/user-guide/managing-passwords' },
      { text: 'Security', link: '/security' },
      { text: 'Developer Guide', link: '/developer-guide/architecture' },
      { text: 'FAQ', link: '/faq' }
    ],
    sidebar: [
      { text: 'Home', link: '/' },
      {
        text: 'Getting Started',
        items: [
          { text: 'Installation', link: '/getting-started/installation' },
          { text: 'First Setup', link: '/getting-started/first-setup' }
        ]
      },
      {
        text: 'User Guide',
        items: [
          { text: 'Managing Passwords', link: '/user-guide/managing-passwords' },
          { text: 'Password Generator', link: '/user-guide/password-generator' },
          { text: 'Personal Notes', link: '/user-guide/personal-notes' }
        ]
      },
      { text: 'Security', link: '/security' },
      {
        text: 'Developer Guide',
        items: [
          { text: 'Architecture', link: '/developer-guide/architecture' },
          { text: 'Database', link: '/developer-guide/database' },
          { text: 'Contributing', link: '/developer-guide/contributing' }
        ]
      },
      { text: 'FAQ', link: '/faq' }
    ],
    socialLinks: [
      { icon: 'github', link: `https://github.com/${repo}` }
    ],
    footer: {
      message: 'Local-first password management. Built with Electron, React, Express, and SQLite.',
      copyright: 'Copyright © 2026 MANOJ231121'
    }
  }
})
