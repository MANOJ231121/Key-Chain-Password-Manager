const crypto = require('node:crypto');
const { getDb } = require('../config/database');
const {
  encryptedFieldToColumns,
  rowToEncryptedField,
} = require('../utils/encrypted-field');
const { AppError } = require('../utils/errors');
const { ARGON2ID, deriveKey } = require('../security/argon2');
const { encrypt, decrypt, KEY_LENGTH } = require('../security/aes-gcm');
const {
  createSession,
  getSessionKey,
  deleteSession,
  clearSessions,
} = require('../security/session');
const {
  RECOVERY_ID,
  getRecoveryStatus,
  issueRecoveryKey,
  regenerateRecoveryKey: regenerateRecoveryRecord,
  acknowledgeRecoveryKey: acknowledgeRecoveryRecord,
  unwrapRecoveryDataKey,
} = require('./recovery.service');

const CONFIG_ID = 'vault';
const CONFIG_VERSION = 1;
const SALT_LENGTH = 16;
const WRAPPED_ALGORITHM = 'aes-256-gcm';

// 64 MiB, 3 passes, one lane: a deliberate cost that is still fast enough
// for a local desktop unlock (~130 ms on this machine).
const KDF_PARAMS = Object.freeze({
  memoryCost: 64 * 1024, // KiB
  timeCost: 3,
  parallelism: 1,
  keyLength: KEY_LENGTH,
});

// Binding the wrapped key to its purpose prevents it being used elsewhere.
const WRAPPED_KEY_AAD = 'key-chain:vault-key:v1';

function nowIso() {
  return new Date().toISOString();
}

function rowToConfig(row) {
  if (!row) return null;

  return {
    version: row.version,
    kdf: {
      algorithm: row.kdf_algorithm,
      memoryCost: row.kdf_memory_cost,
      timeCost: row.kdf_time_cost,
      parallelism: row.kdf_parallelism,
      keyLength: row.kdf_key_length,
      salt: row.kdf_salt,
    },
    wrappedKey: rowToEncryptedField(row, 'wrapped'),
  };
}

function readConfig(db) {
  return rowToConfig(db.prepare('SELECT * FROM vault_config WHERE id = ?').get(CONFIG_ID));
}

async function isConfigured() {
  const db = await getDb();
  return Boolean(db.prepare('SELECT 1 FROM vault_config WHERE id = ?').get(CONFIG_ID));
}

/**
 * Create the vault: random DEK, wrapped independently by the master password
 * and by a newly generated recovery key. Both wrappers are written together.
 */
