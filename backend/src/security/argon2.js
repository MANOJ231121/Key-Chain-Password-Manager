const { argon2 } = require('node:crypto');

const ARGON2ID = 'argon2id';

/**
 * Derive a 256-bit key from the master password with Argon2id.
 *
 * Node names the parameters differently from the usual Argon2 terminology:
 *   message = password, nonce = salt, memory = KiB, passes = iterations,
 *   tagLength = output bytes.
 *
 * The parameters are stored with the vault so they can be changed later
 * without invalidating existing vaults.
 */
function deriveKey(password, salt, params) {
  return new Promise((resolve, reject) => {
    argon2(
      ARGON2ID,
      {
        message: password,
        nonce: salt,
        memory: params.memoryCost,
        passes: params.timeCost,
        parallelism: params.parallelism,
        tagLength: params.keyLength,
      },
      (error, key) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(Buffer.from(key));
      },
    );
  });
}

module.exports = {
  deriveKey,
  ARGON2ID,
};
