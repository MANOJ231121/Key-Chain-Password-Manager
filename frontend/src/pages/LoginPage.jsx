import { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import Logo from '../components/Logo';
import PasswordStrength from '../components/PasswordStrength';
import RecoveryKeySetup from '../components/RecoveryKeySetup';
import RecoveryUnlockForm from '../components/RecoveryUnlockForm';
import TermsAcceptance from '../components/TermsAcceptance';
import { useVault } from '../context/VaultContext';

export default function LoginPage() {
  const { status, setup, unlock, acknowledgeRecoveryKey } = useVault();
  const isSetup = status.configured === false;

  const [view, setView] = useState('password');
  const [masterPassword, setMasterPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [setupBusy, setSetupBusy] = useState(false);
  const [error, setError] = useState('');
  const [recoveryKey, setRecoveryKey] = useState('');
  const [showTerms, setShowTerms] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);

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

    // A new vault must not be created until the terms are accepted.
    if (isSetup) {
      setShowTerms(true);
      return;
    }

    setBusy(true);
    try {
      const result = await unlock(masterPassword);

      if (result.recoveryKey) {
        setRecoveryKey(result.recoveryKey);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function createVault() {
    setBusy(true);
    setError('');
    try {
      const result = await setup(masterPassword);
      setTermsAccepted(true);
      if (result.recoveryKey) {
        setRecoveryKey(result.recoveryKey);
      }
    } catch (err) {
      // Return to the form so the password can be corrected.
      setShowTerms(false);
      setTermsAccepted(false);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleAcknowledge() {
    setSetupBusy(true);
    try {
      await acknowledgeRecoveryKey({ openDashboard: true });
      setRecoveryKey('');
      setShowTerms(false);
      setTermsAccepted(false);
    } finally {
      setSetupBusy(false);
    }
  }

  let content;
  if (view === 'recovery') {
    content = (
      <RecoveryUnlockForm
        onBack={() => {
          setError('');
          setView('password');
        }}
      />
    );
  } else if (showTerms && !termsAccepted) {
    content = (
      <TermsAcceptance
        busy={busy}
        error={error}
        onAccept={createVault}
      />
    );
  } else if (recoveryKey && status.recoverySetupRequired) {
    content = (
      <RecoveryKeySetup
        recoveryKey={recoveryKey}
        busy={setupBusy}
        onContinue={handleAcknowledge}
      />
    );
  } else {
    content = (
      <>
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
          {status.recoverySetupRequired && (
            <p className="rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3 py-2 text-[11px] leading-relaxed text-[var(--accent)]">
              Complete the mandatory recovery setup before opening your vault.
            </p>
          )}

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

        {!isSetup && (
          <button
            type="button"
            onClick={() => {
              setError('');
              setView('recovery');
            }}
            className="mt-4 flex w-full items-center justify-center gap-2 text-xs font-medium text-[var(--accent)] transition hover:text-[var(--accent-hover)]"
          >
            <KeyRound size={14} />
            Forgot Master Password?
          </button>
        )}
      </>
    );
  }

  return (
    <div className="flex h-full overflow-y-auto px-7 py-7">
      <div className="m-auto w-full max-w-[440px]">
        <div className="flex flex-col items-center text-center">
          <Logo size={56} showName={false} />
          <h1 className="mt-3 text-xl font-bold tracking-[0.22em]">KEY-CHAIN</h1>
          <span className="mt-4 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--accent)]">
            {isSetup ? 'Create your vault' : view === 'recovery' ? 'Account recovery' : 'Unlock your vault'}
          </span>
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
            <ShieldCheck size={12} />
            Local. Private. Encrypted.
          </p>
        </div>

        <div className="mt-5">{content}</div>

        {view === 'recovery' && (
          <button
            type="button"
            onClick={() => setView('password')}
            className="mt-4 flex w-full items-center justify-center gap-2 text-[11px] text-[var(--muted)] transition hover:text-[var(--text)]"
          >
            <ArrowLeft size={13} />
            Return to sign in
          </button>
        )}
      </div>
    </div>
  );
}
