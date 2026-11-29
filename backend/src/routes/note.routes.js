const express = require('express');
const noteController = require('../controllers/note.controller');
const { requireVault } = require('../middleware/require-vault');

const router = express.Router();

// Notes use the unlocked vault key just like credentials.
router.use(requireVault);

router.get('/notes', noteController.list);
router.get('/notes/:id', noteController.getById);
router.post('/notes', noteController.create);
router.put('/notes/:id', noteController.update);
router.delete('/notes/:id', noteController.remove);

module.exports = router;
