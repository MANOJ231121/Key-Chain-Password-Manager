import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, KeyRound, Save, Sparkles, X } from 'lucide-react';
import BrandIcon from './BrandIcon';
import PasswordGenerator from './PasswordGenerator';
import PasswordStrength from './PasswordStrength';
import { useVault } from '../context/VaultContext';

const EMPTY = { website: '', username: '', password: '', notes: '' };

function Field({ label, optional, children }) {
  return (
    <label className="block">
      <span className="kc-label mb-1.5 flex items-center justify-between">
        {label}
        {optional && <span className="font-normal text-[var(--faint)]">Optional</span>}
      </span>
      {children}
    </label>
  );
}

export default function CredentialForm({ editing, onDone, focusTrigger = 0 }) {
  const { saveCredential, copyText, showNotice } = useVault();
  const [form, setForm] = useState(EMPTY);
  const [showPassword, setShowPassword] = useState(false);
  const [generatorOpen, setGeneratorOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const websiteRef = useRef(null);

  useEffect(() => {
    setForm(editing ? { ...EMPTY, ...editing } : EMPTY);
    setShowPassword(false);
    setGeneratorOpen(false);
  }, [editing]);

  useEffect(() => {
    if (!focusTrigger) return;
    setForm(EMPTY);
    setShowPassword(false);
    setGeneratorOpen(false);
    websiteRef.current?.focus();
  }, [focusTrigger]);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await saveCredential(
        {
          website: form.website,
          username: form.username,
          password: form.password,
          notes: form.notes,
        },
        editing?.id,
      );
      if (!editing) setForm(EMPTY);
      onDone?.();
    } catch (error) {
      showNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex h-full flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto pr-1">
        <Field label="Website">
          <div className="relative">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2">
              <BrandIcon website={form.website} size={30} />
            </span>
            <input
              ref={websiteRef}
              className="kc-input has-leading-icon"
              value={form.website}
              onChange={(event) => update('website', event.target.value)}
              placeholder="github.com or https://github.com"
              autoComplete="off"
            />
          </div>
        </Field>

        <Field label="Username / Email">
          <input
            className="kc-input"
            value={form.username}
            onChange={(event) => update('username', event.target.value)}
            placeholder="name@example.com"
            autoComplete="off"
          />
        </Field>

        <div>
          <Field label="Password">
            <div className="relative">
              <input
                className="kc-input has-trailing-button"
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(event) => update('password', event.target.value)}
                placeholder="Enter or generate a password"
                autoComplete="off"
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
          </Field>
          <PasswordStrength password={form.password} />
        </div>

        <Field label="Quick notes" optional>
          <textarea
            className="kc-input min-h-20 resize-none leading-relaxed"
            value={form.notes}
            onChange={(event) => update('notes', event.target.value)}
            placeholder="Small reminder for this login"
          />
        </Field>

        <button
          type="button"
          onClick={() => setGeneratorOpen((value) => !value)}
          className="kc-btn-secondary w-full"
        >
          <Sparkles size={15} />
          {generatorOpen ? 'Hide password generator' : 'Generate password'}
        </button>

        {generatorOpen && (
          <PasswordGenerator
            onCopy={copyText}
            onClose={() => setGeneratorOpen(false)}
            onUse={(password) => {
              update('password', password);
              setShowPassword(true);
              setGeneratorOpen(false);
            }}
          />
        )}
      </div>

      <div className="mt-4 flex gap-2 border-t border-[var(--border)] pt-4">
        <button type="submit" disabled={busy} className="kc-btn-primary flex-1">
          {busy ? 'Saving...' : editing ? 'Update credential' : 'Save password'}
          {!busy && <Save size={16} />}
        </button>
        <button
          type="button"
          onClick={() => {
            setForm(EMPTY);
            onDone?.();
          }}
          title={editing ? 'Cancel edit' : 'Clear form'}
          aria-label={editing ? 'Cancel edit' : 'Clear form'}
          className="kc-icon-btn"
        >
          <X size={17} />
        </button>
      </div>

      {!editing && (
        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
          <KeyRound size={12} />
          Saved values are encrypted before they leave this window.
        </p>
      )}
    </form>
  );
}
