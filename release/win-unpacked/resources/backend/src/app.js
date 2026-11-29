const express = require('express');
const routes = require('./routes');
const { restrictOrigin } = require('./middleware/restrict-origin');
const { notFoundHandler, errorHandler } = require('./middleware/error.middleware');

const app = express();

// The backend is a local service; hiding Express gives a slightly smaller
// fingerprint and keeps responses consistent with the Electron IPC layer.
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));
app.use('/api', restrictOrigin);

app.use('/api', routes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
