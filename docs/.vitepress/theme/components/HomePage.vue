<script setup>
const downloadUrl = 'https://github.com/MANOJ231121/Key-Chain-Password-Manager/releases/download/v0.2.0/Key-Chain-Setup-0.2.0.exe'
const releaseUrl = 'https://github.com/MANOJ231121/Key-Chain-Password-Manager/releases/latest'

const features = [
  {
    number: '01',
    title: 'Local by design',
    text: 'One SQLite vault on your PC. No cloud service, no database server, no account.'
  },
  {
    number: '02',
    title: 'Strong encryption',
    text: 'Argon2id protects the master key. AES-256-GCM protects every sensitive field.'
  },
  {
    number: '03',
    title: 'Fast daily use',
    text: 'Search with Ctrl+K, copy in one click, and lock automatically after inactivity.'
  },
  {
    number: '04',
    title: 'Private notes',
    text: 'Store recovery codes and private text with the same field-level encryption.'
  },
  {
    number: '05',
    title: 'Automatic updates',
    text: 'Installed builds download new releases in the background and install on quit.'
  },
  {
    number: '06',
    title: 'Made for Windows',
    text: 'A compact login window and a full dashboard for Windows 10 and 11 x64.'
  }
]
</script>

<template>
  <div class="home-shell">
    <section class="hero">
      <div class="hero__copy">
        <p class="eyebrow">Local-first password manager for Windows</p>
        <h1 class="hero__title">Key-Chain</h1>
        <p class="hero__lead">
          Local — Windows password manager for credentials and private notes,
          encrypted end to end on your own machine.
        </p>
        <p class="hero__philosophy">Store once. Find instantly. Copy easily.</p>

        <div class="download-card">
          <div class="download-card__header">
            <div>
              <p class="download-card__label">Desktop app</p>
              <h2 class="download-card__title">
                <svg class="windows-logo" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
                  <path d="M2.5 4.7 10.3 3.5v7.5H2.5V4.7Zm0 8.6h7.8v7.5L2.5 19.6v-6.3Zm8.9-10 9.1-1.4v9.3h-9.1V3.3Zm0 9.9h9.1v9.3l-9.1-1.4v-7.9Z" />
                </svg>
                Download for Windows
              </h2>
            </div>
            <span class="version-badge">v0.2.0</span>
          </div>

          <p class="download-card__text">
            Direct installer download. No signup, no cloud account, no separate database setup.
          </p>

          <div class="download-card__actions">
            <a class="download-button" :href="downloadUrl" download>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3v11m0 0 4-4m-4 4-4-4M5 19h14" />
              </svg>
              Download .exe
            </a>
            <a class="release-link" :href="releaseUrl" target="_blank" rel="noopener">
              View all releases
            </a>
          </div>

          <div class="download-card__meta">
            <span>Windows 10/11 x64</span>
            <span>Auto-updates included</span>
            <span>Unsigned installer</span>
          </div>
        </div>

        <div class="hero__links">
          <a href="/getting-started/installation">Installation guide</a>
          <a href="/security">Security model</a>
          <a href="/faq">FAQ</a>
        </div>
      </div>

      <div class="hero__visual">
        <div class="logo-orbit">
          <div class="logo-glow"></div>
          <img src="/logo.png" alt="Key-Chain logo" />
        </div>
        <div class="preview-card">
          <img src="/screenshots/latest_release.png" alt="Latest Key-Chain release" />
          <span>Latest release on GitHub</span>
        </div>
      </div>
    </section>

    <section class="feature-section">
      <div class="section-heading">
        <p class="eyebrow">Why Key-Chain</p>
        <h2>Private by default. Practical every day.</h2>
      </div>
      <div class="feature-grid">
        <article v-for="feature in features" :key="feature.number" class="feature-card">
          <span class="feature-card__number">{{ feature.number }}</span>
          <h3>{{ feature.title }}</h3>
          <p>{{ feature.text }}</p>
        </article>
      </div>
    </section>

    <section class="showcase">
      <div class="showcase__copy">
        <p class="eyebrow">Inside the app</p>
        <h2>Everything stays local.</h2>
        <p>
          The dashboard keeps passwords and secure notes in one place while the vault
          remains a single file on your machine.
        </p>
        <a href="/user-guide/managing-passwords">Read the user guide</a>
      </div>
      <div class="showcase__image">
        <img src="/screenshots/password-dashboard.png" alt="Key-Chain password dashboard" />
      </div>
    </section>

    <section class="facts">
      <div><strong>Argon2id</strong><span>Key derivation</span></div>
      <div><strong>AES-256-GCM</strong><span>Field encryption</span></div>
      <div><strong>SQLite</strong><span>Local vault</span></div>
      <div><strong>GitHub Releases</strong><span>Update source</span></div>
    </section>
  </div>
