import { useState } from 'react';
import { AlertTriangle, Copy, Download, ShieldAlert } from 'lucide-react';
import { useVault } from '../context/VaultContext';

function RecoveryGroups({ value }) {
  const groups = value.split('-');

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Recovery key">
      {groups.map((group, index) => (
        <div
          key={`${group}-${index}`}
          className="rounded-xl border border-[var(--border)] bg-[var(--panel)] px-2 py-3 text-center font-mono text-[13px] font-semibold tracking-[0.12em] text-[var(--text)]"
        >
          {group}
        </div>
      ))}
    </div>
  );
}

export default function RecoveryKeySetup({
  recoveryKey,
  title = 'Secure Your Vault',
  description = 'Your recovery key is your backup access to Key-Chain. If you forget your master password, this key will help you regain access to your vault.',
  continueLabel = 'Continue to dashboard',
  busy = false,
  onContinue,
}) {
  const { copyText, exportRecoveryPdf, showNotice } = useVault();
  const [saved, setSaved] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [copying, setCopying] = useState(false);
  const [error, setError] = useState('');

  const canContinue = saved && confirmed && !busy && !exporting;

  async function handleCopy() {
    setError('');
    setCopying(true);
    try {
      await copyText(recoveryKey);
      showNotice('Recovery key copied. Store it securely.');
    } catch (err) {
      setError(err.message);
    } finally {
      setCopying(false);
    }
  }

  async function handleDownload() {
    setError('');
    setExporting(true);
    try {
      const result = await exportRecoveryPdf(recoveryKey);
      if (result?.saved) {
        setSaved(true);
        showNotice('Recovery key PDF saved.');
      } else {
        setError('Choose a location and save the recovery PDF before continuing.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setExporting(false);
    }
  }

  async function handleContinue() {
    if (!canContinue) return;
    setError('');
    try {
      await onContinue();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] p-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-xl bg-[var(--accent-soft)] p-2 text-[var(--accent)]">
            <ShieldAlert size={18} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[var(--text)]">{title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">{description}</p>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--field)] p-4">
          <p className="kc-label mb-3">Recovery key</p>
          <RecoveryGroups value={recoveryKey} />
          <p className="mt-3 text-[11px] leading-relaxed text-[var(--muted)]">
            This key is shown only once. It is not stored in plaintext. Download the PDF and keep it somewhere
            safe, separate from this device.
          </p>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={handleCopy}
            disabled={copying || busy}
            className="kc-btn-secondary flex-1"
          >
            <Copy size={14} />
            {copying ? 'Copying...' : 'Copy key'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={exporting || busy}
            className="kc-btn-primary flex-1"
          >
            <Download size={14} />
            {exporting ? 'Saving PDF...' : 'Download Recovery Key'}
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-[var(--danger)]/25 bg-[var(--danger-soft)] px-3 py-3 text-[11px] leading-relaxed text-[var(--danger)]">
          <div className="flex items-start gap-2">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" />
            <p>
              Anyone with this key may be able to access your vault. Losing both your master password and
              recovery key means your vault cannot be recovered.
            </p>
          </div>
        </div>

        <label className="mt-4 flex items-start gap-3 text-xs text-[var(--text)]">
          <input
            type="checkbox"
            checked={confirmed}
            disabled={!saved}
            onChange={(event) => setConfirmed(event.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
          />
          <span className={!saved ? 'text-[var(--faint)]' : ''}>
            I have downloaded and securely stored my recovery key.
          </span>
        </label>

        {!saved && (
          <p className="mt-2 text-[11px] text-[var(--muted)]">
            Save the recovery PDF before continuing.
          </p>
        )}

        {error && (
          <p className="mt-3 rounded-lg border border-[var(--danger)]/35 bg-[var(--danger-soft)] px-3 py-2 text-[11px] text-[var(--danger)]">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={handleContinue}
          disabled={!canContinue}
          className="kc-btn-primary mt-4 w-full py-3"
        >
          {busy ? 'Please wait...' : continueLabel}
        </button>
      </div>
    </div>
  );
}
