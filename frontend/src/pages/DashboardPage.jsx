import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Database,
  Download,
  FileText,
  KeyRound,
  Lock,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import Logo from '../components/Logo';
import TitleBar from '../components/TitleBar';
import CredentialForm from '../components/CredentialForm';
import CredentialTable from '../components/CredentialTable';
import NotesPanel from '../components/NotesPanel';
import SettingsPanel from '../components/SettingsPanel';
import { useVault } from '../context/VaultContext';

const NAV_ITEMS = [
  { id: 'passwords', label: 'Passwords', icon: KeyRound },
  { id: 'notes', label: 'Secure notes', icon: FileText },
];

export default function DashboardPage() {
  const {
    credentials,
    notes,
    settings,
    health,
    version,
    lock,
    showNotice,
    updateSettings,
    refreshHealth,
    checkForUpdates,
    update,
  } = useVault();

  const [search, setSearch] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [activeView, setActiveView] = useState('passwords');
  const [credentialFocusTrigger, setCredentialFocusTrigger] = useState(0);
  const [noteFocusTrigger, setNoteFocusTrigger] = useState(0);
  const searchRef = useRef(null);

  useEffect(() => {
    function handleShortcut(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      } else if (event.key === 'Escape' && aboutOpen) {
        setAboutOpen(false);
      }
    }
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [aboutOpen]);

  useEffect(() => {
    if (aboutOpen) {
      refreshHealth().catch(() => {});
    }
  }, [aboutOpen, refreshHealth]);

  const query = search.trim().toLowerCase();

  const filteredCredentials = useMemo(() => {
    if (!query) return credentials;

    return credentials.filter((credential) =>
      [credential.website, credential.domain, credential.username].some((value) =>
        (value || '').toLowerCase().includes(query),
      ),
    );
  }, [credentials, query]);

  const filteredNotes = useMemo(() => {
    if (!query) return notes;

    return notes.filter((note) =>
      [note.title, note.content].some((value) => (value || '').toLowerCase().includes(query)),
    );
  }, [notes, query]);

  const handleLock = useCallback(async () => {
    try {
      await lock();
    } catch (error) {
      showNotice(error.message);
    }
  }, [lock, showNotice]);

  const toggleTheme = useCallback(async () => {
    try {
      await updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' });
    } catch (error) {
      showNotice(error.message);
    }
  }, [settings.theme, showNotice, updateSettings]);

  const handleCheckUpdates = useCallback(async () => {
    try {
      const state = await checkForUpdates();
      if (state && state.status !== 'error' && state.message) {
        showNotice(state.message);
      }
    } catch (error) {
      showNotice(error.message);
    }
  }, [checkForUpdates, showNotice]);

  const isDark = settings.theme === 'dark';
  const viewLabel = activeView === 'passwords' ? 'Passwords' : 'Secure notes';
  const dbStatus = health?.database?.status || 'checking';

  const menus = useMemo(
    () => [
      {
        id: 'vault',
        label: 'Vault',
        items: [
          {
            id: 'new-credential',
            label: 'New credential',
            onSelect: () => {
              setActiveView('passwords');
              setEditing(null);
              setSettingsOpen(false);
              setAboutOpen(false);
              setCredentialFocusTrigger((count) => count + 1);
            },
          },
          {
            id: 'new-note',
            label: 'New secure note',
            onSelect: () => {
              setActiveView('notes');
              setEditing(null);
              setSettingsOpen(false);
              setAboutOpen(false);
              setNoteFocusTrigger((count) => count + 1);
            },
          },
          { type: 'separator' },
          {
            id: 'focus-search',
            label: 'Search vault',
            shortcut: 'Ctrl+K',
            onSelect: () => {
              setSettingsOpen(false);
              setAboutOpen(false);
              requestAnimationFrame(() => {
                searchRef.current?.focus();
                searchRef.current?.select();
              });
            },
          },
          { type: 'separator' },
          {
            id: 'lock-vault',
            label: 'Lock vault',
            onSelect: handleLock,
          },
          {
            id: 'exit-app',
            label: 'Exit',
            onSelect: () => window.keychain?.invoke('window:close', null),
          },
        ],
      },
      {
        id: 'view',
        label: 'View',
        items: [
          {
            id: 'view-passwords',
            label: 'Passwords',
            checked: activeView === 'passwords',
            onSelect: () => {
              setActiveView('passwords');
              setEditing(null);
              setSettingsOpen(false);
            },
          },
          {
            id: 'view-notes',
            label: 'Secure notes',
            checked: activeView === 'notes',
            onSelect: () => {
              setActiveView('notes');
              setEditing(null);
              setSettingsOpen(false);
            },
          },
          { type: 'separator' },
          {
            id: 'toggle-theme',
            label: isDark ? 'Switch to light mode' : 'Switch to dark mode',
            onSelect: toggleTheme,
          },
          {
            id: 'open-settings',
            label: 'Settings',
            checked: settingsOpen,
            onSelect: () => {
              setAboutOpen(false);
              setSettingsOpen((open) => !open);
            },
          },
          { type: 'separator' },
          {
            id: 'window-minimize',
            label: 'Minimize',
            onSelect: () => window.keychain?.invoke('window:minimize', null),
          },
          {
            id: 'window-maximize',
            label: 'Maximize / Restore',
            onSelect: () => window.keychain?.invoke('window:toggle-maximize', null),
          },
        ],
      },
      {
        id: 'help',
        label: 'Help',
        items: [
          {
            id: 'check-updates',
            label: 'Check for updates',
            onSelect: handleCheckUpdates,
          },
          {
            id: 'about-keychain',
            label: 'About Key-Chain',
            onSelect: () => {
              setSettingsOpen(false);
              setAboutOpen(true);
            },
          },
        ],
      },
    ],
    [activeView, handleCheckUpdates, handleLock, isDark, settingsOpen, toggleTheme],
  );

  return (
    <div className="flex h-full flex-col">
      <TitleBar showMenus menus={menus} />

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-[220px] shrink-0 flex-col border-r border-[var(--border)] bg-[var(--panel)] px-4 py-5 md:flex">
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--faint)]">
            Vault
          </p>

          <nav className="space-y-1.5">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeView === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveView(id);
                    setEditing(null);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'text-[var(--muted)] hover:bg-[var(--field-hover)] hover:text-[var(--text)]'
                  }`}
                >
                  <Icon size={17} />
                  {label}
                </button>
              );
            })}
          </nav>

          <div className="kc-card mt-auto p-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <ShieldCheck size={18} />
            </span>
            <p className="mt-3 text-xs font-semibold">Local & encrypted</p>
            <p className="mt-1 text-[11px] leading-relaxed text-[var(--muted)]">
              Your vault stays on this device. No cloud, no account.
            </p>
            {update.status === 'ready' && (
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-soft)] px-3 py-2 text-[11px] font-semibold text-[var(--accent)] transition hover:brightness-95"
              >
                <Download size={13} />
                Update {update.availableVersion ? `v${update.availableVersion} ` : ''}ready
              </button>
            )}
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex shrink-0 items-center gap-3 border-b border-[var(--border)] bg-[var(--panel)] px-5 py-3">
            <div className="flex items-center gap-1 md:hidden">
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
                const active = activeView === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setActiveView(id);
                      setEditing(null);
                    }}
                    className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'text-[var(--muted)] hover:bg-[var(--field-hover)] hover:text-[var(--text)]'
                    }`}
                  >
                    <Icon size={14} />
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="hidden min-w-0 md:block">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--faint)]">
                Key-Chain vault
              </p>
              <h1 className="truncate text-sm font-semibold">{viewLabel}</h1>
            </div>

            <div className="relative ml-auto w-full max-w-sm">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
              />
              <input
                ref={searchRef}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={activeView === 'passwords' ? 'Search passwords' : 'Search notes'}
                aria-label="Search vault"
                className="kc-input search-input"
              />
              <span className="kc-kbd pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2">
                Ctrl K
              </span>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="kc-icon-btn"
            >
              {isDark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button
              type="button"
              onClick={handleLock}
              title="Lock vault"
              aria-label="Lock vault"
              className="kc-icon-btn"
            >
              <Lock size={17} />
            </button>
            <button
              type="button"
              onClick={() => {
                setAboutOpen(false);
                setSettingsOpen(true);
              }}
              title="Settings"
              aria-label="Settings"
              className="kc-icon-btn"
            >
              <Settings size={17} />
            </button>
          </header>

          <main className="min-h-0 flex-1 overflow-hidden p-5">
            {activeView === 'passwords' ? (
              <div className="grid h-full grid-cols-1 gap-5 lg:grid-cols-[minmax(320px,0.82fr)_minmax(0,1.18fr)]">
                <section className="kc-card flex min-h-0 flex-col p-5">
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
                    <CredentialForm
                      editing={editing}
                      onDone={() => setEditing(null)}
                      focusTrigger={credentialFocusTrigger}
                    />
                  </div>
                </section>

                <section className="kc-card flex min-h-0 flex-col p-5">
                  <div className="mb-4 flex shrink-0 items-center justify-between">
                    <div>
                      <h2 className="text-base font-semibold">Saved passwords</h2>
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        {search
                          ? `${filteredCredentials.length} matching result(s)`
                          : `${credentials.length} saved`}
                      </p>
                    </div>
                  </div>
                  <div className="min-h-0 flex-1">
                    <CredentialTable credentials={filteredCredentials} onEdit={setEditing} />
                  </div>
                </section>
              </div>
            ) : (
              <NotesPanel notes={filteredNotes} search={search} focusTrigger={noteFocusTrigger} />
            )}
          </main>
        </div>
      </div>

      {settingsOpen && <SettingsPanel onClose={() => setSettingsOpen(false)} />}

      {aboutOpen && (
        <div
          className="fixed inset-x-0 bottom-0 top-[38px] z-40 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setAboutOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="about-keychain-title"
            className="kc-card w-full max-w-sm p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <Logo size={36} />
              <button
                type="button"
                onClick={() => setAboutOpen(false)}
                aria-label="Close about dialog"
                className="kc-icon-btn h-8 w-8"
              >
                <X size={16} />
              </button>
            </div>

            <h2 id="about-keychain-title" className="mt-4 text-sm font-semibold">
              Local Windows Password Manager
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
              Store once. Find instantly. Copy easily. Encrypted locally with Argon2id and
              AES-256-GCM.
            </p>

            <div className="mt-4 space-y-2 rounded-xl border border-[var(--border)] bg-[var(--panel-2)] p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[var(--muted)]">Version</span>
                <span className="font-semibold">{version || update.currentVersion || 'unknown'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[var(--muted)]">
                  <Database size={13} /> Database
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                    dbStatus === 'connected'
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'bg-[var(--danger-soft)] text-[var(--danger)]'
                  }`}
                >
                  {dbStatus}
                </span>
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setAboutOpen(false);
                  setSettingsOpen(true);
                }}
                className="kc-btn-secondary"
              >
                Open settings
              </button>
              <button type="button" onClick={() => setAboutOpen(false)} className="kc-btn-primary">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
