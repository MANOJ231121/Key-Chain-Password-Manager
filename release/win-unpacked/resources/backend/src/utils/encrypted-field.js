/**
 * Helpers for storing AES-256-GCM payloads ({iv, ciphertext, authTag})
 * in flat SQLite columns. `prefix` is the storage prefix (for example
 * `username` or `wrapped`).
 */

function encryptedFieldToColumns(prefix, payload) {
  if (!payload) {
    return {
      [`${prefix}_iv`]: null,
      [`${prefix}_ciphertext`]: null,
      [`${prefix}_auth_tag`]: null,
    };
  }

  return {
    [`${prefix}_iv`]: payload.iv,
    [`${prefix}_ciphertext`]: payload.ciphertext,
    [`${prefix}_auth_tag`]: payload.authTag,
  };
}

function rowToEncryptedField(row, prefix) {
  if (!row || row[`${prefix}_iv`] === null || row[`${prefix}_iv`] === undefined) {
    return null;
  }

  return {
    iv: row[`${prefix}_iv`],
    ciphertext: row[`${prefix}_ciphertext`],
    authTag: row[`${prefix}_auth_tag`],
  };
}

module.exports = {
  encryptedFieldToColumns,
  rowToEncryptedField,
};
