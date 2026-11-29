const testDb = require('./sqlite-helper')('extensions');

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const {
  connectDatabase,
  disconnectDatabase,
  resetDatabase,
} = require('../src/config/database');
const app = require('../src/app');
const { clearSessions } = require('../src/security/session');
const { reset: resetLoginGuard } = require('../src/security/login-guard');

const FIRST = 'FirstMasterPassword123!';
const SECOND = 'SecondMasterPassword456!';
let server;
let baseUrl;
let token;
let credentialId;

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

before(async () => {
  await connectDatabase();
  await resetDatabase();

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const setup = await api('/api/auth/setup', { method: 'POST', body: { masterPassword: FIRST } });
  assert.equal(setup.status, 201);
  token = setup.body.token;

  const created = await api('/api/credentials', {
    method: 'POST',
    body: {
      website: 'https://example.com',
      username: 'person@example.com',
      password: 'KeepThisPassword123!',
      notes: 'Keep this note',
    },
    token,
  });
  assert.equal(created.status, 201);
  credentialId = created.body.id;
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

test('password generator uses selected character sets and rejects empty selection', async () => {
  const generated = await api('/api/password/generate', {
    method: 'POST',
    body: { length: 20, uppercase: true, lowercase: true, numbers: true, special: false },
    token,
  });

  assert.equal(generated.status, 200);
  assert.equal(generated.body.password.length, 20);
  assert.match(generated.body.password, /[A-Z]/);
  assert.match(generated.body.password, /[a-z]/);
  assert.match(generated.body.password, /[0-9]/);
  assert.doesNotMatch(generated.body.password, /[!@#$%^&*()\-_=+\[\]{};:,.?]/);

  const empty = await api('/api/password/generate', {
    method: 'POST',
    body: { length: 20, uppercase: false, lowercase: false, numbers: false, special: false },
    token,
  });
  assert.equal(empty.status, 400);
  assert.equal(empty.body.error.code, 'NO_CHARACTER_SET');
});

test('settings can be read and updated', async () => {
  const initial = await api('/api/settings', { token });
  assert.equal(initial.status, 200);
  assert.equal(initial.body.autoLockMinutes, 5);
  assert.equal(initial.body.theme, 'light');

  const updated = await api('/api/settings', {
    method: 'PUT',
    body: { autoLockMinutes: 15, theme: 'light' },
    token,
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.autoLockMinutes, 15);
  assert.equal(updated.body.theme, 'light');

  const invalid = await api('/api/settings', {
    method: 'PUT',
    body: { autoLockMinutes: -1, theme: 'dark' },
    token,
  });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.error.code, 'INVALID_LOCK_DURATION');
});

test('changing the master password keeps credentials decryptable and invalidates old sessions', async () => {
  const wrongCurrent = await api('/api/auth/change-master-password', {
    method: 'POST',
    body: { currentPassword: 'WrongCurrentPassword1!', newMasterPassword: SECOND },
    token,
  });
  assert.equal(wrongCurrent.status, 401);
  assert.equal(wrongCurrent.body.error.code, 'INVALID_CURRENT_PASSWORD');

  const changed = await api('/api/auth/change-master-password', {
    method: 'POST',
    body: { currentPassword: FIRST, newMasterPassword: SECOND },
    token,
  });
  assert.equal(changed.status, 200);
  const newToken = changed.body.token;
  assert.ok(newToken && newToken !== token);

  const oldSession = await api('/api/credentials', { token });
  assert.equal(oldSession.status, 401);

  const stillThere = await api(`/api/credentials/${credentialId}`, { token: newToken });
  assert.equal(stillThere.status, 200);
  assert.equal(stillThere.body.password, 'KeepThisPassword123!');
  assert.equal(stillThere.body.notes, 'Keep this note');

  const oldPassword = await api('/api/auth/unlock', {
    method: 'POST',
    body: { masterPassword: FIRST },
  });
  assert.equal(oldPassword.status, 401);

  const newPassword = await api('/api/auth/unlock', {
    method: 'POST',
    body: { masterPassword: SECOND },
  });
  assert.equal(newPassword.status, 200);
});
