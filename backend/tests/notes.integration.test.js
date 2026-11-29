const testDb = require('./sqlite-helper')('notes');

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const {
  connectDatabase,
  disconnectDatabase,
  getDatabase,
  resetDatabase,
} = require('../src/config/database');
const app = require('../src/app');
const { clearSessions } = require('../src/security/session');
const { reset: resetLoginGuard } = require('../src/security/login-guard');

const MASTER = 'NotesMasterPassword123!';
let server;
let baseUrl;
let token;
let noteId;

async function api(path, { method = 'GET', body, token: authToken } = {}) {
  const headers = {};
  if (authToken) headers.authorization = `Bearer ${authToken}`;
  if (body !== undefined) headers['content-type'] = 'application/json';

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const text = await response.text();
  let json = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = text;
    }
  }

  return { status: response.status, body: json };
}

function rawNote(id) {
  return getDatabase().prepare('SELECT * FROM notes WHERE id = ?').get(id);
}

before(async () => {
  await connectDatabase();
  await resetDatabase();

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const setup = await api('/api/auth/setup', {
    method: 'POST',
    body: { masterPassword: MASTER },
  });
  assert.equal(setup.status, 201);
  token = setup.body.token;
});

after(async () => {
  clearSessions();
  resetLoginGuard();
  if (server) {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDatabase();
  testDb.remove();
});

test('note routes reject a locked vault', async () => {
  const list = await api('/api/notes');
  assert.equal(list.status, 401);
  assert.equal(list.body.error.code, 'VAULT_LOCKED');

  const create = await api('/api/notes', {
    method: 'POST',
    body: { title: 'Secret', content: 'Do not read while locked' },
  });
  assert.equal(create.status, 401);
  assert.equal(create.body.error.code, 'VAULT_LOCKED');
});

test('create encrypts title and content', async () => {
  const input = {
    title: 'Recovery codes',
    content: 'One private line\nAnother private line',
  };

  const response = await api('/api/notes', { method: 'POST', body: input, token });
  assert.equal(response.status, 201);
  assert.equal(response.body.title, input.title);
  assert.equal(response.body.content, input.content);
  assert.ok(response.body.id);
  noteId = response.body.id;

  const raw = rawNote(noteId);
  assert.ok(raw.title_iv && raw.title_ciphertext && raw.title_auth_tag);
  assert.ok(raw.content_iv && raw.content_ciphertext && raw.content_auth_tag);

  const stored = JSON.stringify(raw);
  assert.ok(!stored.includes(input.title), 'note title must be encrypted');
  assert.ok(!stored.includes(input.content), 'note content must be encrypted');
});

test('notes can be listed, fetched, and updated', async () => {
  const list = await api('/api/notes', { token });
  assert.equal(list.status, 200);
  assert.equal(list.body.length, 1);
  assert.equal(list.body[0].id, noteId);

  const fetched = await api(`/api/notes/${noteId}`, { token });
  assert.equal(fetched.status, 200);
  assert.equal(fetched.body.title, 'Recovery codes');

  const updated = await api(`/api/notes/${noteId}`, {
    method: 'PUT',
    body: { title: 'Updated recovery codes', content: 'New private content' },
    token,
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.title, 'Updated recovery codes');
  assert.equal(updated.body.content, 'New private content');

  const raw = rawNote(noteId);
  assert.ok(!JSON.stringify(raw).includes('New private content'));
});

test('tampered note content fails closed', async () => {
  const db = getDatabase();
  const raw = rawNote(noteId);
  const flipped = raw.content_ciphertext === 'AA==' ? 'AQ==' : 'AA==';
  db.prepare('UPDATE notes SET content_ciphertext = ? WHERE id = ?').run(flipped, noteId);

  const fetched = await api(`/api/notes/${noteId}`, { token });
  assert.equal(fetched.status, 500);
  assert.equal(fetched.body.error.code, 'DECRYPTION_FAILED');
});

test('note input is validated', async () => {
  const emptyTitle = await api('/api/notes', {
    method: 'POST',
    body: { title: '', content: 'text' },
    token,
  });
  assert.equal(emptyTitle.status, 400);
  assert.equal(emptyTitle.body.error.code, 'INVALID_NOTE_TITLE');

  const longContent = await api('/api/notes', {
    method: 'POST',
    body: { title: 'Long', content: 'x'.repeat(10001) },
    token,
  });
  assert.equal(longContent.status, 400);
  assert.equal(longContent.body.error.code, 'INVALID_NOTE_CONTENT');
});

test('notes can be deleted', async () => {
  const removed = await api(`/api/notes/${noteId}`, { method: 'DELETE', token });
  assert.equal(removed.status, 204);

  const list = await api('/api/notes', { token });
  assert.equal(list.status, 200);
  assert.equal(list.body.length, 0);
});
