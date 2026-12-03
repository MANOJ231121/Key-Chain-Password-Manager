const { getDb } = require('../config/database');
const { AppError } = require('../utils/errors');
const {
  encryptedFieldToColumns,
  rowToEncryptedField,
} = require('../utils/encrypted-field');
const {
  RECOVERY_VERSION,
  RECOVERY_KEY_ALGORITHM,
  RECOVERY_WRAPPED_ALGORITHM,
  generateRecoveryKey,
  normalizeRecoveryKey,
  wrapDataKeyWithRecoveryKey,
  unwrapDataKeyWithRecoveryKey,
} = require('../security/recovery-key');

const RECOVERY_ID = 'vault';

function nowIso() {
  return new Date().toISOString();
}

function rowToRecord(row) {
  if (!row) return null;

  return {
    version: row.version,
    keyAlgorithm: row.key_algorithm,
    salt: row.salt,
    wrappedAlgorithm: row.wrapped_algorithm,
    payload: rowToEncryptedField(row, 'wrapped'),
    acknowledged: Boolean(row.acknowledged),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function readRecovery(db) {
  return rowToRecord(
    db.prepare('SELECT * FROM vault_recovery WHERE id = ?').get(RECOVERY_ID),
  );
}

async function getRecoveryStatus() {
  const db = await getDb();
  const record = readRecovery(db);

  return {
    configured: Boolean(record),
    acknowledged: Boolean(record?.acknowledged),
  };
}

/**
 * Generate a fresh recovery key and wrap the supplied DEK with it.
 * The plaintext key is returned once and is never written to SQLite.
 */
function issueRecoveryKey(db, dataKey, { acknowledged = false } = {}) {
  const generated = generateRecoveryKey();
  let record;

  try {
    record = wrapDataKeyWithRecoveryKey(dataKey, generated.bytes);
  } finally {
    generated.bytes.fill(0);
  }

  const columns = encryptedFieldToColumns('wrapped', record.payload);
  const timestamp = nowIso();

  db.prepare(`
    INSERT INTO vault_recovery (
      id, version, key_algorithm, salt, wrapped_algorithm,
      wrapped_iv, wrapped_ciphertext, wrapped_auth_tag,
      acknowledged, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      version = excluded.version,
      key_algorithm = excluded.key_algorithm,
      salt = excluded.salt,
      wrapped_algorithm = excluded.wrapped_algorithm,
      wrapped_iv = excluded.wrapped_iv,
      wrapped_ciphertext = excluded.wrapped_ciphertext,
      wrapped_auth_tag = excluded.wrapped_auth_tag,
      acknowledged = excluded.acknowledged,
      updated_at = excluded.updated_at
  `).run(
    RECOVERY_ID,
    RECOVERY_VERSION,
    RECOVERY_KEY_ALGORITHM,
    record.salt,
    RECOVERY_WRAPPED_ALGORITHM,
    columns.wrapped_iv,
    columns.wrapped_ciphertext,
    columns.wrapped_auth_tag,
    acknowledged ? 1 : 0,
    timestamp,
    timestamp,
  );

  return generated.display;
}

async function regenerateRecoveryKey(dataKey) {
  const db = await getDb();
  return issueRecoveryKey(db, dataKey);
}

async function acknowledgeRecoveryKey() {
  const db = await getDb();
  if (!readRecovery(db)) {
    throw new AppError(409, 'RECOVERY_NOT_CONFIGURED', 'No recovery key is configured.');
  }

  db.prepare('UPDATE vault_recovery SET acknowledged = ?, updated_at = ? WHERE id = ?')
    .run(1, nowIso(), RECOVERY_ID);

  return getRecoveryStatus();
}

/** Unwrap the DEK using a recovery key. The caller owns and wipes the DEK. */
async function unwrapRecoveryDataKey(recoveryKeyValue) {
  const db = await getDb();
  const record = readRecovery(db);
  if (!record) {
    throw new AppError(409, 'RECOVERY_NOT_CONFIGURED', 'This vault has no recovery key.');
  }
  if (record.version !== RECOVERY_VERSION) {
    throw new AppError(500, 'UNSUPPORTED_RECOVERY_VERSION', 'This vault uses an unsupported recovery format.');
  }
  if (record.keyAlgorithm !== RECOVERY_KEY_ALGORITHM || record.wrappedAlgorithm !== RECOVERY_WRAPPED_ALGORITHM) {
    throw new AppError(500, 'UNSUPPORTED_RECOVERY_ALGORITHM', 'This vault uses an unsupported recovery format.');
  }

  const recoveryKeyBytes = normalizeRecoveryKey(recoveryKeyValue);
  try {
    return unwrapDataKeyWithRecoveryKey(record, recoveryKeyBytes);
  } finally {
    recoveryKeyBytes.fill(0);
  }
}

module.exports = {
  RECOVERY_ID,
  getRecoveryStatus,
  issueRecoveryKey,
  regenerateRecoveryKey,
  acknowledgeRecoveryKey,
  unwrapRecoveryDataKey,
};
