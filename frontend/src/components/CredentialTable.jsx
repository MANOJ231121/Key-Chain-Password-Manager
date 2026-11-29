import { useState } from 'react';
import { Check, Copy, Eye, EyeOff, Pencil, Trash2 } from 'lucide-react';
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
      <div className="flex h-full flex-col items-center justify-center text-center">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--field)] px-8 py-10">
          <p className="text-sm font-medium text-[var(--text)]">No saved credentials yet</p>
          <p className="mt-2 text-xs text-[var(--muted)]">
            Add one on the left. It will appear here immediately.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto rounded-xl border border-[var(--border)]">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="sticky top-0 z-10 bg-[var(--panel-2)] text-xs uppercase tracking-wide text-[var(--muted)]">
          <tr>
            <th className="px-4 py-3 font-medium">Website</th>
            <th className="px-4 py-3 font-medium">Username</th>
            <th className="px-4 py-3 font-medium">Password</th>
            <th className="px-4 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {credentials.map((credential) => {
            const isRevealed = revealed.has(credential.id);
            const isConfirming = confirmingId === credential.id;
            const initials = (credential.website || '?').trim().charAt(0).toUpperCase();

            return (
              <tr
                key={credential.id}
                className="border-t border-[var(--border)] align-middle transition hover:bg-[var(--field)]/60"
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)]/12 text-xs font-semibold text-[var(--accent)]">
                      {initials}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-[var(--text)]">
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
                    <span className="block max-w-[190px] truncate text-[var(--text)]">
                      {credential.username}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(credential.username, `u-${credential.id}`)}
                      title="Copy username"
                      aria-label="Copy username"
                      className="shrink-0 text-[var(--muted)] hover:text-[var(--accent)]"
                    >
                      {copiedKey === `u-${credential.id}` ? <Check size={15} /> : <Copy size={15} />}
                    </button>
                  </div>
                </td>

                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <code className="block max-w-[170px] truncate font-mono text-xs text-[var(--muted)]">
                      {isRevealed ? credential.password : '••••••••••••'}
                    </code>
                    <button
                      type="button"
                      onClick={() => toggleReveal(credential.id)}
                      title={isRevealed ? 'Hide password' : 'Reveal password'}
                      aria-label={isRevealed ? 'Hide password' : 'Reveal password'}
                      className="shrink-0 text-[var(--muted)] hover:text-[var(--accent)]"
                    >
                      {isRevealed ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(credential.password, `p-${credential.id}`)}
                      title="Copy password"
                      aria-label="Copy password"
                      className="shrink-0 text-[var(--muted)] hover:text-[var(--accent)]"
                    >
                      {copiedKey === `p-${credential.id}` ? <Check size={15} /> : <Copy size={15} />}
                    </button>
                  </div>
                </td>

                <td className="px-4 py-3">
                  {isConfirming ? (
                    <div className="flex items-center justify-end gap-2 text-xs">
                      <span className="text-[var(--muted)]">Delete?</span>
                      <button
                        type="button"
                        onClick={() => setConfirmingId(null)}
                        className="rounded-md border border-[var(--border)] px-2 py-1 hover:text-[var(--accent)]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(credential.id)}
                        className="rounded-md bg-[var(--danger)] px-2 py-1 font-semibold text-white"
                      >
                        Delete
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => onEdit(credential)}
                        title="Edit credential"
                        aria-label="Edit credential"
                        className="text-[var(--muted)] hover:text-[var(--accent)]"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingId(credential.id)}
                        title="Delete credential"
                        aria-label="Delete credential"
                        className="text-[var(--muted)] hover:text-[var(--danger)]"
                      >
                        <Trash2 size={16} />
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
