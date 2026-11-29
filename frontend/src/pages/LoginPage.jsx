import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import Logo from '../components/Logo';
import { useVault } from '../context/VaultContext';

export default function LoginPage() {
  const { status, setup, unlock } = useVault();
  const isSetup = status.configured === false;

  const [masterPassword, setMasterPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (masterPassword.length < 12) {
      setError('Use at least 12 characters.');
      return;
    }
    if (isSetup && masterPassword !== confirmPassword) {
      setError('The passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      if (isSetup) await setup(masterPassword);
      else await unlock(masterPassword);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full items-center justify-center px-7 py-8">
      <div className="w-full max-w-[320px]">
        <div className="flex flex-col items-center text-center">
          <Logo size={68} showName={false} />
          <h1 className="mt-4 text-xl font-semibold tracking-[0.2em]">KEY-CHAIN</h1>
          <p className="mt-7 text-sm font-medium text-[var(--accent)]">
            {isSetup ? 'Create your vault' : 'Unlock your vault'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <div className="relative">
            <input
              id="master"
              type={showPassword ? 'text' : 'password'}
              autoComplete={isSetup ? 'new-password' : 'current-password'}
              aria-label={isSetup ? 'Create master password' : 'Master password'}
              value={masterPassword}
              onChange={(event) => setMasterPassword(event.target.value)}
              placeholder={isSetup ? 'Create master password' : 'Master password'}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] px-4 py-3 pr-11 text-sm text-center outline-none transition placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              title={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)] transition hover:text-[var(--accent)]"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {isSetup && (
            <input
              id="confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              aria-label="Confirm master password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Confirm master password"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] px-4 py-3 text-sm text-center outline-none transition placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)]"
            />
          )}

          {error && (
            <p className="rounded-lg border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3 py-2 text-center text-xs text-[var(--danger)]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-[var(--on-accent)] transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            {busy ? 'Please wait...' : isSetup ? 'Create vault' : 'Unlock'}
          </button>
        </form>
      </div>
    </div>
  );
}
