const config = require('./config/env');
const { connectDatabase, disconnectDatabase } = require('./config/database');
const app = require('./app');

async function startServer() {
  try {
    await connectDatabase();
    console.log(`[Key-Chain] Connected to SQLite database "${config.dbPath}".`);

    const server = app.listen(config.port, config.host, () => {
      console.log(`[Key-Chain] Backend listening on http://${config.host}:${config.port}`);
    });

    const shutdown = async (signal) => {
      console.log(`[Key-Chain] Received ${signal}, shutting down...`);
      server.close(async () => {
        try {
          await disconnectDatabase();
          console.log('[Key-Chain] Shutdown complete.');
          process.exit(0);
        } catch (error) {
          console.error('[Key-Chain] Error during shutdown:', error.message);
          process.exit(1);
        }
      });
    };

    process.once('SIGINT', () => shutdown('SIGINT'));
    process.once('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('[Key-Chain] Failed to start backend:', error.message);
    process.exit(1);
  }
}

startServer();
