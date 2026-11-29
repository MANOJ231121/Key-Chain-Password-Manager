const { validateMasterPassword } = require('../utils/validation');
const { extractBearerToken } = require('../utils/token');
const loginGuard = require('../security/login-guard');
const {
  setupVault,
  unlockVault,
  changeMasterPassword,
  lockVault,
  getAuthStatus,
} = require('../services/vault.service');

async function setup(req, res) {
  const { masterPassword } = req.body || {};
  validateMasterPassword(masterPassword);

  const token = await setupVault(masterPassword);

  // Only a session token is returned - never the master password or any key.
  res.status(201).json({ status: 'unlocked', token });
}

async function unlock(req, res) {
  loginGuard.assertAllowed();

  try {
    const { masterPassword } = req.body || {};
    validateMasterPassword(masterPassword);

    const token = await unlockVault(masterPassword);
    loginGuard.reset();

    res.status(200).json({ status: 'unlocked', token });
  } catch (error) {
    loginGuard.recordFailure();
    throw error;
  }
}

async function changePassword(req, res) {
  const { currentPassword, newMasterPassword } = req.body || {};
  validateMasterPassword(newMasterPassword);

  const token = await changeMasterPassword(currentPassword, newMasterPassword, req.token);
  res.status(200).json({ status: 'unlocked', token });
}

async function lock(req, res) {
  lockVault(req.token);
  res.status(200).json({ status: 'locked' });
}

async function status(req, res) {
  const state = await getAuthStatus(extractBearerToken(req));
  res.status(200).json(state);
}

module.exports = {
  setup,
  unlock,
  changePassword,
  lock,
  status,
};
