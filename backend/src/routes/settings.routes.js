const express = require('express');
const settingsController = require('../controllers/settings.controller');
const { requireVault } = require('../middleware/require-vault');

const router = express.Router();

router.use(requireVault);

router.get('/settings', settingsController.get);
router.put('/settings', settingsController.update);

module.exports = router;
