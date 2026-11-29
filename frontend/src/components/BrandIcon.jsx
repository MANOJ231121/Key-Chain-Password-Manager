import {
  siDiscord,
  siDropbox,
  siFacebook,
  siFigma,
  siGithub,
  siGoogle,
  siInstagram,
  siNetflix,
  siNotion,
  siSpotify,
  siVercel,
  siX,
  siApple,
} from 'simple-icons';

const BRANDS = [
  { key: 'github.com', name: 'GitHub', icon: siGithub, useCurrentColor: true },
  { key: 'google.com', name: 'Google', icon: siGoogle },
  { key: 'gmail.com', name: 'Gmail', icon: siGoogle },
  { key: 'apple.com', name: 'Apple', icon: siApple, useCurrentColor: true },
  { key: 'icloud.com', name: 'iCloud', icon: siApple, useCurrentColor: true },
  { key: 'netflix.com', name: 'Netflix', icon: siNetflix },
  { key: 'spotify.com', name: 'Spotify', icon: siSpotify },
  { key: 'figma.com', name: 'Figma', icon: siFigma },
  { key: 'instagram.com', name: 'Instagram', icon: siInstagram },
  { key: 'facebook.com', name: 'Facebook', icon: siFacebook },
  { key: 'discord.com', name: 'Discord', icon: siDiscord },
  { key: 'discord.gg', name: 'Discord', icon: siDiscord },
  { key: 'dropbox.com', name: 'Dropbox', icon: siDropbox },
  { key: 'notion.so', name: 'Notion', icon: siNotion, useCurrentColor: true },
  { key: 'vercel.app', name: 'Vercel', icon: siVercel, useCurrentColor: true },
  { key: 'x.com', name: 'X', icon: siX, useCurrentColor: true },
  { key: 'twitter.com', name: 'X', icon: siX, useCurrentColor: true },
];

const MICROSOFT_DOMAINS = new Set([
  'microsoft.com',
  'outlook.com',
  'live.com',
  'office.com',
  'onedrive.com',
]);

const FALLBACK_COLORS = [
  ['#dbeafe', '#1d4ed8'],
  ['#dcfce7', '#15803d'],
  ['#fae8ff', '#a21caf'],
  ['#ffedd5', '#c2410c'],
  ['#ccfbf1', '#0f766e'],
  ['#fee2e2', '#b91c1c'],
  ['#e0e7ff', '#4338ca'],
];

function cleanDomain(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split(/[/?#]/)[0]
    .split(':')[0];
}

function findBrand(domain) {
  if (!domain) return null;

  return (
    BRANDS.find(({ key }) => domain === key || domain.endsWith(`.${key}`)) || null
  );
}

function fallbackColors(domain) {
  let hash = 0;
  for (let index = 0; index < domain.length; index += 1) {
    hash = (hash * 31 + domain.charCodeAt(index)) >>> 0;
  }
  return FALLBACK_COLORS[hash % FALLBACK_COLORS.length];
}

function MicrosoftMark() {
  return (
    <svg viewBox="0 0 23 23" width="55%" height="55%" aria-hidden="true">
      <path fill="#f25022" d="M1 1h10v10H1z" />
      <path fill="#7fba00" d="M12 1h10v10H12z" />
      <path fill="#00a4ef" d="M1 12h10v10H1z" />
      <path fill="#ffb900" d="M12 12h10v10H12z" />
    </svg>
  );
}

export default function BrandIcon({ website = '', domain = '', size = 36, className = '' }) {
  const host = cleanDomain(domain || website);
  const brand = findBrand(host);
  const tileStyle = {
    width: size,
    height: size,
    minWidth: size,
  };

  if (MICROSOFT_DOMAINS.has(host) || host.endsWith('.outlook.com')) {
    return (
      <span
        className={`flex shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--panel-2)] ${className}`}
        style={tileStyle}
        title="Microsoft"
      >
        <MicrosoftMark />
      </span>
    );
  }

  if (brand) {
    const fill = brand.useCurrentColor ? 'currentColor' : `#${brand.icon.hex}`;

    return (
      <span
        className={`flex shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--panel-2)] text-[var(--text)] ${className}`}
        style={tileStyle}
        title={brand.name}
      >
        <svg
          viewBox="0 0 24 24"
          width="58%"
          height="58%"
          role="img"
          aria-label={brand.name}
          focusable="false"
        >
          <path fill={fill} d={brand.icon.path} />
        </svg>
      </span>
    );
  }

  const [background, color] = fallbackColors(host);
  const initial = (host || '?').charAt(0).toUpperCase();

  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-xl text-sm font-bold ${className}`}
      style={{ ...tileStyle, background, color }}
      title={host || 'Unknown site'}
      aria-hidden="true"
    >
      {initial}
    </span>
  );
}
