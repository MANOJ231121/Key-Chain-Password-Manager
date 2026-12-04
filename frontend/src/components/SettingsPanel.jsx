import { useEffect, useState } from 'react';
import { Check, Database, Download, Lock, LogOut, Moon, RefreshCw, Sun, X } from 'lucide-react';
import PasswordStrength from './PasswordStrength';
import { AlertTriangle, Check, Database, Download, KeyRound, Lock, LogOut, Moon, RefreshCw, Sun, X } from 'lucide-react';
import RecoveryKeySetup from './RecoveryKeySetup';
import { useVault } from '../context/VaultContext';

export default function SettingsPanel({ onClose }) {
  const {
    settings,
    updateSettings,
    changePassword,
    lock,
    refreshHealth,
    health,
    version,
    update,
    checkForUpdates,
    installUpdate,
    status,
    regenerateRecoveryKey,
    acknowledgeRecoveryKey,
    showNotice,
  } = useVault();

  const [autoLockMinutes, setAutoLockMinutes] = useState(String(settings.autoLockMinutes));
  const [theme, setTheme] = useState(settings.theme || 'light');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [updateBusy, setUpdateBusy] = useState(false);
  const [recoveryKey, setRecoveryKey] = useState('');
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [recoveryError, setRecoveryError] = useState('');

  useEffect(() => {
    refreshHealth().catch(() => {});
  }, [refreshHealth]);

  async function handleSaveSettings() {
    try {
      await updateSettings({ autoLockMinutes: Number(autoLockMinutes), theme });
    } catch (error) {
      showNotice(error.message);
    }
  }

  async function handleChangePassword() {
    if (newPassword.length < 12) {
      showNotice('New master password must be at least 12 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      showNotice('The new passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      showNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRegenerateRecovery() {
    setRecoveryError('');
    setRecoveryBusy(true);
    try {
      const result = await regenerateRecoveryKey();
      setRecoveryKey(result.recoveryKey);
      showNotice('New recovery key generated. Save it before confirming.');
    } catch (error) {
      setRecoveryError(error.message);
    } finally {
      setRecoveryBusy(false);
    }
  }

  async function handleAcknowledgeRecovery() {
    await acknowledgeRecoveryKey();
    setRecoveryKey('');
    showNotice('Recovery key saved and confirmed.');
  }

  async function handleLock() {
    try {
      await lock();
      onClose();
    } catch (error) {
      showNotice(error.message);
    }
  }

  async function handleCheckUpdate() {
    setUpdateBusy(true);
    try {
      await checkForUpdates();
    } catch (error) {
      showNotice(error.message);
    } finally {
      setUpdateBusy(false);
    }
  }

  async function handleInstallUpdate() {
    setUpdateBusy(true);
    try {
      await installUpdate();
    } catch (error) {
      showNotice(error.message);
      setUpdateBusy(false);
    }
  }

  const dbStatus = health?.database?.status || 'checking';
  const updateLabels = {
    idle: 'Idle',
    checking: 'Checking',
    downloading: 'Downloading',
    ready: 'Ready',
    'up-to-date': 'Current',
    unavailable: 'Installed builds only',
    installing: 'Installing',
    error: 'Error',
  };
  const updateLabel = updateLabels[update.status] || 'Idle';
  const updateWorking =
    updateBusy || ['checking', 'downloading', 'installing'].includes(update.status);
  const updateTone =
    update.status === 'ready' || update.status === 'up-to-date'
      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
      : update.status === 'error'
        ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
        : 'bg-[var(--panel-2)] text-[var(--muted)]';

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/45 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside className="flex h-full w-[390px] max-w-full flex-col border-l border-[var(--border)] bg-[var(--panel)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold">Settings</h2>
            <p className="text-xs text-[var(--muted)]">Vault preferences and security</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="kc-icon-btn"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              Vault
            </h3>
            <label className="kc-label mt-3 block" htmlFor="auto-lock">
              Lock after inactivity
            </label>
            <select
              id="auto-lock"
              className="kc-input mt-1.5"
              value={autoLockMinutes}
              onChange={(event) => setAutoLockMinutes(event.target.value)}
            >
              <option value="1">1 minute</option>
              <option value="5">5 minutes</option>
              <option value="15">15 minutes</option>
              <option value="30">30 minutes</option>
              <option value="0">Never</option>
            </select>

            <button type="button" onClick={handleLock} className="kc-btn-secondary mt-3 w-full">
              <LogOut size={14} />
              Lock vault immediately
            </button>
          </section>

          <section className="border-t border-[var(--border)] pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              Appearance
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition ${
                  theme === 'light'
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] bg-[var(--field)] text-[var(--muted)] hover:border-[var(--accent)]'
                }`}
              >
                <Sun size={14} /> Light
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium transition ${
                  theme === 'dark'
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] bg-[var(--field)] text-[var(--muted)] hover:border-[var(--accent)]'
                }`}
              >
                <Moon size={14} /> Dark
              </button>
            </div>
            <button type="button" onClick={handleSaveSettings} className="kc-btn-primary mt-3 w-full">
              <Check size={14} />
              Save settings
            </button>
          </section>

          <section className="border-t border-[var(--border)] pt-5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                Recovery key
              </h3>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  status.recoveryAcknowledged
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'bg-[var(--danger-soft)] text-[var(--danger)]'
                }`}
              >
                {status.recoveryAcknowledged ? 'Saved' : 'Setup required'}
              </span>
            </div>

            <p className="mt-2 text-[11px] leading-relaxed text-[var(--muted)]">
              Your recovery key can restore access if you forget your master password. Regenerating
              invalidates the previous key and does not change your vault data.
            </p>

            {recoveryError && (
              <p className="mt-2 rounded-lg border border-[var(--danger)]/35 bg-[var(--danger-soft)] px-3 py-2 text-[11px] text-[var(--danger)]">
                {recoveryError}
              </p>
            )}

            {recoveryKey ? (
              <div className="mt-3">
                <RecoveryKeySetup
                  recoveryKey={recoveryKey}
                  title="Save your new recovery key"
                  description="Download the new PDF and confirm you stored it securely. The previous key will no longer work."
                  continueLabel="Confirm recovery key"
                  busy={recoveryBusy}
                  onContinue={handleAcknowledgeRecovery}
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={handleRegenerateRecovery}
                disabled={recoveryBusy}
                className="kc-btn-secondary mt-3 w-full"
              >
                {recoveryBusy ? 'Generating...' : 'Regenerate recovery key'}
                <KeyRound size={14} />
              </button>
            )}

            <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-relaxed text-[var(--faint)]">
              <AlertTriangle size={12} className="mt-0.5 shrink-0" />
              Treat this key like the master password. Anyone who has it can access your vault.
            </p>
          </section>

          <section className="border-t border-[var(--border)] pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              Change master password
            </h3>
            <p className="mt-2 text-[11px] leading-relaxed text-[var(--muted)]">
              Your credentials and notes stay encrypted. Your saved recovery key remains valid.
            </p>
            <div className="mt-3 space-y-3">
              <input
                type="password"
                className="kc-input"
                placeholder="Current master password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                autoComplete="current-password"
              />
              <div>
                <input
                  type="password"
                  className="kc-input"
                  placeholder="New master password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  autoComplete="new-password"
                />
                <PasswordStrength password={newPassword} minLength={12} />
              </div>
              <input
                type="password"
                className="kc-input"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={handleChangePassword}
                disabled={busy}
                className="kc-btn-secondary w-full"
              >
                <Lock size={14} />
                {busy ? 'Changing...' : 'Change password'}
              </button>
            </div>
          </section>

          <section className="border-t border-[var(--border)] pt-5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                Updates
              </h3>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${updateTone}`}>
                {updateLabel}
              </span>
            </div>

            <p className="mt-2 text-[11px] leading-relaxed text-[var(--muted)]">
              {update.message || 'Checking for updates when the app starts.'}
            </p>

            {update.status === 'downloading' && (
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--border)]">
                <div
                  className="h-full rounded-full bg-[var(--accent)] transition-all"
                  style={{ width: `${Math.min(100, Math.max(0, update.progress || 0))}%` }}
                />
              </div>
            )}

            {update.status === 'error' && update.error && (
              <p className="mt-2 text-[10px] leading-relaxed text-[var(--danger)]">{update.error}</p>
            )}

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={handleCheckUpdate}
                disabled={updateWorking || update.status === 'unavailable'}
                className="kc-btn-secondary flex-1"
              >
                <RefreshCw size={14} />
                {updateWorking ? 'Please wait...' : 'Check now'}
              </button>
              {update.status === 'ready' && (
                <button
                  type="button"
                  onClick={handleInstallUpdate}
                  disabled={updateWorking}
                  className="kc-btn-primary flex-1"
                >
                  <Download size={14} />
                  Install now
                </button>
              )}
            </div>

            <p className="mt-2 text-[10px] leading-relaxed text-[var(--faint)]">
              Updates download in the background and install when Key-Chain closes. Your local vault
              file is not changed by an update.
            </p>
          </section>

          <section className="border-t border-[var(--border)] pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              About
            </h3>
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[var(--muted)]">
                  <Database size={14} /> Database
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-medium ${
                    dbStatus === 'connected'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'bg-[var(--danger-soft)] text-[var(--danger)]'
                  }`}
                >
                  {dbStatus}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--muted)]">Application version</span>
                <span className="font-medium">{version || update.currentVersion || 'unknown'}</span>
              </div>
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}
