const express = require('express');
const authController = require('../controllers/auth.controller');
const { requireVault } = require('../middleware/require-vault');

const router = express.Router();

router.post('/auth/setup', authController.setup);
router.post('/auth/unlock', authController.unlock);
router.post('/auth/recover', authController.recover);
router.post('/auth/recovery/regenerate', requireVault, authController.regenerateRecovery);
router.post('/auth/recovery/acknowledge', requireVault, authController.acknowledgeRecovery);
router.post('/auth/change-master-password', requireVault, authController.changePassword);
router.post('/auth/lock', requireVault, authController.lock);
router.get('/auth/status', authController.status);

module.exports = router;
