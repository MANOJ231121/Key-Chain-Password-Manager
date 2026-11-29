const { AppError } = require('./errors');

const MIN_MASTER_PASSWORD_LENGTH = 12;
const MAX_MASTER_PASSWORD_LENGTH = 128;

/**
 * Master passwords are deliberately not logged, returned or stored.
 * Only the derived key material is kept after setup/unlock.
 */
function validateMasterPassword(value) {
  if (typeof value !== 'string') {
    throw new AppError(400, 'INVALID_MASTER_PASSWORD', 'Master password is required.');
  }

  if (value.length < MIN_MASTER_PASSWORD_LENGTH || value.length > MAX_MASTER_PASSWORD_LENGTH) {
    throw new AppError(
      400,
      'INVALID_MASTER_PASSWORD_FORMAT',
      `Master password must be between ${MIN_MASTER_PASSWORD_LENGTH} and ${MAX_MASTER_PASSWORD_LENGTH} characters.`,
    );
  }

  return value;
}

/** Validate the simple Notepad-style credential form. */
function validateCredentialInput(body) {
  const input = body || {};

  if (typeof input.website !== 'string' || !input.website.trim()) {
    throw new AppError(400, 'INVALID_WEBSITE', 'Website is required.');
  }
  if (input.website.trim().length > 300) {
    throw new AppError(400, 'INVALID_WEBSITE', 'Website is too long.');
  }

  if (typeof input.username !== 'string' || !input.username.trim()) {
    throw new AppError(400, 'INVALID_USERNAME', 'Username or email is required.');
  }
  if (input.username.trim().length > 320) {
    throw new AppError(400, 'INVALID_USERNAME', 'Username is too long.');
  }

  // Passwords are not trimmed: leading/trailing spaces can be intentional.
  if (typeof input.password !== 'string' || input.password.length === 0) {
    throw new AppError(400, 'INVALID_PASSWORD', 'Password is required.');
  }
  if (input.password.length > 512) {
    throw new AppError(400, 'INVALID_PASSWORD', 'Password is too long.');
  }

  const notes = input.notes === undefined || input.notes === null ? '' : input.notes;
  if (typeof notes !== 'string' || notes.length > 2000) {
    throw new AppError(400, 'INVALID_NOTES', 'Notes must be text under 2000 characters.');
  }

  return {
    website: input.website.trim(),
    username: input.username.trim(),
    password: input.password,
    notes,
  };
}

module.exports = {
  validateMasterPassword,
  validateCredentialInput,
  MIN_MASTER_PASSWORD_LENGTH,
  MAX_MASTER_PASSWORD_LENGTH,
};
