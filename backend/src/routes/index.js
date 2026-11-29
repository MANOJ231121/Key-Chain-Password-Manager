const express = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const credentialRoutes = require('./credential.routes');
const passwordRoutes = require('./password.routes');
const settingsRoutes = require('./settings.routes');

const router = express.Router();

router.use(healthRoutes);
router.use(authRoutes);
router.use(credentialRoutes);
router.use(passwordRoutes);
router.use(settingsRoutes);

module.exports = router;
