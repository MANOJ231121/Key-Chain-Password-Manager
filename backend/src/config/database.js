const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const config = require('./env');

let database = null;
let connectionPromise = null;

const TABLES = Object.freeze([
  'vault_config',
  'vault_recovery',
  'credentials',
  'notes',
  'app_settings',
]);

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS vault_config (
    id TEXT PRIMARY KEY,
    version INTEGER NOT NULL,
    kdf_algorithm TEXT NOT NULL,
    kdf_memory_cost INTEGER NOT NULL,
    kdf_time_cost INTEGER NOT NULL,
    kdf_parallelism INTEGER NOT NULL,
    kdf_key_length INTEGER NOT NULL,
    kdf_salt TEXT NOT NULL,
    wrapped_algorithm TEXT NOT NULL,
    wrapped_iv TEXT NOT NULL,
    wrapped_ciphertext TEXT NOT NULL,
    wrapped_auth_tag TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  -- Recovery wraps the same DEK as vault_config with an independent key.
  -- A new table keeps existing vaults valid without altering their schema.
  CREATE TABLE IF NOT EXISTS vault_recovery (
    id TEXT PRIMARY KEY,
    version INTEGER NOT NULL,
    key_algorithm TEXT NOT NULL,
    salt TEXT NOT NULL,
    wrapped_algorithm TEXT NOT NULL,
    wrapped_iv TEXT NOT NULL,
    wrapped_ciphertext TEXT NOT NULL,
    wrapped_auth_tag TEXT NOT NULL,
    acknowledged INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS credentials (
    id TEXT PRIMARY KEY,
    website TEXT NOT NULL,
    domain TEXT NOT NULL,
    username_iv TEXT NOT NULL,
    username_ciphertext TEXT NOT NULL,
    username_auth_tag TEXT NOT NULL,
    password_iv TEXT NOT NULL,
    password_ciphertext TEXT NOT NULL,
    password_auth_tag TEXT NOT NULL,
    notes_iv TEXT,
    notes_ciphertext TEXT,
    notes_auth_tag TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_credentials_domain ON credentials (domain);
  CREATE INDEX IF NOT EXISTS idx_credentials_updated_at ON credentials (updated_at DESC);

  CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY,
    title_iv TEXT NOT NULL,
    title_ciphertext TEXT NOT NULL,
    title_auth_tag TEXT NOT NULL,
    content_iv TEXT NOT NULL,
    content_ciphertext TEXT NOT NULL,
    content_auth_tag TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_notes_updated_at ON notes (updated_at DESC);

  CREATE TABLE IF NOT EXISTS app_settings (
    id TEXT PRIMARY KEY,
    auto_lock_minutes INTEGER NOT NULL DEFAULT 5,
    theme TEXT NOT NULL DEFAULT 'light' CHECK (theme IN ('dark', 'light')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`;

/**
 * Open the local SQLite database and create the schema when needed.
 * Calling this more than once reuses the same connection/in-flight open.
 */
async function connectDatabase() {
  if (database) return database;

  if (!connectionPromise) {
    connectionPromise = Promise.resolve()
      .then(() => {
        fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });
        const db = new DatabaseSync(config.dbPath);
        db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
        db.exec(SCHEMA);
        database = db;
        return db;
      })
      .catch((error) => {
        // Allow a later retry instead of caching a rejected promise forever.
        connectionPromise = null;
        throw error;
      });
  }

  return connectionPromise;
}

/** Ready-to-use synchronous handle for prepared statements. */
async function getDb() {
  await connectDatabase();
  return database;
}

/** Synchronous handle for callers that know connectDatabase() has run. */
function getDatabase() {
  if (!database) throw new Error('Database is not connected.');
  return database;
}

async function disconnectDatabase() {
  if (database) {
    database.close();
    database = null;
  }
  connectionPromise = null;
}

/** Remove all application rows while keeping the schema. Used by tests. */
async function resetDatabase() {
  const db = await getDb();
  db.exec(
    'DELETE FROM vault_config; DELETE FROM vault_recovery; DELETE FROM credentials; DELETE FROM notes; DELETE FROM app_settings;',
  );
}

/** Small, human-readable view of the SQLite connection state. */
function getDatabaseStatus() {
  return {
    state: database ? 'connected' : 'disconnected',
    name: config.dbPath,
  };
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
  getDatabaseStatus,
  getDb,
  getDatabase,
  resetDatabase,
  TABLES,
};
