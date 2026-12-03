const crypto = require('node:crypto');
const { AppError } = require('../utils/errors');
const { encrypt, decrypt, KEY_LENGTH } = require('./aes-gcm');

const RECOVERY_VERSION = 1;
const RECOVERY_KEY_ALGORITHM = 'hkdf-sha256';
const RECOVERY_WRAPPED_ALGORITHM = 'aes-256-gcm';
const RECOVERY_KEY_BYTES = 32;
const RECOVERY_SALT_BYTES = 16;
const HKDF_DIGEST = 'sha256';
const HKDF_INFO = Buffer.from('key-chain:recovery-key:v1', 'utf8');
const WRAPPED_KEY_AAD = 'key-chain:recovery-wrap:v1';
const GROUP_LENGTH = 8;

/** Generate a unique 256-bit recovery key. The raw bytes must never be stored. */
function generateRecoveryKey() {
  const bytes = crypto.randomBytes(RECOVERY_KEY_BYTES);
  return { bytes, display: formatRecoveryKey(bytes) };
}

/** Display format: 8 groups of 8 uppercase hex characters. */
function formatRecoveryKey(bytes) {
  if (!Buffer.isBuffer(bytes) || bytes.length !== RECOVERY_KEY_BYTES) {
    throw new TypeError('A 32-byte recovery key is required.');
  }

  return bytes.toString('hex').toUpperCase().match(/.{1,8}/g).join('-');
}

/** Accept grouped, spaced, lowercase, or compact input and return raw bytes. */
function normalizeRecoveryKey(value) {
  if (typeof value !== 'string') {
    throw new AppError(400, 'INVALID_RECOVERY_KEY', 'Enter your recovery key.');
  }

  const compact = value.replace(/[\s-]/g, '').toUpperCase();
  if (!new RegExp(`^[0-9A-F]{${RECOVERY_KEY_BYTES * 2}}$`).test(compact)) {
    throw new AppError(400, 'INVALID_RECOVERY_KEY', 'Enter the complete recovery key.');
  }

  return Buffer.from(compact, 'hex');
}

/** HKDF is appropriate here because the recovery key already has 256 bits of entropy. */
function deriveRecoveryKeyEncryptionKey(recoveryKeyBytes, salt) {
  if (!Buffer.isBuffer(recoveryKeyBytes) || recoveryKeyBytes.length !== RECOVERY_KEY_BYTES) {
    throw new TypeError('A 32-byte recovery key is required.');
  }
  if (!Buffer.isBuffer(salt) || salt.length !== RECOVERY_SALT_BYTES) {
    throw new TypeError('A 16-byte recovery salt is required.');
  }

  return Buffer.from(crypto.hkdfSync(HKDF_DIGEST, recoveryKeyBytes, salt, HKDF_INFO, KEY_LENGTH));
}

/** Wrap the existing DEK with a key derived from the recovery key. */
function wrapDataKeyWithRecoveryKey(dataKey, recoveryKeyBytes) {
  if (!Buffer.isBuffer(dataKey) || dataKey.length !== KEY_LENGTH) {
    throw new TypeError('A 32-byte data key is required.');
  }

  const salt = crypto.randomBytes(RECOVERY_SALT_BYTES);
  let keyEncryptionKey;

  try {
    keyEncryptionKey = deriveRecoveryKeyEncryptionKey(recoveryKeyBytes, salt);
    const payload = encrypt(dataKey, keyEncryptionKey, WRAPPED_KEY_AAD);

    return {
      version: RECOVERY_VERSION,
      keyAlgorithm: RECOVERY_KEY_ALGORITHM,
      salt: salt.toString('base64'),
      wrappedAlgorithm: RECOVERY_WRAPPED_ALGORITHM,
      payload,
    };
  } finally {
    if (keyEncryptionKey) keyEncryptionKey.fill(0);
  }
}

/** Unwrap the DEK. Authentication failure means the recovery key was wrong. */
function unwrapDataKeyWithRecoveryKey(record, recoveryKeyBytes) {
  const salt = Buffer.from(record.salt, 'base64');
  let keyEncryptionKey;

  try {
    keyEncryptionKey = deriveRecoveryKeyEncryptionKey(recoveryKeyBytes, salt);
    return decrypt(record.payload, keyEncryptionKey, WRAPPED_KEY_AAD);
  } catch {
    throw new AppError(401, 'INVALID_RECOVERY_KEY', 'The recovery key is incorrect.');
  } finally {
    if (keyEncryptionKey) keyEncryptionKey.fill(0);
  }
}

module.exports = {
  RECOVERY_VERSION,
  RECOVERY_KEY_ALGORITHM,
  RECOVERY_WRAPPED_ALGORITHM,
  RECOVERY_KEY_BYTES,
  RECOVERY_SALT_BYTES,
  generateRecoveryKey,
  formatRecoveryKey,
  normalizeRecoveryKey,
  deriveRecoveryKeyEncryptionKey,
  wrapDataKeyWithRecoveryKey,
  unwrapDataKeyWithRecoveryKey,
};
