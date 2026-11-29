const crypto = require('node:crypto');

// Session tokens and unwrapped data keys live only in this process's memory.
// Restarting the backend means the vault starts locked again.
const sessions = new Map();

function createSession(dataKey) {
  const token = crypto.randomBytes(32).toString('base64url');
  sessions.set(token, {
    key: Buffer.from(dataKey),
    createdAt: Date.now(),
  });
  return token;
}

function getSessionKey(token) {
  const session = sessions.get(token);
  return session ? Buffer.from(session.key) : null;
}

function deleteSession(token) {
  const session = sessions.get(token);
  if (session) session.key.fill(0);
  return sessions.delete(token);
}

function clearSessions() {
  for (const session of sessions.values()) session.key.fill(0);
  sessions.clear();
}

module.exports = {
  createSession,
  getSessionKey,
  deleteSession,
  clearSessions,
};
