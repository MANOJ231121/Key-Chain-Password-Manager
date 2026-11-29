const config = require('../config/env');
const { AppError } = require('../utils/errors');

const allowedOrigins = new Set([
  `http://${config.host}:${config.port}`,
  `http://localhost:${config.port}`,
  'null', // non-HTTP clients / sandboxed pages
  'file://', // Electron file origin (Phase 5)
]);

/** Local-only guard: reject browsers from unrelated sites calling the API. */
function restrictOrigin(req, res, next) {
  const origin = req.get('origin');
  if (!origin || allowedOrigins.has(origin)) {
    next();
    return;
  }

  next(new AppError(403, 'ORIGIN_NOT_ALLOWED', 'This origin may not call the local API.'));
}

module.exports = {
  restrictOrigin,
};
