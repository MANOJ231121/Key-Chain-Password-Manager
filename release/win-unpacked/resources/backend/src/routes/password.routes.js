const express = require('express');
const { generatePassword } = require('../controllers/password.controller');
const { requireVault } = require('../middleware/require-vault');

const router = express.Router();

router.post('/password/generate', requireVault, generatePassword);

module.exports = router;