</template>

<style scoped>
.home-shell {
  width: min(1180px, calc(100% - 2.5rem));
  margin: 0 auto;
  padding: 3rem 0 4rem;
}

.eyebrow {
  margin: 0 0 0.75rem;
  color: var(--vp-c-brand-1);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.hero {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(320px, 0.85fr);
  gap: 3rem;
  align-items: center;
  padding: 2rem 0 4rem;
}

.hero__title {
  margin: 0;
  font-size: clamp(3.2rem, 8vw, 5.6rem);
  line-height: 0.95;
  letter-spacing: -0.055em;
  background: linear-gradient(120deg, #0f172a 15%, #2563eb 85%);
  background-clip: text;
  -webkit-background-clip: text;
  color: transparent;
}

.dark .hero__title {
  background: linear-gradient(120deg, #ffffff 10%, #93c5fd 85%);
  background-clip: text;
  -webkit-background-clip: text;
}

.hero__lead {
  max-width: 42rem;
  margin: 1.25rem 0 0.35rem;
  color: var(--vp-c-text-1);
  font-size: clamp(1.05rem, 2vw, 1.35rem);
  line-height: 1.55;
}

.hero__philosophy {
  margin: 0 0 1.75rem;
  color: var(--vp-c-text-3);
  font-size: 0.95rem;
}

.download-card {
  max-width: 34rem;
  padding: 1.4rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 18px;
  background: linear-gradient(145deg, var(--vp-c-bg-soft), var(--vp-c-bg-alt));
  box-shadow: 0 24px 60px rgba(15, 23, 42, 0.1);
}

.dark .download-card {
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.55);
}

.download-card__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.download-card__label {
  margin: 0 0 0.2rem;
  color: var(--vp-c-text-3);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.download-card h2 {
  margin: 0;
  border: 0;
  padding: 0;
  font-size: 1.35rem;
  letter-spacing: -0.02em;
}

.download-card__title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.windows-logo {
  width: 20px;
  height: 20px;
  flex: none;
  color: var(--vp-c-brand-1);
}

.version-badge {
  flex: none;
  padding: 0.3rem 0.6rem;
  border-radius: 999px;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  font-size: 0.75rem;
  font-weight: 700;
}

.download-card__text {
  margin: 0.9rem 0 1.2rem;
  color: var(--vp-c-text-2);
  font-size: 0.9rem;
  line-height: 1.5;
}

.download-card__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.9rem;
}

.download-button {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.75rem 1.1rem;
  border-radius: 10px;
  background: var(--vp-c-brand-1);
  color: #fff;
  font-size: 0.92rem;
  font-weight: 700;
  text-decoration: none;
  transition: transform 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
}

.dark .download-button {
  color: #000;
}

.download-button svg {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.download-button:hover {
  background: var(--vp-c-brand-2);
  box-shadow: 0 12px 26px rgba(37, 99, 235, 0.28);
  transform: translateY(-2px);
}

.release-link {
  color: var(--vp-c-text-2);
  font-size: 0.85rem;
  font-weight: 600;
  text-decoration: none;
}

.release-link:hover {
  color: var(--vp-c-brand-1);
}

.download-card__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
  margin-top: 1.1rem;
}

.download-card__meta span {
  padding: 0.22rem 0.5rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  color: var(--vp-c-text-3);
  font-size: 0.7rem;
}

.hero__links {
  display: flex;
  flex-wrap: wrap;
  gap: 1.2rem;
  margin-top: 1.2rem;
}

.hero__links a {
  color: var(--vp-c-text-2);
  font-size: 0.85rem;
  font-weight: 600;
  text-decoration: none;
}

.hero__links a:hover {
  color: var(--vp-c-brand-1);
}

.hero__visual {
  position: relative;
  min-height: 450px;
  display: grid;
  place-items: center;
}

.logo-orbit {
  position: relative;
  z-index: 2;
  display: grid;
  place-items: center;
  width: 340px;
  height: 340px;
}

.logo-glow {
  position: absolute;
  inset: 20px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(37, 99, 235, 0.2) 0%, transparent 68%);
  filter: blur(12px);
}

.logo-orbit img {
  position: relative;
  width: 310px;
  max-width: none;
  border-radius: 36px;
  filter: drop-shadow(0 28px 44px rgba(15, 23, 42, 0.2));
}

.preview-card {
  position: absolute;
  z-index: 1;
  right: 0;
  bottom: -10px;
  width: min(300px, 70%);
  overflow: hidden;
  padding: 0.6rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 14px;
  background: var(--vp-c-bg-soft);
  box-shadow: 0 20px 50px rgba(15, 23, 42, 0.18);
  opacity: 0.92;
  transform: rotate(-2deg) scale(0.98);
}

.dark .preview-card {
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);
}

