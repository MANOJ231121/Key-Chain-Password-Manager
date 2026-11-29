const testDb = require('./sqlite-helper')('credentials');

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
const { rowToEncryptedField } = require('../src/utils/encrypted-field');
const { clearSessions } = require('../src/security/session');
const { reset: resetLoginGuard } = require('../src/security/login-guard');

const MASTER = 'PhaseThreeMasterPassword123!';
let server;
let baseUrl;
let token;
let created;
let passwordCiphertextBeforeUpdate;
let passwordIvBeforeUpdate;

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

function rawCredential(id) {
  return getDatabase().prepare('SELECT * FROM credentials WHERE id = ?').get(id);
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

test('credential routes reject a locked vault', async () => {
  const list = await api('/api/credentials');
  assert.equal(list.status, 401);
  assert.equal(list.body.error.code, 'VAULT_LOCKED');

  const create = await api('/api/credentials', {
    method: 'POST',
    body: { website: 'a.com', username: 'u', password: 'p' },
  });
  assert.equal(create.status, 401);
  assert.equal(create.body.error.code, 'VAULT_LOCKED');
});

test('create encrypts sensitive fields and derives the domain', async () => {
  const input = {
    website: 'https://www.GitHub.com/manoj',
    username: 'manoj@gmail.com',
    password: 'Sup3r Secret! Pass',
    notes: 'Personal account',
  };

  const response = await api('/api/credentials', { method: 'POST', body: input, token });
  assert.equal(response.status, 201);
  assert.equal(response.body.website, input.website);
  assert.equal(response.body.domain, 'github.com');
  assert.equal(response.body.username, input.username);
  assert.equal(response.body.password, input.password);
  assert.equal(response.body.notes, input.notes);
  assert.ok(response.body.id);
  created = response.body;

  const raw = rawCredential(created.id);
  const username = rowToEncryptedField(raw, 'username');
  const password = rowToEncryptedField(raw, 'password');
  const notes = rowToEncryptedField(raw, 'notes');
  assert.ok(username.iv && username.ciphertext && username.authTag);
  assert.ok(password.iv && password.ciphertext && password.authTag);
  assert.ok(notes.iv && notes.ciphertext && notes.authTag);

  const stored = JSON.stringify(raw);
  assert.ok(!stored.includes(input.username), 'username must be encrypted');
  assert.ok(!stored.includes(input.password), 'password must be encrypted');
  assert.ok(!stored.includes(input.notes), 'notes must be encrypted');

  assert.notEqual(username.iv, password.iv);
  assert.notEqual(password.iv, notes.iv);
  passwordCiphertextBeforeUpdate = password.ciphertext;
  passwordIvBeforeUpdate = password.iv;
});

test('list and get return decrypted credentials to the unlocked client', async () => {
  const list = await api('/api/credentials', { token });
  assert.equal(list.status, 200);
  assert.equal(list.body.length, 1);
  assert.equal(list.body[0].id, created.id);
  assert.equal(list.body[0].password, created.password);

  const one = await api(`/api/credentials/${created.id}`, { token });
  assert.equal(one.status, 200);
  assert.deepEqual(one.body, created);
});

test('update re-encrypts fields with fresh IVs and removes old plaintext', async () => {
  const input = {
    website: 'gitlab.com',
    username: 'new.user@example.com',
    password: 'Another!Pass123',
    notes: 'Updated note',
  };

  const response = await api(`/api/credentials/${created.id}`, {
    method: 'PUT',
    body: input,
    token,
  });
  assert.equal(response.status, 200);
  assert.equal(response.body.domain, 'gitlab.com');
  assert.equal(response.body.username, input.username);
  assert.equal(response.body.password, input.password);
  assert.equal(response.body.notes, input.notes);

  const raw = rawCredential(created.id);
  const password = rowToEncryptedField(raw, 'password');
  const stored = JSON.stringify(raw);
  assert.ok(!stored.includes('Sup3r Secret! Pass'));
  assert.ok(!stored.includes('manoj@gmail.com'));
  assert.ok(!stored.includes('Personal account'));
  assert.notEqual(password.ciphertext, passwordCiphertextBeforeUpdate);
  assert.notEqual(password.iv, passwordIvBeforeUpdate);
});

test('invalid input and invalid ids are rejected', async () => {
  const badBody = await api('/api/credentials', {
    method: 'POST',
    body: { username: 'u', password: 'p' },
    token,
  });
  assert.equal(badBody.status, 400);
  assert.equal(badBody.body.error.code, 'INVALID_WEBSITE');

  const badId = await api('/api/credentials/not-a-valid-id', { token });
  assert.equal(badId.status, 400);
  assert.equal(badId.body.error.code, 'INVALID_ID');
});

test('locking blocks access; unlocking again restores decryption', async () => {
  const locked = await api('/api/auth/lock', { method: 'POST', token });
  assert.equal(locked.status, 200);

  const blocked = await api('/api/credentials', { token });
  assert.equal(blocked.status, 401);

  const unlocked = await api('/api/auth/unlock', {
    method: 'POST',
    body: { masterPassword: MASTER },
  });
  assert.equal(unlocked.status, 200);
  token = unlocked.body.token;

  const list = await api('/api/credentials', { token });
  assert.equal(list.status, 200);
  assert.equal(list.body.length, 1);
  assert.equal(list.body[0].password, 'Another!Pass123');
});

test('delete removes the credential', async () => {
  const deleted = await api(`/api/credentials/${created.id}`, { method: 'DELETE', token });
  assert.equal(deleted.status, 204);

  const list = await api('/api/credentials', { token });
  assert.equal(list.body.length, 0);

  const missing = await api(`/api/credentials/${created.id}`, { token });
  assert.equal(missing.status, 404);
  assert.equal(missing.body.error.code, 'CREDENTIAL_NOT_FOUND');
});

test('tampered ciphertext fails closed with a decryption error', async () => {
  const create = await api('/api/credentials', {
    method: 'POST',
    body: { website: 'example.com', username: 'user@example.com', password: 'temp-pass' },
    token,
  });
  assert.equal(create.status, 201);

  const row = rawCredential(create.body.id);
  const ciphertext = Buffer.from(row.password_ciphertext, 'base64');
  ciphertext[0] ^= 0x01;
  getDatabase().prepare('UPDATE credentials SET password_ciphertext = ? WHERE id = ?').run(
    ciphertext.toString('base64'),
    create.body.id,
  );

  const response = await api(`/api/credentials/${create.body.id}`, { token });
  assert.equal(response.status, 500);
  assert.equal(response.body.error.code, 'DECRYPTION_FAILED');
});
