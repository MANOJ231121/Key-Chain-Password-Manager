import { defineConfig } from 'vitepress'

const repo = 'MANOJ231121/Key-Chain-Password-Manager'
const siteUrl = 'https://key-chain-password-manager.pages.dev/'

export default defineConfig({
  title: 'Key-Chain Docs',
  description: 'Documentation for Key-Chain, a secure local Windows password manager.',
  siteUrl,
  cleanUrls: true,
  appearance: {
    initialValue: 'light'
  },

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
    docFooter: {
      prev: 'Previous page',
      next: 'Next page'
    },
    nav: [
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
      { text: 'FAQ', link: '/faq' },
      { component: 'GitHubStars' }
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
  }
})
