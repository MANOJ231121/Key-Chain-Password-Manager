import { useState } from 'react';
import { Check, Copy, Eye, EyeOff, Pencil, ShieldCheck, Trash2 } from 'lucide-react';
import BrandIcon from './BrandIcon';
import { useVault } from '../context/VaultContext';

export default function CredentialTable({ credentials, onEdit }) {
  const { copyText, removeCredential, showNotice } = useVault();
  const [revealed, setRevealed] = useState(() => new Set());
  const [confirmingId, setConfirmingId] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');

  function toggleReveal(id) {
    setRevealed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleCopy(value, key) {
    try {
      await copyText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 1500);
    } catch (error) {
      showNotice(error.message);
    }
  }

  async function handleDelete(id) {
    try {
      await removeCredential(id);
      setConfirmingId(null);
    } catch (error) {
      showNotice(error.message);
    }
  }

  if (credentials.length === 0) {
    return (
      <div className="kc-empty rounded-2xl border border-dashed border-[var(--border)] bg-[var(--panel-2)]">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
          <ShieldCheck size={22} />
        </span>
        <p className="mt-3 text-sm font-medium">No saved credentials yet</p>
        <p className="mt-1 max-w-xs text-xs text-[var(--muted)]">
          Add one on the left. Its site logo and encrypted details will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto rounded-2xl border border-[var(--border)]">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="sticky top-0 z-10 bg-[var(--panel-2)] text-[11px] uppercase tracking-wider text-[var(--muted)]">
          <tr>
            <th className="px-4 py-3 font-semibold">Website</th>
            <th className="px-4 py-3 font-semibold">Username</th>
            <th className="px-4 py-3 font-semibold">Password</th>
            <th className="px-4 py-3 text-right font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody>
          {credentials.map((credential) => {
            const isRevealed = revealed.has(credential.id);
            const isConfirming = confirmingId === credential.id;

            return (
              <tr
                key={credential.id}
                className="border-t border-[var(--border)] align-middle transition hover:bg-[var(--field-hover)]"
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <BrandIcon
                      website={credential.website}
                      domain={credential.domain}
                      size={36}
                    />
                    <span className="min-w-0">
                      <span className="block max-w-[190px] truncate font-medium text-[var(--text)]">
                        {credential.website}
                      </span>
                      <span className="block truncate text-[11px] text-[var(--muted)]">
                        {credential.domain}
                      </span>
                    </span>
                  </div>
                </td>

                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="block max-w-[170px] truncate text-[var(--text)]">
                      {credential.username}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(credential.username, `u-${credential.id}`)}
                      title="Copy username"
                      aria-label="Copy username"
                      className="shrink-0 rounded-lg p-1.5 text-[var(--muted)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                    >
                      {copiedKey === `u-${credential.id}` ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                </td>

                <td className="px-4 py-3">
                  <div className="flex items-center gap-1">
                    <code className="block max-w-[150px] truncate font-mono text-xs text-[var(--muted)]">
                      {isRevealed ? credential.password : '••••••••••••'}
                    </code>
                    <button
                      type="button"
                      onClick={() => toggleReveal(credential.id)}
                      title={isRevealed ? 'Hide password' : 'Reveal password'}
                      aria-label={isRevealed ? 'Hide password' : 'Reveal password'}
                      className="shrink-0 rounded-lg p-1.5 text-[var(--muted)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                    >
                      {isRevealed ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(credential.password, `p-${credential.id}`)}
                      title="Copy password"
                      aria-label="Copy password"
                      className="shrink-0 rounded-lg p-1.5 text-[var(--muted)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
                    >
                      {copiedKey === `p-${credential.id}` ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>
                </td>

                <td className="px-4 py-3">
                  {isConfirming ? (
                    <div className="flex items-center justify-end gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setConfirmingId(null)}
                        className="rounded-lg border border-[var(--border)] px-2 py-1 text-[var(--muted)] hover:text-[var(--text)]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(credential.id)}
                        className="kc-danger-btn"
                      >
                        Delete
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(credential)}
                        title="Edit credential"
                        aria-label="Edit credential"
                        className="kc-icon-btn h-8 w-8"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingId(credential.id)}
                        title="Delete credential"
                        aria-label="Delete credential"
                        className="kc-icon-btn h-8 w-8 hover:border-[var(--danger)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
