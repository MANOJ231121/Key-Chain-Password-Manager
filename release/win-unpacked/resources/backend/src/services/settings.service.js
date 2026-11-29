const { getDb } = require('../config/database');
const { AppError } = require('../utils/errors');

const DEFAULTS = Object.freeze({ autoLockMinutes: 5, theme: 'light' });
const SETTINGS_ID = 'app';

function nowIso() {
  return new Date().toISOString();
}

async function getSettings() {
  const db = await getDb();
  const row = db.prepare('SELECT * FROM app_settings WHERE id = ?').get(SETTINGS_ID);

  return {
    autoLockMinutes: row ? row.auto_lock_minutes : DEFAULTS.autoLockMinutes,
    theme: row ? row.theme : DEFAULTS.theme,
    updatedAt: row ? row.updated_at : null,
  };
}

async function updateSettings(input) {
  const data = input || {};
  const autoLockMinutes = data.autoLockMinutes === undefined ? DEFAULTS.autoLockMinutes : data.autoLockMinutes;
  const theme = data.theme === undefined ? DEFAULTS.theme : data.theme;

  if (!Number.isInteger(autoLockMinutes) || autoLockMinutes < 0 || autoLockMinutes > 1440) {
    throw new AppError(400, 'INVALID_LOCK_DURATION', 'Lock duration must be a number from 0 to 1440 minutes.');
  }
  if (theme !== 'dark' && theme !== 'light') {
    throw new AppError(400, 'INVALID_THEME', 'Theme must be dark or light.');
  }

  const db = await getDb();
  const timestamp = nowIso();
  db.prepare(`
    INSERT INTO app_settings (id, auto_lock_minutes, theme, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      auto_lock_minutes = excluded.auto_lock_minutes,
      theme = excluded.theme,
      updated_at = excluded.updated_at
  `).run(SETTINGS_ID, autoLockMinutes, theme, timestamp, timestamp);

  return getSettings();
}

module.exports = {
  getSettings,
  updateSettings,
  DEFAULTS,
};
