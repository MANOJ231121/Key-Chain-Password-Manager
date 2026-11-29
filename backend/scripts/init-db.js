const config = require('../src/config/env');
const { connectDatabase, disconnectDatabase, TABLES } = require('../src/config/database');

async function initializeDatabase() {
  await connectDatabase();
  console.log(`[Key-Chain] SQLite database is ready at ${config.dbPath}.`);
  console.log(`[Key-Chain] Tables: ${TABLES.join(', ')}.`);
  await disconnectDatabase();
}

initializeDatabase()
  .catch((error) => {
    console.error('[Key-Chain] Database initialization failed:', error.message);
    process.exitCode = 1;
  });
