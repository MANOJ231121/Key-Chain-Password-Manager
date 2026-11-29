import { useEffect, useState } from 'react';
import { Check, Database, Lock, LogOut, Moon, Sun, X } from 'lucide-react';
import { useVault } from '../context/VaultContext';

export default function SettingsPanel({ onClose }) {
  const { settings, updateSettings, changePassword, lock, refreshHealth, health, version, showNotice } =
    useVault();

  const [autoLockMinutes, setAutoLockMinutes] = useState(String(settings.autoLockMinutes));
  const [theme, setTheme] = useState(settings.theme || 'light');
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
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              Change master password
            </h3>
            <p className="mt-2 text-[11px] leading-relaxed text-[var(--muted)]">
              Your credentials and notes stay encrypted. A forgotten master password cannot be recovered.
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
              <input
                type="password"
                className="kc-input"
                placeholder="New master password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                autoComplete="new-password"
              />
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
                <span className="font-medium">{version || '0.1.0'}</span>
              </div>
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}