.preview-card img {
  display: block;
  width: 100%;
  border-radius: 8px;
}

.preview-card span {
  display: block;
  padding: 0.55rem 0.2rem 0.1rem;
  color: var(--vp-c-text-3);
  font-size: 0.7rem;
  text-align: center;
}

.feature-section {
  padding: 3rem 0;
  border-top: 1px solid var(--vp-c-divider);
}

.section-heading h2,
.showcase h2 {
  margin: 0 0 1.8rem;
  border: 0;
  padding: 0;
  font-size: clamp(1.8rem, 4vw, 2.5rem);
  letter-spacing: -0.035em;
}

.feature-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
}

.feature-card {
  padding: 1.35rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 14px;
  background: var(--vp-c-bg-soft);
  transition: transform 0.2s ease, border-color 0.2s ease;
}

.feature-card:hover {
  border-color: var(--vp-c-brand-1);
  transform: translateY(-4px);
}

.feature-card__number {
  color: var(--vp-c-brand-1);
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.12em;
}

.feature-card h3 {
  margin: 0.7rem 0 0.4rem;
  border: 0;
  padding: 0;
  font-size: 1rem;
}

.feature-card p {
  margin: 0;
  color: var(--vp-c-text-2);
  font-size: 0.86rem;
  line-height: 1.55;
}

.showcase {
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.2fr);
  gap: 2.5rem;
  align-items: center;
  padding: 3rem 0;
  border-top: 1px solid var(--vp-c-divider);
}

.showcase__copy p:not(.eyebrow) {
  color: var(--vp-c-text-2);
  line-height: 1.65;
}

.showcase__copy a {
  display: inline-block;
  margin-top: 0.6rem;
  color: var(--vp-c-brand-1);
  font-weight: 700;
  text-decoration: none;
}

.showcase__image {
  padding: 0.7rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  background: var(--vp-c-bg-soft);
}

.showcase__image img {
  display: block;
  width: 100%;
  border-radius: 10px;
}

.facts {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;
  padding: 2rem 0 0;
  border-top: 1px solid var(--vp-c-divider);
}

.facts div {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.facts strong {
  color: var(--vp-c-text-1);
  font-size: 0.95rem;
}

.facts span {
  color: var(--vp-c-text-3);
  font-size: 0.75rem;
}

@media (max-width: 960px) {
  .hero,
  .showcase {
    grid-template-columns: 1fr;
  }

  .hero__visual {
    min-height: 360px;
  }

  .feature-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .facts {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .home-shell {
    width: min(100% - 1.4rem, 1180px);
    padding-top: 1.5rem;
  }

  .feature-grid,
  .facts {
    grid-template-columns: 1fr;
  }

  .logo-orbit {
    width: 260px;
    height: 260px;
  }

  .logo-orbit img {
    width: 240px;
  }

  .preview-card {
    position: static;
    width: 100%;
    margin-top: 1rem;
    transform: none;
  }
}
</style>
