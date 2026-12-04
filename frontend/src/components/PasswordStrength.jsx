import { evaluatePasswordStrength } from '../utils/passwordStrength';

const TONE_STYLES = {
  weak: {
    bar: 'bg-[var(--danger)]',
    text: 'text-[var(--danger)]',
  },
  medium: {
    bar: 'bg-[var(--warning)]',
    text: 'text-[var(--warning)]',
  },
  strong: {
    bar: 'bg-[var(--accent)]',
    text: 'text-[var(--accent)]',
  },
  'very-strong': {
    bar: 'bg-[var(--success)]',
    text: 'text-[var(--success)]',
  },
};

export default function PasswordStrength({ password, minLength = 8 }) {
  const result = evaluatePasswordStrength(password, { minLength });
  if (!result) return null;

  const styles = TONE_STYLES[result.tone];

  return (
    <div className="mt-2" role="status" aria-live="polite">
      <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
        {[1, 2, 3, 4].map((segment) => (
          <span
            key={segment}
            className={`h-1.5 rounded-full transition-colors duration-150 ${
              segment <= result.level ? styles.bar : 'bg-[var(--border)]'
            }`}
          />
        ))}
      </div>

      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] leading-snug">
        <span className={`font-semibold ${styles.text}`}>{result.label}</span>
        <span className="text-[var(--muted)]">{result.suggestion}</span>
      </div>
    </div>
  );
}
