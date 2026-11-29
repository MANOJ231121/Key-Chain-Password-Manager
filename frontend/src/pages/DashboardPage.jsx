import { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, Search, Settings } from 'lucide-react';
import Logo from '../components/Logo';
import CredentialForm from '../components/CredentialForm';
import CredentialTable from '../components/CredentialTable';
import SettingsPanel from '../components/SettingsPanel';
import { useVault } from '../context/VaultContext';

export default function DashboardPage() {
  const { credentials, lock, showNotice } = useVault();
  const [search, setSearch] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const searchRef = useRef(null);

  useEffect(() => {
    function handleShortcut(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
    }
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return credentials;

    return credentials.filter((credential) =>
      [credential.website, credential.domain, credential.username].some((value) =>
        (value || '').toLowerCase().includes(query),
      ),
    );
  }, [credentials, search]);

  async function handleLock() {
    try {
      await lock();
    } catch (error) {
      showNotice(error.message);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <header className="flex shrink-0 items-center gap-4 border-b border-[var(--border)] bg-[var(--panel)] px-5 py-3.5">
        <Logo size={34} />
        <div className="relative ml-auto w-full max-w-sm">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
          />
          <input
            ref={searchRef}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search websites or usernames"
            aria-label="Search credentials"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--field)] py-2 pl-9 pr-16 text-sm outline-none transition placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)]"
          />
          <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-[var(--border)] px-1.5 py-0.5 text-[10px] text-[var(--muted)]">
            Ctrl K
          </span>
        </div>
        <button
          type="button"
          onClick={handleLock}
          title="Lock vault"
          aria-label="Lock vault"
          className="rounded-lg border border-[var(--border)] p-2 text-[var(--muted)] transition hover:text-[var(--accent)]"
        >
          <Lock size={17} />
        </button>
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          title="Settings"
          aria-label="Settings"
          className="rounded-lg border border-[var(--border)] p-2 text-[var(--muted)] transition hover:text-[var(--accent)]"
        >
          <Settings size={17} />
        </button>
      </header>

      <main className="grid min-h-0 flex-1 grid-cols-1 gap-5 overflow-hidden p-5 lg:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.15fr)]">
        <section className="flex min-h-0 flex-col rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5">
          <div className="shrink-0">
            <h2 className="text-base font-semibold">
              {editing ? 'Edit credential' : 'Add credential'}
            </h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              {editing
                ? 'Update the details and save your changes.'
                : 'Save a website, username and password in seconds.'}
            </p>
          </div>
          <div className="mt-5 min-h-0 flex-1">
            <CredentialForm editing={editing} onDone={() => setEditing(null)} />
          </div>
        </section>

        <section className="flex min-h-0 flex-col rounded-2xl border border-[var(--border)] bg-[var(--panel)] p-5">
          <div className="mb-4 flex shrink-0 items-center justify-between">
            <div>
              <h2 className="text-base font-semibold">Saved passwords</h2>
              <p className="mt-1 text-xs text-[var(--muted)]">
                {search ? `${filtered.length} matching result(s)` : `${credentials.length} saved`}
              </p>
            </div>
          </div>
          <div className="min-h-0 flex-1">
            <CredentialTable credentials={filtered} onEdit={setEditing} />
          </div>
        </section>
      </main>

      {settingsOpen && <SettingsPanel onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}
