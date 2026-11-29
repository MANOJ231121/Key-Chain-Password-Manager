const { getSessionKey } = require('../security/session');
const { extractBearerToken } = require('../utils/token');
const { AppError } = require('../utils/errors');

/**
 * Every credential/settings route will use this middleware.
 * The decrypted data key is attached to the request but never logged.
 */
function requireVault(req, res, next) {
  const token = extractBearerToken(req);
  const key = token ? getSessionKey(token) : null;

  if (!key) {
    next(new AppError(401, 'VAULT_LOCKED', 'Unlock the vault first.'));
    return;
  }

  req.token = token;
  req.vaultKey = key;
  next();
}

module.exports = {
  requireVault,
};
