const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { encrypt, decrypt, KEY_LENGTH } = require('../src/security/aes-gcm');
const { deriveKey } = require('../src/security/argon2');
const {
  RECOVERY_KEY_BYTES,
  generateRecoveryKey,
  formatRecoveryKey,
  normalizeRecoveryKey,
  wrapDataKeyWithRecoveryKey,
  unwrapDataKeyWithRecoveryKey,
} = require('../src/security/recovery-key');

const FAST_PARAMS = { memoryCost: 1024, timeCost: 1, parallelism: 1, keyLength: 32 };
const AAD = 'key-chain:vault-key:v1';

const key = crypto.randomBytes(KEY_LENGTH);
const plaintext = Buffer.from('sensitive credential value', 'utf8');

test('AES-256-GCM round-trips plaintext', () => {
  const payload = encrypt(plaintext, key, AAD);
  assert.equal(Buffer.from(payload.ciphertext, 'base64').length, plaintext.length);
  assert.deepEqual(decrypt(payload, key, AAD), plaintext);
});

test('AES-256-GCM rejects a modified authentication tag', () => {
  const payload = encrypt(plaintext, key, AAD);
  const tag = Buffer.from(payload.authTag, 'base64');
  tag[0] ^= 0x01;
  payload.authTag = tag.toString('base64');

  assert.throws(() => decrypt(payload, key, AAD));
});

test('AES-256-GCM rejects a modified ciphertext', () => {
  const payload = encrypt(plaintext, key, AAD);
  const ciphertext = Buffer.from(payload.ciphertext, 'base64');
  ciphertext[0] ^= 0x01;
  payload.ciphertext = ciphertext.toString('base64');

  assert.throws(() => decrypt(payload, key, AAD));
});

test('AES-256-GCM rejects a wrong key and a wrong AAD', () => {
  const payload = encrypt(plaintext, key, AAD);
  assert.throws(() => decrypt(payload, crypto.randomBytes(32), AAD));
  assert.throws(() => decrypt(payload, key, 'key-chain:other:v1'));
});

test('every encryption uses a fresh IV', () => {
  const first = encrypt(plaintext, key, AAD);
  const second = encrypt(plaintext, key, AAD);

  assert.notEqual(first.iv, second.iv);
  assert.notEqual(first.ciphertext, second.ciphertext);
  assert.equal(Buffer.from(first.iv, 'base64').length, 12);
});

test('Argon2id derives the same key for identical inputs', async () => {
  const salt = crypto.randomBytes(16);
  const first = await deriveKey('correct horse battery staple', salt, FAST_PARAMS);
  const second = await deriveKey('correct horse battery staple', salt, FAST_PARAMS);

  assert.equal(first.length, 32);
  assert.deepEqual(first, second);
});

test('Argon2id derives different keys for different salts and passwords', async () => {
  const saltA = crypto.randomBytes(16);
  const saltB = crypto.randomBytes(16);
  const keyA = await deriveKey('correct horse battery staple', saltA, FAST_PARAMS);
  const keyB = await deriveKey('correct horse battery staple', saltB, FAST_PARAMS);
  const keyC = await deriveKey('a different master password', saltA, FAST_PARAMS);

  assert.notDeepEqual(keyA, keyB);
  assert.notDeepEqual(keyA, keyC);
});

test('recovery keys are 256-bit, grouped, and normalized safely', () => {
  const first = generateRecoveryKey();
  const second = generateRecoveryKey();

  assert.equal(first.bytes.length, RECOVERY_KEY_BYTES);
  assert.match(first.display, /^[0-9A-F]{8}(?:-[0-9A-F]{8}){7}$/);
  assert.equal(formatRecoveryKey(first.bytes), first.display);
  assert.notEqual(first.display, second.display);
  assert.deepEqual(normalizeRecoveryKey(first.display.toLowerCase()), first.bytes);
  assert.throws(() => normalizeRecoveryKey('not-a-key'));
});

test('recovery wrapper round-trips the DEK and rejects the wrong key', () => {
  const recovery = generateRecoveryKey();
  const dataKey = crypto.randomBytes(KEY_LENGTH);
  const record = wrapDataKeyWithRecoveryKey(dataKey, recovery.bytes);

  assert.equal(record.keyAlgorithm, 'hkdf-sha256');
  assert.equal(record.wrappedAlgorithm, 'aes-256-gcm');
  assert.deepEqual(unwrapDataKeyWithRecoveryKey(record, recovery.bytes), dataKey);

  const wrong = generateRecoveryKey();
  assert.throws(
    () => unwrapDataKeyWithRecoveryKey(record, wrong.bytes),
    (error) => error.code === 'INVALID_RECOVERY_KEY',
  );

  record.payload.ciphertext = Buffer.from(record.payload.ciphertext, 'base64')
    .map((byte, index) => (index === 0 ? byte ^ 1 : byte))
    .toString('base64');
  assert.throws(() => unwrapDataKeyWithRecoveryKey(record, recovery.bytes));
});
