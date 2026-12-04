const testDb = require('./sqlite-helper')('recovery');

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

const INITIAL = 'InitialMasterPassword123!';
const CHANGED = 'ChangedMasterPassword456!';
const RECOVERED = 'RecoveredMasterPassword789!';
const REGENERATED = 'RegeneratedMasterPassword000!';
const WRONG_KEY = '00000000-00000000-00000000-00000000-00000000-00000000-00000000-00000000';

let server;
let baseUrl;
let token;
let recoveryKey;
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

test('setup creates a recovery key and requires confirmation before use', async () => {
  const setup = await api('/api/auth/setup', {
    method: 'POST',
    body: { masterPassword: INITIAL },
  });
  assert.equal(setup.status, 201);
  token = setup.body.token;
  recoveryKey = setup.body.recoveryKey;
  assert.match(recoveryKey, /^[0-9A-F]{8}(?:-[0-9A-F]{8}){7}$/);
  assert.equal(setup.body.recoveryAcknowledged, false);

  const status = await api('/api/auth/status', { token });
  assert.equal(status.body.recoveryConfigured, true);
  assert.equal(status.body.recoveryAcknowledged, false);
  assert.equal(status.body.recoverySetupRequired, true);

  const row = getDatabase().prepare('SELECT * FROM vault_recovery WHERE id = ?').get('vault');
  assert.equal(row.acknowledged, 0);
  assert.ok(!JSON.stringify(row).includes(recoveryKey));

  const acknowledged = await api('/api/auth/recovery/acknowledge', { method: 'POST', token });
  assert.equal(acknowledged.status, 200);
  assert.equal(acknowledged.body.acknowledged, true);
});

test('recovery data is preserved across a master password change', async () => {
  const created = await api('/api/credentials', {
    method: 'POST',
    token,
    body: {
      website: 'https://vault.example',
      username: 'person@example.com',
      password: 'SecretCredential123!',
      notes: 'Must survive recovery',
    },
  });
  assert.equal(created.status, 201);
  credentialId = created.body.id;

  const changed = await api('/api/auth/change-master-password', {
    method: 'POST',
    token,
    body: { currentPassword: INITIAL, newMasterPassword: CHANGED },
  });
  assert.equal(changed.status, 200);
  token = changed.body.token;

  const status = await api('/api/auth/status', { token });
  assert.equal(status.body.recoveryAcknowledged, true);
});

test('wrong recovery keys are rejected without revealing cryptographic details', async () => {
  const malformed = await api('/api/auth/recover', {
    method: 'POST',
    body: { recoveryKey: 'short', newMasterPassword: RECOVERED },
  });
  assert.equal(malformed.status, 400);
  assert.equal(malformed.body.error.code, 'INVALID_RECOVERY_KEY');

  const wrong = await api('/api/auth/recover', {
    method: 'POST',
    body: { recoveryKey: WRONG_KEY, newMasterPassword: RECOVERED },
  });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.body.error.code, 'INVALID_RECOVERY_KEY');
  assert.ok(!JSON.stringify(wrong.body).includes('GCM'));
});

test('a valid recovery key resets the password and preserves vault data', async () => {
  const recovered = await api('/api/auth/recover', {
    method: 'POST',
    body: { recoveryKey, newMasterPassword: RECOVERED },
  });
  assert.equal(recovered.status, 200);
  const recoveredToken = recovered.body.token;
  assert.ok(recoveredToken && recoveredToken !== token);

  const oldSession = await api('/api/credentials', { token });
  assert.equal(oldSession.status, 401);

  const credential = await api(`/api/credentials/${credentialId}`, { token: recoveredToken });
  assert.equal(credential.status, 200);
  assert.equal(credential.body.password, 'SecretCredential123!');
  assert.equal(credential.body.notes, 'Must survive recovery');

  const oldPassword = await api('/api/auth/unlock', {
    method: 'POST',
    body: { masterPassword: CHANGED },
  });
  assert.equal(oldPassword.status, 401);

  const newPassword = await api('/api/auth/unlock', {
    method: 'POST',
    body: { masterPassword: RECOVERED },
  });
  assert.equal(newPassword.status, 200);
  assert.equal(newPassword.body.recoveryAcknowledged, true);
  assert.equal(newPassword.body.recoveryKey, undefined);
  token = newPassword.body.token;
});

test('regenerating a recovery key invalidates the previous key', async () => {
  const regenerated = await api('/api/auth/recovery/regenerate', { method: 'POST', token });
  assert.equal(regenerated.status, 200);
  const newKey = regenerated.body.recoveryKey;
  assert.notEqual(newKey, recoveryKey);

  const status = await api('/api/auth/status', { token });
  assert.equal(status.body.recoveryAcknowledged, false);

  const oldKeyAttempt = await api('/api/auth/recover', {
    method: 'POST',
    body: { recoveryKey, newMasterPassword: REGENERATED },
  });
  assert.equal(oldKeyAttempt.status, 401);
  assert.equal(oldKeyAttempt.body.error.code, 'INVALID_RECOVERY_KEY');

  const recovered = await api('/api/auth/recover', {
    method: 'POST',
    body: { recoveryKey: newKey, newMasterPassword: REGENERATED },
  });
  assert.equal(recovered.status, 200);
  token = recovered.body.token;
  recoveryKey = newKey;

  const stillThere = await api(`/api/credentials/${credentialId}`, { token });
  assert.equal(stillThere.body.password, 'SecretCredential123!');
});

test('a legacy vault without recovery data generates a key on authenticated unlock', async () => {
  getDatabase().prepare('DELETE FROM vault_recovery WHERE id = ?').run('vault');
  clearSessions();

  const unlocked = await api('/api/auth/unlock', {
    method: 'POST',
    body: { masterPassword: REGENERATED },
  });
  assert.equal(unlocked.status, 200);
  assert.match(unlocked.body.recoveryKey, /^[0-9A-F]{8}(?:-[0-9A-F]{8}){7}$/);
  assert.equal(unlocked.body.recoveryAcknowledged, false);

  const acknowledged = await api('/api/auth/recovery/acknowledge', {
    method: 'POST',
    token: unlocked.body.token,
  });
  assert.equal(acknowledged.status, 200);
  token = unlocked.body.token;
});

test('a database reconnect keeps authentication and recovery state intact', async () => {
  await disconnectDatabase();
  await connectDatabase();
  clearSessions();

  const status = await api('/api/auth/status');
  assert.equal(status.body.configured, true);
  assert.equal(status.body.recoveryConfigured, true);
  assert.equal(status.body.recoveryAcknowledged, true);
  assert.equal(status.body.unlocked, false);

  const unlocked = await api('/api/auth/unlock', {
    method: 'POST',
    body: { masterPassword: REGENERATED },
  });
  assert.equal(unlocked.status, 200);
  assert.equal(unlocked.body.recoveryAcknowledged, true);
  assert.equal(unlocked.body.recoveryKey, undefined);

  const credential = await api(`/api/credentials/${credentialId}`, { token: unlocked.body.token });
  assert.equal(credential.status, 200);
  assert.equal(credential.body.password, 'SecretCredential123!');
});
