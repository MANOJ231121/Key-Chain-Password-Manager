import { useState } from 'react';
import { Check, Copy, RefreshCw } from 'lucide-react';
import { useVault } from '../context/VaultContext';

const OPTION_LABELS = [
  ['uppercase', 'A–Z'],
  ['lowercase', 'a–z'],
  ['numbers', '0–9'],
  ['special', '!@#'],
];

export default function PasswordGenerator({ onUse, onCopy, onClose }) {
  const { generatePassword } = useVault();
  const [length, setLength] = useState(16);
  const [options, setOptions] = useState({
    uppercase: true,
    lowercase: true,
    numbers: true,
    special: false,
  });
  const [password, setPassword] = useState('');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleGenerate() {
    setBusy(true);
    try {
      setPassword(await generatePassword({ length, ...options }));
      setCopied(false);
    } catch (error) {
      setPassword(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleCopy() {
    if (!password) return;
    await onCopy(password);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Password generator</h3>
        <button
          type="button"
          onClick={onClose}
          className="text-xs text-[var(--muted)] transition hover:text-[var(--accent)]"
        >
          Close
        </button>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between text-xs text-[var(--muted)]">
          <span>Length</span>
          <span className="font-semibold text-[var(--text)]">{length}</span>
        </div>
        <input
          type="range"
          min="8"
          max="64"
          value={length}
          onChange={(event) => setLength(Number(event.target.value))}
          className="mt-2 w-full accent-[var(--accent)]"
        />
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
        {OPTION_LABELS.map(([key, label]) => (
          <label key={key} className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
            <input
              type="checkbox"
              checked={options[key]}
              onChange={(event) => setOptions((prev) => ({ ...prev, [key]: event.target.checked }))}
              className="h-4 w-4 accent-[var(--accent)]"
            />
            {label}
          </label>
        ))}
      </div>

      <button
        type="button"
        onClick={handleGenerate}
        disabled={busy}
        className="kc-btn-secondary mt-4 w-full"
      >
        <RefreshCw size={14} />
        {busy ? 'Generating...' : 'Generate'}
      </button>

      {password && (
        <div className="mt-3 flex items-center gap-2">
          <code className="min-w-0 flex-1 truncate rounded-xl bg-[var(--field)] px-3 py-2 text-xs text-[var(--accent)]">
            {password}
          </code>
          <button
            type="button"
            onClick={handleCopy}
            title="Copy generated password"
            aria-label="Copy generated password"
            className="kc-icon-btn"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
          </button>
          <button type="button" onClick={() => onUse(password)} className="kc-btn-primary px-3">
            Use
          </button>
        </div>
      )}
    </div>
  );
}
