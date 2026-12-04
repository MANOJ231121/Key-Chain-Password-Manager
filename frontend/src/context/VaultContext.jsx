import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

const VaultContext = createContext(null);

/** The renderer can only talk to the backend through the restricted preload bridge. */
async function call(channel, payload) {
  if (!window.keychain) {
    throw new Error('Desktop bridge unavailable. Please run the Key-Chain application.');
  }

  const result = await window.keychain.invoke(channel, payload ?? null);
  if (!result?.ok) {
    const error = new Error(result?.error?.message || 'Something went wrong.');
    error.code = result?.error?.code;
    throw error;
  }
  return result.data;
}

export function VaultProvider({ children }) {
  const [status, setStatus] = useState({
    configured: null,
    unlocked: false,
    recoveryConfigured: false,
    recoveryAcknowledged: false,
    recoverySetupRequired: false,
    loading: true,
  });
  const [credentials, setCredentials] = useState([]);
  const [notes, setNotes] = useState([]);
  const [settings, setSettings] = useState({ autoLockMinutes: 5, theme: 'light' });
  const [health, setHealth] = useState(null);
  const [version, setVersion] = useState('');
  const [update, setUpdate] = useState({
    status: 'idle',
    currentVersion: '',
    availableVersion: null,
    progress: 0,
    message: '',
    error: null,
  });
  const [notice, setNotice] = useState('');
  const noticeTimer = useRef(null);

  const showNotice = useCallback((message) => {
    setNotice(message);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(''), 2600);
  }, []);

  const refreshStatus = useCallback(async () => {
    const next = await call('auth:status');
    setStatus({
      configured: next.configured,
      unlocked: next.unlocked,
      recoveryConfigured: Boolean(next.recoveryConfigured),
      recoveryAcknowledged: Boolean(next.recoveryAcknowledged),
      recoverySetupRequired: Boolean(next.recoverySetupRequired),
      loading: false,
    });
    if (!next.unlocked) {
      setCredentials([]);
      setNotes([]);
    }
    return next;
  }, []);

  const loadCredentials = useCallback(async () => {
    const list = await call('credentials:list');
    setCredentials(list);
    return list;
  }, []);

  const loadNotes = useCallback(async () => {
    const list = await call('notes:list');
    setNotes(list);
    return list;
  }, []);

  const loadSettings = useCallback(async () => {
    const next = await call('settings:get');
    setSettings(next);
    document.documentElement.setAttribute('data-theme', next.theme || 'light');
    return next;
  }, []);

  useEffect(() => {
    let active = true;
    document.documentElement.setAttribute('data-theme', 'light');

    (async () => {
      try {
        const current = await refreshStatus();
        if (active && current.unlocked) {
          await loadCredentials();
          await loadNotes();
          await loadSettings();
        }
        const appVersion = await call('app:version');
        if (active) setVersion(appVersion);
      } catch (error) {
        if (active) {
          setStatus((prev) => ({ ...prev, loading: false }));
          showNotice(error.message);
        }
      }
    })();

    const unsubscribe = window.keychain?.onAutoLock(() => {
      setStatus((prev) => ({ ...prev, unlocked: false }));
      setCredentials([]);
      setNotes([]);
      showNotice('Vault locked after inactivity.');
    });

    return () => {
      active = false;
      unsubscribe?.();
      clearTimeout(noticeTimer.current);
    };
  }, [refreshStatus, loadCredentials, loadNotes, loadSettings, showNotice]);

  // Updater state is pushed from the main process; fetch the latest snapshot in
  // case a check finished before this window subscribed.
  useEffect(() => {
    let active = true;
    const unsubscribe = window.keychain?.onUpdaterState((state) => {
      if (active) setUpdate(state);
    });

    call('update:status')
      .then((state) => {
        if (active) setUpdate(state);
      })
      .catch(() => {});

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const setup = async (masterPassword) => {
    const result = await call('auth:setup', { masterPassword });
    // Do not open the dashboard: recovery confirmation is mandatory first.
    setStatus((prev) => ({
      ...prev,
      configured: true,
      unlocked: true,
      loading: false,
      recoveryConfigured: true,
      recoveryAcknowledged: false,
      recoverySetupRequired: true,
    }));
    return result;
  };

  const unlock = async (masterPassword) => {
    const result = await call('auth:unlock', { masterPassword });
    const acknowledged = Boolean(result.recoveryAcknowledged);

    setStatus((prev) => ({
      ...prev,
      configured: true,
      unlocked: true,
      loading: false,
      recoveryConfigured: true,
      recoveryAcknowledged: acknowledged,
      recoverySetupRequired: !acknowledged,
    }));

    // Only a confirmed recovery key allows the dashboard to open.
    if (acknowledged) await call('window:unlocked');
    return result;
  };

  const recover = async (recoveryKey, newMasterPassword) => {
    const result = await call('auth:recover', { recoveryKey, newMasterPassword });

    setStatus((prev) => ({
      ...prev,
      configured: true,
      unlocked: true,
      loading: false,
      recoveryConfigured: true,
      recoveryAcknowledged: true,
      recoverySetupRequired: false,
    }));
    await call('window:unlocked');
    return result;
  };

  const lock = async () => {
    await call('auth:lock');
    setCredentials([]);
    setNotes([]);
  };

  const changePassword = async (currentPassword, newMasterPassword) => {
    const result = await call('auth:change-password', { currentPassword, newMasterPassword });
    showNotice('Master password changed.');
    return result;
  };

  const regenerateRecoveryKey = async () => {
    const result = await call('auth:recovery-regenerate');
    return result;
  };

  const acknowledgeRecoveryKey = async ({ openDashboard = false } = {}) => {
    const next = await call('auth:recovery-acknowledge');
    setStatus((prev) => ({
      ...prev,
      recoveryConfigured: true,
      recoveryAcknowledged: true,
      recoverySetupRequired: false,
    }));
    if (openDashboard) await call('window:unlocked');
    return next;
  };

  const exportRecoveryPdf = async (recoveryKey) => {
    return call('recovery:export-pdf', { recoveryKey });
  };

  const saveCredential = async (input, id) => {
    const result = id
      ? await call('credentials:update', { id, ...input })
      : await call('credentials:create', input);
    await loadCredentials();
    showNotice(id ? 'Credential updated.' : 'Credential saved.');
    return result;
  };

  const removeCredential = async (id) => {
    await call('credentials:delete', { id });
    await loadCredentials();
    showNotice('Credential deleted.');
  };

  const saveNote = async (input, id) => {
    const result = id
      ? await call('notes:update', { id, ...input })
      : await call('notes:create', input);
    await loadNotes();
    showNotice(id ? 'Note updated.' : 'Note saved.');
    return result;
  };

  const removeNote = async (id) => {
    await call('notes:delete', { id });
    await loadNotes();
    showNotice('Note deleted.');
  };

  const generatePassword = async (options) => {
    const result = await call('password:generate', options);
    return result.password;
  };

  const copyText = async (text) => {
    await call('clipboard:write', { text });
    showNotice('Copied to clipboard.');
  };

  const updateSettings = async (patch) => {
    const next = await call('settings:update', {
      autoLockMinutes: settings.autoLockMinutes,
      theme: settings.theme,
      ...patch,
    });
    setSettings(next);
    document.documentElement.setAttribute('data-theme', next.theme || 'light');
    showNotice('Settings saved.');
    return next;
  };

  const refreshHealth = async () => {
    const next = await call('health:get');
    setHealth(next);
    return next;
  };

  const checkForUpdates = async () => {
    const state = await call('update:check');
    setUpdate(state);
    if (state?.status === 'error') {
      showNotice(state.error || state.message || 'Update check failed.');
    }
    return state;
  };

  const installUpdate = async () => {
    await call('update:install');
  };

  const value = {
    status,
    credentials,
    notes,
    settings,
    health,
    version,
    update,
    notice,
    showNotice,
    setup,
    unlock,
    recover,
    lock,
    changePassword,
    regenerateRecoveryKey,
    acknowledgeRecoveryKey,
    exportRecoveryPdf,
    saveCredential,
    removeCredential,
    saveNote,
    removeNote,
    generatePassword,
    copyText,
    updateSettings,
    refreshHealth,
    checkForUpdates,
    installUpdate,
  };

  return <VaultContext.Provider value={value}>{children}</VaultContext.Provider>;
}

export function useVault() {
  const context = useContext(VaultContext);
  if (!context) throw new Error('useVault must be used inside VaultProvider.');
  return context;
}
