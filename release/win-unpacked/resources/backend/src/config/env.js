const os = require('node:os');
const path = require('node:path');
const dotenv = require('dotenv');

// Resolve .env relative to this file, so the backend behaves the same
// whether it is started from the project root or from backend/.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const port = Number(process.env.PORT || 3001);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535');
}

// Installed builds keep the vault in the per-user Roaming AppData folder.
// DB_PATH can point at a different file for development or isolated tests.
const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
const defaultDbPath = path.join(appData, 'key-chain', 'key-chain.db');
const dbPath = path.resolve(process.env.DB_PATH || defaultDbPath);

/** @type {Readonly<{host: string, port: number, dbPath: string, nodeEnv: string}>} */
const config = Object.freeze({
  host: process.env.HOST || '127.0.0.1',
  port,
  dbPath,
  nodeEnv: process.env.NODE_ENV || 'development',
});

module.exports = config;
