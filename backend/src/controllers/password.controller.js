const crypto = require('node:crypto');
const { AppError } = require('../utils/errors');

const CHARSETS = {
  uppercase: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lowercase: 'abcdefghijklmnopqrstuvwxyz',
  numbers: '0123456789',
  special: '!@#$%^&*()-_=+[]{};:,.?',
};
const OPTION_KEYS = Object.keys(CHARSETS);

function generatePassword(req, res) {
  const input = req.body || {};
  const length = input.length === undefined ? 16 : input.length;

  if (!Number.isInteger(length) || length < 8 || length > 64) {
    throw new AppError(400, 'INVALID_LENGTH', 'Password length must be between 8 and 64.');
  }

  const enabled = {};
  for (const key of OPTION_KEYS) {
    const value = input[key] === undefined ? key !== 'special' : input[key];
    if (typeof value !== 'boolean') {
      throw new AppError(400, 'INVALID_OPTIONS', `${key} must be true or false.`);
    }
    enabled[key] = value;
  }

  const activeSets = OPTION_KEYS.filter((key) => enabled[key]).map((key) => CHARSETS[key]);
  if (activeSets.length === 0) {
    throw new AppError(400, 'NO_CHARACTER_SET', 'Select at least one character set.');
  }

  const charset = activeSets.join('');
  const characters = [];

  // Guarantee one character from each selected set, then fill the rest.
  for (const set of activeSets) {
    characters.push(set[crypto.randomInt(0, set.length)]);
  }
  while (characters.length < length) {
    characters.push(charset[crypto.randomInt(0, charset.length)]);
  }

  // Unbiased Fisher-Yates shuffle using the crypto API.
  for (let i = characters.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    [characters[i], characters[j]] = [characters[j], characters[i]];
  }

  res.status(200).json({ password: characters.join('') });
}

module.exports = {
  generatePassword,
  CHARSETS,
};
