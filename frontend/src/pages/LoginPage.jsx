import { useState } from 'react';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import Logo from '../components/Logo';
import PasswordStrength from '../components/PasswordStrength';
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
    <div className="flex h-full items-center justify-center px-7 py-7">
      <div className="w-full max-w-[320px]">
        <div className="flex flex-col items-center text-center">
          <Logo size={62} showName={false} />
          <h1 className="mt-3 text-xl font-bold tracking-[0.22em]">KEY-CHAIN</h1>
          <span className="mt-5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--accent)]">
            {isSetup ? 'Create your vault' : 'Unlock your vault'}
          </span>
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
            <ShieldCheck size={12} />
            Local. Private. Encrypted.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <div>
            <div className="relative">
              <input
                id="master"
                type={showPassword ? 'text' : 'password'}
                autoComplete={isSetup ? 'new-password' : 'current-password'}
                aria-label={isSetup ? 'Create master password' : 'Master password'}
                value={masterPassword}
                onChange={(event) => setMasterPassword(event.target.value)}
                placeholder={isSetup ? 'Create master password' : 'Master password'}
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
            {isSetup && <PasswordStrength password={masterPassword} minLength={12} />}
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
              className="kc-input"
            />
          )}

          {error && (
            <p className="rounded-lg border border-[var(--danger)]/35 bg-[var(--danger-soft)] px-3 py-2 text-center text-[11px] text-[var(--danger)]">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy} className="kc-btn-primary w-full py-3">
            {busy ? 'Please wait...' : isSetup ? 'Create vault' : 'Unlock'}
          </button>
        </form>
      </div>
    </div>
  );
}
