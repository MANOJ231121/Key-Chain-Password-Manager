import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluatePasswordStrength } from '../src/utils/passwordStrength.js';

test('returns null for empty or non-string input', () => {
  assert.equal(evaluatePasswordStrength(''), null);
  assert.equal(evaluatePasswordStrength(null), null);
  assert.equal(evaluatePasswordStrength(undefined), null);
});

test('rates short and simple passwords as Weak', () => {
  const shortResult = evaluatePasswordStrength('Ab1!');
  assert.equal(shortResult.level, 1);
  assert.equal(shortResult.label, 'Weak');

  const lettersOnly = evaluatePasswordStrength('abcdefgh');
  assert.equal(lettersOnly.level, 1);
  assert.equal(lettersOnly.label, 'Weak');
});

test('penalizes common passwords, repeats, and keyboard/number sequences', () => {
  for (const weak of [
    'password',
    'password123!',
    '12345678',
    'Pass1234',
    '4321Pass',
    'Qwerty!9',
    'aaaaaaaaaaaa',
    'ababababab',
  ]) {
    const result = evaluatePasswordStrength(weak);
    assert.equal(result.level, 1, `Expected "${weak}" to be Weak, got ${result.label}`);
    assert.equal(result.label, 'Weak');
  }
});

test('rates moderate passwords as Medium', () => {
  const result = evaluatePasswordStrength('MyDog2024');
  assert.equal(result.level, 2);
  assert.equal(result.label, 'Medium');
});

test('rates balanced passwords with 10+ chars as Strong', () => {
  const result = evaluatePasswordStrength('BlueSky2026!');
  assert.equal(result.level, 3);
  assert.equal(result.label, 'Strong');
});

test('rates long diverse passwords as Very Strong', () => {
  const result = evaluatePasswordStrength('K9#mP2$vL8@qR4!x');
  assert.equal(result.level, 4);
  assert.equal(result.label, 'Very Strong');
});

test('respects custom minLength suggestion for master password forms', () => {
  const result = evaluatePasswordStrength('MyDog2024', { minLength: 12 });
  assert.match(result.suggestion, /12/);
});
