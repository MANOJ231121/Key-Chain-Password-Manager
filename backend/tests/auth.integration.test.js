const testDb = require('./sqlite-helper')('auth');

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

const MASTER = 'CorrectHorseBatteryStaple42!';
let server;
let baseUrl;

async function api(path, { method = 'GET', token, body, origin } = {}) {
  const headers = {};
  if (token) headers.authorization = `Bearer ${token}`;
  if (origin) headers.origin = origin;
  if (body !== undefined) headers['content-type'] = 'application/json';

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const text = await response.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: response.status, body: json };
}

before(async () => {
  await connectDatabase();
  await resetDatabase();

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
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

test('vault starts unconfigured and locked', async () => {
  const response = await api('/api/auth/status');
  assert.equal(response.status, 200);
  assert.deepEqual(response.body, {
    configured: false,
    unlocked: false,
    recoveryConfigured: false,
    recoveryAcknowledged: false,
    recoverySetupRequired: false,
  });
});

test('setup rejects a short master password', async () => {
  const response = await api('/api/auth/setup', {
    method: 'POST',
    body: { masterPassword: 'short' },
  });
  assert.equal(response.status, 400);
  assert.equal(response.body.error.code, 'INVALID_MASTER_PASSWORD_FORMAT');
});

test('setup stores only wrapped key material and returns a session token', async () => {
  const response = await api('/api/auth/setup', {
    method: 'POST',
    body: { masterPassword: MASTER },
  });

  assert.equal(response.status, 201);
  assert.deepEqual(Object.keys(response.body).sort(), [
    'recoveryAcknowledged',
    'recoveryKey',
    'status',
    'token',
  ]);
  assert.equal(response.body.status, 'unlocked');
  assert.equal(response.body.recoveryAcknowledged, false);
  assert.match(response.body.recoveryKey, /^[0-9A-F]{8}(?:-[0-9A-F]{8}){7}$/);
  assert.ok(response.body.token.length > 40);

  const row = getDatabase().prepare('SELECT * FROM vault_config WHERE id = ?').get('vault');
  assert.ok(row);
  assert.equal(row.kdf_algorithm, 'argon2id');
  assert.equal(Buffer.from(row.kdf_salt, 'base64').length, 16);
  const wrappedKey = rowToEncryptedField(row, 'wrapped');
  assert.equal(Buffer.from(wrappedKey.ciphertext, 'base64').length, 32);
  assert.equal(row.wrapped_algorithm, 'aes-256-gcm');

  const stored = JSON.stringify(row);
  assert.ok(!stored.includes(MASTER), 'master password must not be stored');
  assert.ok(!stored.includes(response.body.token), 'session token must not be stored');

  const recoveryRow = getDatabase()
    .prepare('SELECT * FROM vault_recovery WHERE id = ?')
    .get('vault');
  assert.ok(recoveryRow);
  assert.equal(recoveryRow.acknowledged, 0);
  assert.equal(Buffer.from(recoveryRow.wrapped_ciphertext, 'base64').length, 32);
  assert.ok(!JSON.stringify(recoveryRow).includes(response.body.recoveryKey));

  const acknowledged = await api('/api/auth/recovery/acknowledge', {
    method: 'POST',
    token: response.body.token,
  });
  assert.equal(acknowledged.status, 200);
  assert.deepEqual(acknowledged.body, {
    configured: true,
    acknowledged: true,
  });
});

test('setup cannot be repeated', async () => {
  const response = await api('/api/auth/setup', {
    method: 'POST',
    body: { masterPassword: 'AnotherVeryStrongPassword123!' },
  });
  assert.equal(response.status, 409);
  assert.equal(response.body.error.code, 'ALREADY_CONFIGURED');
});

test('unlock rejects a wrong master password', async () => {
  const response = await api('/api/auth/unlock', {
    method: 'POST',
    body: { masterPassword: 'ThisIsTheWrongPassword123!' },
  });
  assert.equal(response.status, 401);
  assert.equal(response.body.error.code, 'INVALID_MASTER_PASSWORD');
});

test('correct unlock returns a fresh session and status reflects the token', async () => {
  const response = await api('/api/auth/unlock', {
    method: 'POST',
    body: { masterPassword: MASTER },
  });
  assert.equal(response.status, 200);
  assert.deepEqual(Object.keys(response.body).sort(), [
    'recoveryAcknowledged',
    'status',
    'token',
  ]);
  assert.equal(response.body.recoveryAcknowledged, true);
  assert.ok(response.body.token.length > 40);

  const unlocked = await api('/api/auth/status', { token: response.body.token });
  assert.deepEqual(unlocked.body, {
    configured: true,
    unlocked: true,
    recoveryConfigured: true,
    recoveryAcknowledged: true,
    recoverySetupRequired: false,
  });

  const locked = await api('/api/auth/status');
  assert.deepEqual(locked.body, {
    configured: true,
    unlocked: false,
    recoveryConfigured: true,
    recoveryAcknowledged: true,
    recoverySetupRequired: false,
  });
});

test('lock requires a token and invalidates it', async () => {
  const unlocked = await api('/api/auth/unlock', {
    method: 'POST',
    body: { masterPassword: MASTER },
  });
  const token = unlocked.body.token;

  const denied = await api('/api/auth/lock', { method: 'POST' });
  assert.equal(denied.status, 401);
  assert.equal(denied.body.error.code, 'VAULT_LOCKED');

  const locked = await api('/api/auth/lock', { method: 'POST', token });
  assert.equal(locked.status, 200);
  assert.deepEqual(locked.body, { status: 'locked' });

  const status = await api('/api/auth/status', { token });
  assert.equal(status.body.unlocked, false);
});

test('unrelated origins are rejected', async () => {
  const denied = await api('/api/auth/status', { origin: 'https://evil.example' });
  assert.equal(denied.status, 403);
  assert.equal(denied.body.error.code, 'ORIGIN_NOT_ALLOWED');

  const allowed = await api('/api/auth/status', { origin: 'http://127.0.0.1:3001' });
  assert.equal(allowed.status, 200);
});

test('too many failed unlock attempts trigger a temporary cooldown', async () => {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const wrong = await api('/api/auth/unlock', {
      method: 'POST',
      body: { masterPassword: 'DefinitelyTheWrongPassword123!' },
    });
    assert.equal(wrong.status, 401);
  }

  const blocked = await api('/api/auth/unlock', {
    method: 'POST',
    body: { masterPassword: MASTER },
  });
  assert.equal(blocked.status, 429);
  assert.equal(blocked.body.error.code, 'TOO_MANY_ATTEMPTS');
});
