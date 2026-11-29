const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

/**
 * Point the backend at an isolated SQLite file for one test process.
 * Must be called before requiring any backend module that reads config.
 */
function useTestDatabase(name) {
  const dbPath = path.join(os.tmpdir(), `key-chain-${name}-${process.pid}.db`);
  process.env.DB_PATH = dbPath;

  return {
    dbPath,
    remove() {
      for (const suffix of ['', '-wal', '-shm']) {
        fs.rmSync(`${dbPath}${suffix}`, { force: true });
      }
    },
  };
}

module.exports = useTestDatabase;
