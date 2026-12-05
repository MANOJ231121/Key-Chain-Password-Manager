import { useEffect, useRef, useState } from 'react';
import { Check, Copy, FileText, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { useVault } from '../context/VaultContext';

const EMPTY = { title: '', content: '' };
const MAX_CONTENT = 10000;

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function NotesPanel({ notes, search, focusTrigger = 0 }) {
  const { saveNote, removeNote, copyText, showNotice } = useVault();
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [confirmingId, setConfirmingId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [busy, setBusy] = useState(false);
  const titleRef = useRef(null);

  useEffect(() => {
    if (!focusTrigger) return;
    setForm(EMPTY);
    setEditingId(null);
    titleRef.current?.focus();
  }, [focusTrigger]);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function resetForm() {
    setForm(EMPTY);
    setEditingId(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!form.title.trim()) {
      showNotice('Give the note a title first.');
      return;
    }
    if (form.content.length > MAX_CONTENT) {
      showNotice(`Note content must be under ${MAX_CONTENT} characters.`);
      return;
    }

    setBusy(true);
    try {
      await saveNote(
        { title: form.title.trim(), content: form.content },
        editingId,
      );
      resetForm();
    } catch (error) {
      showNotice(error.message);
    } finally {
      setBusy(false);
    }
  }

  function handleEdit(note) {
    setForm({ title: note.title, content: note.content });
    setEditingId(note.id);
    setConfirmingId(null);
  }

  async function handleCopy(note) {
    try {
      await copyText(`${note.title}\n\n${note.content}`);
      setCopiedId(note.id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch (error) {
      showNotice(error.message);
    }
  }

  async function handleDelete(id) {
    try {
      await removeNote(id);
      if (editingId === id) resetForm();
      setConfirmingId(null);
    } catch (error) {
      showNotice(error.message);
    }
  }

  return (
    <div className="grid h-full grid-cols-1 gap-5 lg:grid-cols-[minmax(300px,0.82fr)_minmax(0,1.18fr)]">
      <section className="kc-card flex min-h-0 flex-col p-5">
        <div className="shrink-0">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <FileText size={18} />
            </span>
            <div>
              <h2 className="text-base font-semibold">
                {editingId ? 'Edit note' : 'New secure note'}
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Private text, encrypted with your vault key.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
            <label className="block">
              <span className="kc-label mb-1.5 block">Title</span>
              <input
                ref={titleRef}
                className="kc-input"
                value={form.title}
                onChange={(event) => update('title', event.target.value)}
                placeholder="Example: Wi-Fi details"
                maxLength={120}
                autoComplete="off"
              />
            </label>

            <label className="block">
              <span className="kc-label mb-1.5 flex items-center justify-between">
                <span>Note</span>
                <span className="font-normal text-[var(--faint)]">
                  {form.content.length}/{MAX_CONTENT}
                </span>
              </span>
              <textarea
                className="kc-input min-h-[220px] resize-none leading-relaxed"
                value={form.content}
                onChange={(event) => update('content', event.target.value)}
                placeholder="Write anything you want to keep private..."
                maxLength={MAX_CONTENT}
              />
            </label>
          </div>

          <div className="mt-4 flex gap-2 border-t border-[var(--border)] pt-4">
            <button type="submit" disabled={busy} className="kc-btn-primary flex-1">
              {busy ? 'Saving...' : editingId ? 'Update note' : 'Save note'}
              {!busy && (editingId ? <Save size={16} /> : <Plus size={16} />)}
            </button>
            <button
              type="button"
              onClick={resetForm}
              title={editingId ? 'Cancel edit' : 'Clear note'}
              aria-label={editingId ? 'Cancel edit' : 'Clear note'}
              className="kc-icon-btn"
            >
              <X size={17} />
            </button>
          </div>
        </form>
      </section>

      <section className="kc-card flex min-h-0 flex-col p-5">
        <div className="mb-4 flex shrink-0 items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">Secure notes</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              {search
                ? `${notes.length} matching note(s)`
                : `${notes.length} saved ${notes.length === 1 ? 'note' : 'notes'}`}
            </p>
          </div>
        </div>

        {notes.length === 0 ? (
          <div className="kc-empty rounded-2xl border border-dashed border-[var(--border)] bg-[var(--panel-2)]">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <FileText size={22} />
            </span>
            <p className="mt-3 text-sm font-medium">
              {search ? 'No matching notes' : 'No secure notes yet'}
            </p>
            <p className="mt-1 max-w-xs text-xs text-[var(--muted)]">
              {search ? 'Try a different search term.' : 'Create one on the left. It stays encrypted on this device.'}
            </p>
          </div>
        ) : (
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-auto pr-1 xl:grid-cols-2">
            {notes.map((note) => (
              <article
                key={note.id}
                className="flex min-h-0 flex-col rounded-2xl border border-[var(--border)] bg-[var(--panel-2)] p-4 transition hover:border-[var(--accent)]"
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                    <FileText size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold">{note.title}</h3>
                    <p className="text-[11px] text-[var(--faint)]">{formatDate(note.updatedAt)}</p>
                  </div>
                </div>

                <p className="mt-3 line-clamp-4 min-h-[4rem] whitespace-pre-wrap break-words text-xs leading-relaxed text-[var(--muted)]">
                  {note.content || 'No content'}
                </p>

                <div className="mt-auto flex items-center justify-end gap-2 border-t border-[var(--border)] pt-3">
                  {confirmingId === note.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setConfirmingId(null)}
                        className="rounded-lg border border-[var(--border)] px-2 py-1 text-xs text-[var(--muted)] hover:text-[var(--text)]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(note.id)}
                        className="kc-danger-btn"
                      >
                        Delete
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleCopy(note)}
                        title="Copy note"
                        aria-label="Copy note"
                        className="kc-icon-btn h-8 w-8"
                      >
                        {copiedId === note.id ? <Check size={14} /> : <Copy size={14} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEdit(note)}
                        title="Edit note"
                        aria-label="Edit note"
                        className="kc-icon-btn h-8 w-8"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingId(note.id)}
                        title="Delete note"
                        aria-label="Delete note"
                        className="kc-icon-btn h-8 w-8 hover:border-[var(--danger)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
