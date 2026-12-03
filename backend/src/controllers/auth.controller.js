const { validateMasterPassword, validateRecoveryKey } = require('../utils/validation');
const { extractBearerToken } = require('../utils/token');
const loginGuard = require('../security/login-guard');
const {
  setupVault,
  unlockVault,
  changeMasterPassword,
  recoverVault,
  createOrReplaceRecoveryKey,
  acknowledgeRecoveryKey,
  lockVault,
  getAuthStatus,
} = require('../services/vault.service');

async function setup(req, res) {
  const { masterPassword } = req.body || {};
  validateMasterPassword(masterPassword);

  const { token, recoveryKey } = await setupVault(masterPassword);

  // The recovery key is shown once. No master password, DEK or stored secret
  // is returned, and the session token is never written to disk.
  res.status(201).json({
    status: 'unlocked',
    token,
    recoveryKey,
    recoveryAcknowledged: false,
  });
}

async function unlock(req, res) {
  loginGuard.assertAllowed();

  try {
    const { masterPassword } = req.body || {};
    validateMasterPassword(masterPassword);

    const { token, recoveryKey, recoveryAcknowledged } = await unlockVault(masterPassword);
    loginGuard.reset();

    res.status(200).json({
      status: 'unlocked',
      token,
      recoveryAcknowledged,
      ...(recoveryKey ? { recoveryKey } : {}),
    });
  } catch (error) {
    loginGuard.recordFailure();
    throw error;
  }
}

async function recover(req, res) {
  loginGuard.assertAllowed('recovery');

  try {
    const { recoveryKey, newMasterPassword } = req.body || {};
    validateRecoveryKey(recoveryKey);
    validateMasterPassword(newMasterPassword);

    const token = await recoverVault(recoveryKey, newMasterPassword);
    loginGuard.reset('recovery');

    res.status(200).json({ status: 'unlocked', token });
  } catch (error) {
    loginGuard.recordFailure('recovery');
    throw error;
  }
}

async function changePassword(req, res) {
  const { currentPassword, newMasterPassword } = req.body || {};
  validateMasterPassword(newMasterPassword);

  const token = await changeMasterPassword(currentPassword, newMasterPassword, req.token);
  res.status(200).json({ status: 'unlocked', token });
}

async function regenerateRecovery(req, res) {
  const recoveryKey = await createOrReplaceRecoveryKey(req.token);
  res.status(200).json({ recoveryKey });
}

async function acknowledgeRecovery(req, res) {
  const state = await acknowledgeRecoveryKey(req.token);
  res.status(200).json(state);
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
  recover,
  regenerateRecovery,
  acknowledgeRecovery,
  changePassword,
  lock,
  status,
};
