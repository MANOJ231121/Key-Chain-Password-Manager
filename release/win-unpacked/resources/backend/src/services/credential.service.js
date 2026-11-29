const crypto = require('node:crypto');
const { getDb } = require('../config/database');
const {
  encryptedFieldToColumns,
  rowToEncryptedField,
} = require('../utils/encrypted-field');
const { encrypt, decrypt } = require('../security/aes-gcm');
const { AppError } = require('../utils/errors');
const { normalizeDomain } = require('../utils/url');

const AAD_PREFIX = 'key-chain:credential:v1';
const SENSITIVE_FIELDS = ['username', 'password', 'notes'];
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Binding each field to the credential id and its name stops an attacker
// (or a bug) from swapping ciphertexts between records or fields.
function aad(id, field) {
  return `${AAD_PREFIX}:${id}:${field}`;
}

function encryptSensitiveFields(input, id, key) {
  const result = {};
  for (const field of SENSITIVE_FIELDS) {
    const value = input[field];
    result[field] = value ? encrypt(Buffer.from(value, 'utf8'), key, aad(id, field)) : null;
  }
  return result;
}

function decryptField(payload, id, field, key) {
  if (!payload) return '';

  try {
    return decrypt(payload, key, aad(id, field)).toString('utf8');
  } catch {
    throw new AppError(
      500,
      'DECRYPTION_FAILED',
      'A stored credential could not be decrypted. The vault data may be damaged.',
    );
  }
}

/** Convert a database row into the decrypted shape the unlocked UI needs. */
function toView(row, key) {
  const id = row.id;

  return {
    id,
    website: row.website,
    domain: row.domain,
    username: decryptField(rowToEncryptedField(row, 'username'), id, 'username', key),
    password: decryptField(rowToEncryptedField(row, 'password'), id, 'password', key),
    notes: decryptField(rowToEncryptedField(row, 'notes'), id, 'notes', key),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function assertValidId(id) {
  if (typeof id !== 'string' || !UUID_V4.test(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid credential id.');
  }
}

function nowIso() {
  return new Date().toISOString();
}

function fieldColumnsFor(encrypted) {
  return {
    username: encryptedFieldToColumns('username', encrypted.username),
    password: encryptedFieldToColumns('password', encrypted.password),
    notes: encryptedFieldToColumns('notes', encrypted.notes),
  };
}

async function listCredentials(key) {
  const db = await getDb();
  const rows = db.prepare('SELECT * FROM credentials ORDER BY updated_at DESC').all();
  return rows.map((row) => toView(row, key));
}

async function getCredential(id, key) {
  assertValidId(id);
  const db = await getDb();
  const row = db.prepare('SELECT * FROM credentials WHERE id = ?').get(id);

  if (!row) {
    throw new AppError(404, 'CREDENTIAL_NOT_FOUND', 'Credential not found.');
  }
  return toView(row, key);
}

async function createCredential(input, key) {
  const db = await getDb();
  const id = crypto.randomUUID();
  const encrypted = encryptSensitiveFields(input, id, key);
  const columns = fieldColumnsFor(encrypted);
  const timestamp = nowIso();

  db.prepare(`
    INSERT INTO credentials (
      id, website, domain,
      username_iv, username_ciphertext, username_auth_tag,
      password_iv, password_ciphertext, password_auth_tag,
      notes_iv, notes_ciphertext, notes_auth_tag,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    input.website,
    normalizeDomain(input.website),
    columns.username.username_iv,
    columns.username.username_ciphertext,
    columns.username.username_auth_tag,
    columns.password.password_iv,
    columns.password.password_ciphertext,
    columns.password.password_auth_tag,
    columns.notes.notes_iv,
    columns.notes.notes_ciphertext,
    columns.notes.notes_auth_tag,
    timestamp,
    timestamp,
  );

  const row = db.prepare('SELECT * FROM credentials WHERE id = ?').get(id);
  return toView(row, key);
}

async function updateCredential(id, input, key) {
  assertValidId(id);
  const db = await getDb();
  const existing = db.prepare('SELECT 1 FROM credentials WHERE id = ?').get(id);

  if (!existing) {
    throw new AppError(404, 'CREDENTIAL_NOT_FOUND', 'Credential not found.');
  }

  // Re-encrypt with fresh IVs, even if the user only changed one field.
  const encrypted = encryptSensitiveFields(input, id, key);
  const columns = fieldColumnsFor(encrypted);

  const result = db.prepare(`
    UPDATE credentials SET
      website = ?, domain = ?,
      username_iv = ?, username_ciphertext = ?, username_auth_tag = ?,
      password_iv = ?, password_ciphertext = ?, password_auth_tag = ?,
      notes_iv = ?, notes_ciphertext = ?, notes_auth_tag = ?,
      updated_at = ?
    WHERE id = ?
  `).run(
    input.website,
    normalizeDomain(input.website),
    columns.username.username_iv,
    columns.username.username_ciphertext,
    columns.username.username_auth_tag,
    columns.password.password_iv,
    columns.password.password_ciphertext,
    columns.password.password_auth_tag,
    columns.notes.notes_iv,
    columns.notes.notes_ciphertext,
    columns.notes.notes_auth_tag,
    nowIso(),
    id,
  );

  if (!result.changes) {
    throw new AppError(404, 'CREDENTIAL_NOT_FOUND', 'Credential not found.');
  }

  const row = db.prepare('SELECT * FROM credentials WHERE id = ?').get(id);
  return toView(row, key);
}

async function deleteCredential(id) {
  assertValidId(id);
  const db = await getDb();
  const result = db.prepare('DELETE FROM credentials WHERE id = ?').run(id);

  if (!result.changes) {
    throw new AppError(404, 'CREDENTIAL_NOT_FOUND', 'Credential not found.');
  }
}

module.exports = {
  listCredentials,
  getCredential,
  createCredential,
  updateCredential,
  deleteCredential,
};
