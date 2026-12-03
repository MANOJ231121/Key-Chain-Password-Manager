import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound } from 'lucide-react';
import { useVault } from '../context/VaultContext';

export default function RecoveryUnlockForm({ onBack }) {
  const { recover } = useVault();
  const [recoveryKey, setRecoveryKey] = useState('');
  const [newMasterPassword, setNewMasterPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (newMasterPassword.length < 12) {
      setError('Use at least 12 characters for the new master password.');
      return;
    }
    if (newMasterPassword !== confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      await recover(recoveryKey, newMasterPassword);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-[var(--accent-soft)] p-2 text-[var(--accent)]">
          <KeyRound size={18} />
        </div>
        <div>
          <h2 className="text-base font-semibold">Recover your vault</h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
            Enter the recovery key from your saved document, then create a new master password.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <div>
          <label className="kc-label mb-1.5 block" htmlFor="recovery-key">
            Recovery key
          </label>
          <input
            id="recovery-key"
            value={recoveryKey}
            onChange={(event) => setRecoveryKey(event.target.value)}
            placeholder="XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX"
            autoComplete="off"
            spellCheck={false}
            className="kc-input font-mono text-[12px] tracking-[0.06em]"
          />
        </div>

        <div className="relative">
          <input
            type={showPassword ? 'text' : 'password'}
            value={newMasterPassword}
            onChange={(event) => setNewMasterPassword(event.target.value)}
            placeholder="New master password"
            autoComplete="new-password"
            aria-label="New master password"
            className="kc-input has-trailing-button"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            title={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-2 top-1/2 h-8 w-8 -translate-y-1/2 rounded-lg text-[var(--muted)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>

        <input
          type={showPassword ? 'text' : 'password'}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          placeholder="Confirm new master password"
          autoComplete="new-password"
          aria-label="Confirm new master password"
          className="kc-input"
        />

        {error && (
          <p className="rounded-lg border border-[var(--danger)]/35 bg-[var(--danger-soft)] px-3 py-2 text-center text-[11px] text-[var(--danger)]">
            {error}
          </p>
        )}

        <button type="submit" disabled={busy} className="kc-btn-primary w-full py-3">
          {busy ? 'Please wait...' : 'Reset master password'}
        </button>

        <button type="button" onClick={onBack} className="kc-btn-secondary w-full">
          <ArrowLeft size={14} />
          Back to sign in
        </button>
      </form>
    </div>
  );
}
