const crypto = require('node:crypto');
const { getDb } = require('../config/database');
const {
  encryptedFieldToColumns,
  rowToEncryptedField,
} = require('../utils/encrypted-field');
const { encrypt, decrypt } = require('../security/aes-gcm');
const { AppError } = require('../utils/errors');

const AAD_PREFIX = 'key-chain:note:v1';
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SENSITIVE_FIELDS = ['title', 'content'];

function aad(id, field) {
  return `${AAD_PREFIX}:${id}:${field}`;
}

function encryptFields(input, id, key) {
  const result = {};

  for (const field of SENSITIVE_FIELDS) {
    const value = input[field] || '';
    result[field] = encrypt(Buffer.from(value, 'utf8'), key, aad(id, field));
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
      'A stored note could not be decrypted. The vault data may be damaged.',
    );
  }
}

function toView(row, key) {
  const id = row.id;

  return {
    id,
    title: decryptField(rowToEncryptedField(row, 'title'), id, 'title', key),
    content: decryptField(rowToEncryptedField(row, 'content'), id, 'content', key),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function assertValidId(id) {
  if (typeof id !== 'string' || !UUID_V4.test(id)) {
    throw new AppError(400, 'INVALID_ID', 'Invalid note id.');
  }
}

function nowIso() {
  return new Date().toISOString();
}

function columnsFor(encrypted) {
  return {
    title: encryptedFieldToColumns('title', encrypted.title),
    content: encryptedFieldToColumns('content', encrypted.content),
  };
}

async function listNotes(key) {
  const db = await getDb();
  const rows = db.prepare('SELECT * FROM notes ORDER BY updated_at DESC').all();
  return rows.map((row) => toView(row, key));
}

async function getNote(id, key) {
  assertValidId(id);
  const db = await getDb();
  const row = db.prepare('SELECT * FROM notes WHERE id = ?').get(id);

  if (!row) {
    throw new AppError(404, 'NOTE_NOT_FOUND', 'Note not found.');
  }

  return toView(row, key);
}

async function createNote(input, key) {
  const db = await getDb();
  const id = crypto.randomUUID();
  const encrypted = encryptFields(input, id, key);
  const columns = columnsFor(encrypted);
  const timestamp = nowIso();

  db.prepare(`
    INSERT INTO notes (
      id,
      title_iv, title_ciphertext, title_auth_tag,
      content_iv, content_ciphertext, content_auth_tag,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    columns.title.title_iv,
    columns.title.title_ciphertext,
    columns.title.title_auth_tag,
    columns.content.content_iv,
    columns.content.content_ciphertext,
    columns.content.content_auth_tag,
    timestamp,
    timestamp,
  );

  const row = db.prepare('SELECT * FROM notes WHERE id = ?').get(id);
  return toView(row, key);
}

async function updateNote(id, input, key) {
  assertValidId(id);
  const db = await getDb();
  const existing = db.prepare('SELECT 1 FROM notes WHERE id = ?').get(id);

  if (!existing) {
    throw new AppError(404, 'NOTE_NOT_FOUND', 'Note not found.');
  }

  const encrypted = encryptFields(input, id, key);
  const columns = columnsFor(encrypted);

  const result = db.prepare(`
    UPDATE notes SET
      title_iv = ?, title_ciphertext = ?, title_auth_tag = ?,
      content_iv = ?, content_ciphertext = ?, content_auth_tag = ?,
      updated_at = ?
    WHERE id = ?
  `).run(
    columns.title.title_iv,
    columns.title.title_ciphertext,
    columns.title.title_auth_tag,
    columns.content.content_iv,
    columns.content.content_ciphertext,
    columns.content.content_auth_tag,
    nowIso(),
    id,
  );

  if (!result.changes) {
    throw new AppError(404, 'NOTE_NOT_FOUND', 'Note not found.');
  }

  const row = db.prepare('SELECT * FROM notes WHERE id = ?').get(id);
  return toView(row, key);
}

async function deleteNote(id) {
  assertValidId(id);
  const db = await getDb();
  const result = db.prepare('DELETE FROM notes WHERE id = ?').run(id);

  if (!result.changes) {
    throw new AppError(404, 'NOTE_NOT_FOUND', 'Note not found.');
  }
}

module.exports = {
  listNotes,
  getNote,
  createNote,
  updateNote,
  deleteNote,
};
