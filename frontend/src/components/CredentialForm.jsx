import { useEffect, useState } from 'react';
import { Eye, EyeOff, KeyRound, Save, Sparkles, X } from 'lucide-react';
import PasswordGenerator from './PasswordGenerator';
import { useVault } from '../context/VaultContext';

const EMPTY = { website: '', username: '', password: '', notes: '' };
const inputClass =
  'w-full rounded-xl border border-[var(--border)] bg-[var(--field)] px-3.5 py-2.5 text-sm outline-none transition placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)]';

function Field({ label, optional, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-center justify-between text-xs font-medium text-[var(--muted)]">
        {label}
        {optional && <span className="font-normal opacity-70">Optional</span>}
      </span>
      {children}
    </label>
  );
}

export default function CredentialForm({ editing, onDone }) {
  const { saveCredential, copyText, showNotice } = useVault();
  const [form, setForm] = useState(EMPTY);
  const [showPassword, setShowPassword] = useState(false);
  const [generatorOpen, setGeneratorOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm(editing ? { ...EMPTY, ...editing } : EMPTY);
    setShowPassword(false);
    setGeneratorOpen(false);
  }, [editing]);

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
          <input
            className={inputClass}
            value={form.website}
            onChange={(event) => update('website', event.target.value)}
            placeholder="github.com or https://github.com"
            autoComplete="off"
          />
        </Field>

        <Field label="Username / Email">
          <input
            className={inputClass}
            value={form.username}
            onChange={(event) => update('username', event.target.value)}
            placeholder="name@example.com"
            autoComplete="off"
          />
        </Field>

        <Field label="Password">
          <div className="relative">
            <input
              className={`${inputClass} pr-11`}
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
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--accent)]"
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </Field>

        <Field label="Notes" optional>
          <textarea
            className={`${inputClass} min-h-20 resize-none`}
            value={form.notes}
            onChange={(event) => update('notes', event.target.value)}
            placeholder="Anything you want to remember"
          />
        </Field>

        <button
          type="button"
          onClick={() => setGeneratorOpen((value) => !value)}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--field)] px-3 py-2.5 text-xs font-medium transition hover:border-[var(--accent)]"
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
        <button
          type="submit"
          disabled={busy}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--on-accent)] transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
        >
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
          className="rounded-xl border border-[var(--border)] px-3 text-[var(--muted)] transition hover:text-[var(--accent)]"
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