async function setupVault(masterPassword) {
  const db = await getDb();
  if (await isConfigured()) {
    throw new AppError(409, 'ALREADY_CONFIGURED', 'A master password already exists.');
  }

  const salt = crypto.randomBytes(SALT_LENGTH);
  const dataKey = crypto.randomBytes(KEY_LENGTH);
  let keyEncryptionKey;
  let transactionOpen = false;

  try {
    keyEncryptionKey = await deriveKey(masterPassword, salt, KDF_PARAMS);
    const wrappedKey = encrypt(dataKey, keyEncryptionKey, WRAPPED_KEY_AAD);
    const columns = encryptedFieldToColumns('wrapped', wrappedKey);
    const timestamp = nowIso();

    db.exec('BEGIN IMMEDIATE');
    transactionOpen = true;

    try {
      db.prepare(`
        INSERT INTO vault_config (
          id, version,
          kdf_algorithm, kdf_memory_cost, kdf_time_cost, kdf_parallelism,
          kdf_key_length, kdf_salt,
          wrapped_algorithm, wrapped_iv, wrapped_ciphertext, wrapped_auth_tag,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        CONFIG_ID,
        CONFIG_VERSION,
        ARGON2ID,
        KDF_PARAMS.memoryCost,
        KDF_PARAMS.timeCost,
        KDF_PARAMS.parallelism,
        KDF_PARAMS.keyLength,
        salt.toString('base64'),
        WRAPPED_ALGORITHM,
        columns.wrapped_iv,
        columns.wrapped_ciphertext,
        columns.wrapped_auth_tag,
        timestamp,
        timestamp,
      );
    } catch (error) {
      if (String(error.code || '').startsWith('SQLITE_CONSTRAINT')) {
        throw new AppError(409, 'ALREADY_CONFIGURED', 'A master password already exists.');
      }
      throw error;
    }

    // The plaintext key is shown to the caller once; only the wrapped DEK is stored.
    const recoveryKey = issueRecoveryKey(db, dataKey, { acknowledged: false });

    db.exec('COMMIT');
    transactionOpen = false;

    return { token: createSession(dataKey), recoveryKey };
  } catch (error) {
    if (transactionOpen) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // Preserve the original error if the rollback itself fails.
      }
    }
    throw error;
  } finally {
    if (keyEncryptionKey) keyEncryptionKey.fill(0);
    dataKey.fill(0);
  }
}

/** Verify the master password by unwrapping the data key; keep it in memory. */
async function unlockVault(masterPassword) {
  const db = await getDb();
  const config = readConfig(db);

  if (!config) {
    throw new AppError(409, 'NOT_CONFIGURED', 'Create a master password first.');
  }
  if (config.kdf.algorithm !== ARGON2ID) {
    throw new AppError(500, 'UNSUPPORTED_KDF', 'This vault uses an unsupported key derivation method.');
  }

  const salt = Buffer.from(config.kdf.salt, 'base64');
  let keyEncryptionKey;

  try {
    keyEncryptionKey = await deriveKey(masterPassword, salt, {
      memoryCost: config.kdf.memoryCost,
      timeCost: config.kdf.timeCost,
      parallelism: config.kdf.parallelism,
      keyLength: config.kdf.keyLength,
    });

    let dataKey;
    try {
      dataKey = decrypt(config.wrappedKey, keyEncryptionKey, WRAPPED_KEY_AAD);
    } catch {
      // A GCM authentication failure means the master password was wrong.
      throw new AppError(401, 'INVALID_MASTER_PASSWORD', 'Master password is incorrect.');
    }

    try {
      const recovery = await getRecoveryStatus();
      let recoveryKey;

      // Legacy vaults have no recovery record. An unacknowledged key was never
      // confirmed as saved, so it is safe to replace it during this step.
      if (!recovery.configured || !recovery.acknowledged) {
        recoveryKey = issueRecoveryKey(db, dataKey, { acknowledged: false });
      }

      return {
        token: createSession(dataKey),
        recoveryKey,
        recoveryAcknowledged: recovery.acknowledged,
      };
    } finally {
      dataKey.fill(0);
    }
  } finally {
    if (keyEncryptionKey) keyEncryptionKey.fill(0);
  }
}

function paramsFromConfig(config) {
  return {
    memoryCost: config.kdf.memoryCost,
    timeCost: config.kdf.timeCost,
    parallelism: config.kdf.parallelism,
    keyLength: config.kdf.keyLength,
  };
}

/**
 * Re-wrap the existing data key with a new master password.
 * Credentials stay encrypted with the same data key, so they keep working.
 */
async function changeMasterPassword(currentPassword, newPassword, token) {
  if (typeof currentPassword !== 'string' || currentPassword.length === 0) {
    throw new AppError(400, 'INVALID_CURRENT_PASSWORD', 'Current master password is required.');
  }

  const db = await getDb();
  const config = readConfig(db);
  if (!config) {
    throw new AppError(409, 'NOT_CONFIGURED', 'Create a master password first.');
  }

  const sessionKey = getSessionKey(token);
  if (!sessionKey) {
    throw new AppError(401, 'VAULT_LOCKED', 'Unlock the vault first.');
  }

  let currentKeyEncryptionKey;
  try {
    currentKeyEncryptionKey = await deriveKey(
      currentPassword,
      Buffer.from(config.kdf.salt, 'base64'),
      paramsFromConfig(config),
    );

    try {
      decrypt(config.wrappedKey, currentKeyEncryptionKey, WRAPPED_KEY_AAD);
    } catch {
      throw new AppError(401, 'INVALID_CURRENT_PASSWORD', 'Current master password is incorrect.');
    }
  } finally {
    if (currentKeyEncryptionKey) currentKeyEncryptionKey.fill(0);
  }

  const newSalt = crypto.randomBytes(SALT_LENGTH);
  let newKeyEncryptionKey;

  try {
    newKeyEncryptionKey = await deriveKey(newPassword, newSalt, KDF_PARAMS);
    const wrappedKey = encrypt(sessionKey, newKeyEncryptionKey, WRAPPED_KEY_AAD);
    const columns = encryptedFieldToColumns('wrapped', wrappedKey);

    const result = db.prepare(`
      UPDATE vault_config SET
        kdf_algorithm = ?, kdf_memory_cost = ?, kdf_time_cost = ?,
        kdf_parallelism = ?, kdf_key_length = ?, kdf_salt = ?,
        wrapped_algorithm = ?, wrapped_iv = ?, wrapped_ciphertext = ?,
        wrapped_auth_tag = ?, updated_at = ?
      WHERE id = ?
    `).run(
      ARGON2ID,
      KDF_PARAMS.memoryCost,
      KDF_PARAMS.timeCost,
      KDF_PARAMS.parallelism,
      KDF_PARAMS.keyLength,
      newSalt.toString('base64'),
      WRAPPED_ALGORITHM,
      columns.wrapped_iv,
      columns.wrapped_ciphertext,
      columns.wrapped_auth_tag,
      nowIso(),
      CONFIG_ID,
    );

    if (!result.changes) {
      throw new AppError(409, 'NOT_CONFIGURED', 'Create a master password first.');
    }

    // Invalidate every old session, then issue a fresh one for this change.
    clearSessions();
    return createSession(sessionKey);
  } finally {
    if (newKeyEncryptionKey) newKeyEncryptionKey.fill(0);
    sessionKey.fill(0);
  }
}

/**
 * Use a recovery key to replace the master-password wrapper without changing
 * the DEK, so all existing credentials and notes remain readable.
 */
async function recoverVault(recoveryKeyValue, newMasterPassword) {
  const db = await getDb();
  const config = readConfig(db);
  if (!config) {
    throw new AppError(409, 'NOT_CONFIGURED', 'Create a master password first.');
  }

  const dataKey = await unwrapRecoveryDataKey(recoveryKeyValue);
  const newSalt = crypto.randomBytes(SALT_LENGTH);
  let newKeyEncryptionKey;
  let transactionOpen = false;

  try {
    newKeyEncryptionKey = await deriveKey(newMasterPassword, newSalt, KDF_PARAMS);
    const wrappedKey = encrypt(dataKey, newKeyEncryptionKey, WRAPPED_KEY_AAD);
    const columns = encryptedFieldToColumns('wrapped', wrappedKey);

    db.exec('BEGIN IMMEDIATE');
    transactionOpen = true;

    const result = db.prepare(`
      UPDATE vault_config SET
        kdf_algorithm = ?, kdf_memory_cost = ?, kdf_time_cost = ?,
        kdf_parallelism = ?, kdf_key_length = ?, kdf_salt = ?,
        wrapped_algorithm = ?, wrapped_iv = ?, wrapped_ciphertext = ?,
        wrapped_auth_tag = ?, updated_at = ?
      WHERE id = ?
    `).run(
      ARGON2ID,
      KDF_PARAMS.memoryCost,
      KDF_PARAMS.timeCost,
      KDF_PARAMS.parallelism,
      KDF_PARAMS.keyLength,
      newSalt.toString('base64'),
      WRAPPED_ALGORITHM,
      columns.wrapped_iv,
      columns.wrapped_ciphertext,
      columns.wrapped_auth_tag,
      nowIso(),
      CONFIG_ID,
    );

    if (!result.changes) {
      throw new AppError(409, 'NOT_CONFIGURED', 'Create a master password first.');
    }

    // Possession of the recovery key has been proven; mark setup complete.
    db.prepare('UPDATE vault_recovery SET acknowledged = ?, updated_at = ? WHERE id = ?')
      .run(1, nowIso(), RECOVERY_ID);

    db.exec('COMMIT');
    transactionOpen = false;

    // A password reset must invalidate every previously unlocked session.
    clearSessions();
    return createSession(dataKey);
  } catch (error) {
    if (transactionOpen) {
      try {
        db.exec('ROLLBACK');
      } catch {
        // Keep the original error.
      }
    }
    throw error;
  } finally {
    if (newKeyEncryptionKey) newKeyEncryptionKey.fill(0);
    dataKey.fill(0);
  }
}

/** Generate a replacement recovery key from an authenticated session. */
async function createOrReplaceRecoveryKey(token) {
  const sessionKey = getSessionKey(token);
  if (!sessionKey) {
    throw new AppError(401, 'VAULT_LOCKED', 'Unlock the vault first.');
  }

  try {
    return await regenerateRecoveryRecord(sessionKey);
  } finally {
    sessionKey.fill(0);
  }
}

async function acknowledgeRecoveryKey(token) {
  const sessionKey = getSessionKey(token);
  if (!sessionKey) {
    throw new AppError(401, 'VAULT_LOCKED', 'Unlock the vault first.');
  }

  try {
    return await acknowledgeRecoveryRecord();
  } finally {
    sessionKey.fill(0);
  }
}

function lockVault(token) {
  deleteSession(token);
}

async function getAuthStatus(token) {
  const configured = await isConfigured();
  const recovery = await getRecoveryStatus();
  const unlocked = Boolean(token && getSessionKey(token));

  return {
    configured,
    unlocked,
    recoveryConfigured: recovery.configured,
    recoveryAcknowledged: recovery.acknowledged,
    // A confirmed recovery key is mandatory before the vault is usable.
    recoverySetupRequired: configured && unlocked && !recovery.acknowledged,
  };
}

module.exports = {
  setupVault,
  unlockVault,
  changeMasterPassword,
  recoverVault,
  createOrReplaceRecoveryKey,
  acknowledgeRecoveryKey,
  lockVault,
  getAuthStatus,
  isConfigured,
  KDF_PARAMS,
};
