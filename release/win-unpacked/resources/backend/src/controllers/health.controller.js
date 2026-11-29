const config = require('../config/env');
const { getDatabaseStatus } = require('../config/database');

const startedAt = Date.now();

/**
 * GET /api/health
 * Reports process uptime and whether the local SQLite database is open.
 * A degraded database response uses HTTP 503 so monitoring can detect it.
 */
function getHealth(req, res) {
  const database = getDatabaseStatus();
  const healthy = database.state === 'connected';

  res.status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'degraded',
    database: {
      status: database.state,
      name: database.name,
    },
    uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
    timestamp: new Date().toISOString(),
    environment: config.nodeEnv,
  });
}

module.exports = {
  getHealth,
};
