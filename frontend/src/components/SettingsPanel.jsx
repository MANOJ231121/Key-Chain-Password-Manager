import { useEffect, useState } from 'react';
import { Check, Database, Lock, LogOut, Moon, Sun, X } from 'lucide-react';
import { useVault } from '../context/VaultContext';

const inputClass =
  'w-full rounded-lg border border-[var(--border)] bg-[var(--field)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]';

export default function SettingsPanel({ onClose }) {
  const { settings, updateSettings, changePassword, lock, refreshHealth, health, version, showNotice } =
    useVault();

  const [autoLockMinutes, setAutoLockMinutes] = useState(String(settings.autoLockMinutes));
  const [theme, setTheme] = useState(settings.theme || 'dark');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);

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

  async function handleLock() {
    try {
      await lock();
      onClose();
    } catch (error) {
      showNotice(error.message);
    }
  }

  const dbStatus = health?.database?.status || 'checking';

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/40"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside className="flex h-full w-[390px] max-w-full flex-col border-l border-[var(--border)] bg-[var(--panel)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <h2 className="text-base font-semibold">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="text-[var(--muted)] hover:text-[var(--accent)]"
          >
            <X size={19} />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
              Vault
            </h3>
            <label className="mt-3 block text-xs text-[var(--muted)]" htmlFor="auto-lock">
              Lock after inactivity
            </label>
            <select
              id="auto-lock"
              className={`${inputClass} mt-1.5`}
              value={autoLockMinutes}
              onChange={(event) => setAutoLockMinutes(event.target.value)}
            >
              <option value="1">1 minute</option>
              <option value="5">5 minutes</option>
              <option value="15">15 minutes</option>
              <option value="30">30 minutes</option>
              <option value="0">Never</option>
            </select>

            <button
              type="button"
              onClick={handleLock}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium transition hover:border-[var(--accent)]"
            >
              <LogOut size={14} />
              Lock vault immediately
            </button>
          </section>

          <section className="border-t border-[var(--border)] pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
              Appearance
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                  theme === 'dark' ? 'border-[var(--accent)] bg-[var(--field)]' : 'border-[var(--border)]'
                }`}
              >
                <Moon size={14} /> Dark
              </button>
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                  theme === 'light' ? 'border-[var(--accent)] bg-[var(--field)]' : 'border-[var(--border)]'
                }`}
              >
                <Sun size={14} /> Light
              </button>
            </div>
            <button
              type="button"
              onClick={handleSaveSettings}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-[var(--on-accent)] hover:bg-[var(--accent-hover)]"
            >
              <Check size={14} />
              Save settings
            </button>
          </section>

          <section className="border-t border-[var(--border)] pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
              Change master password
            </h3>
            <p className="mt-2 text-[11px] leading-relaxed text-[var(--muted)]">
              Your saved credentials stay encrypted. A forgotten master password cannot be recovered.
            </p>
            <div className="mt-3 space-y-3">
              <input
                type="password"
                className={inputClass}
                placeholder="Current master password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                autoComplete="current-password"
              />
              <input
                type="password"
                className={inputClass}
                placeholder="New master password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                autoComplete="new-password"
              />
              <input
                type="password"
                className={inputClass}
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={handleChangePassword}
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium transition hover:border-[var(--accent)] disabled:opacity-60"
              >
                <Lock size={14} />
                {busy ? 'Changing...' : 'Change password'}
              </button>
            </div>
          </section>

          <section className="border-t border-[var(--border)] pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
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
                      ? 'bg-[var(--accent)]/15 text-[var(--accent)]'
                      : 'bg-[var(--danger)]/15 text-[var(--danger)]'
                  }`}
                >
                  {dbStatus}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--muted)]">Application version</span>
                <span className="font-medium">{version || '0.1.0'}</span>
              </div>
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}
