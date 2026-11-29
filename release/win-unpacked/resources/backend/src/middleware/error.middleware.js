function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'The requested endpoint does not exist.',
    },
  });
}

// Keep logs free of request bodies: credentials must never be logged.
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  console.error('[Key-Chain backend] Request failed:', err.message);

  const status = Number.isInteger(err.status) ? err.status : 500;
  res.status(status).json({
    error: {
      code: err.code || 'INTERNAL_ERROR',
      message: status < 500 ? err.message : 'Internal server error.',
    },
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
