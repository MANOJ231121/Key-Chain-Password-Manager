const express = require('express');
const credentialController = require('../controllers/credential.controller');
const { requireVault } = require('../middleware/require-vault');

const router = express.Router();

// All credential operations require an unlocked vault session.
router.use(requireVault);

router.get('/credentials', credentialController.list);
router.get('/credentials/:id', credentialController.getById);
router.post('/credentials', credentialController.create);
router.put('/credentials/:id', credentialController.update);
router.delete('/credentials/:id', credentialController.remove);

module.exports = router;
