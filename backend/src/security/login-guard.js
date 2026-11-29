const { AppError } = require('../utils/errors');

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 30_000;
const attempts = new Map();

function prune(id) {
  const record = attempts.get(id);
  if (record && Date.now() - record.firstAt >= WINDOW_MS) {
    attempts.delete(id);
    return null;
  }
  return record || null;
}

/** Called before an unlock attempt; throws HTTP 429 during a cooldown. */
function assertAllowed(id = 'unlock') {
  const record = prune(id);
  if (!record || record.count < MAX_ATTEMPTS) return;

  const secondsLeft = Math.ceil((WINDOW_MS - (Date.now() - record.firstAt)) / 1000);
  throw new AppError(
    429,
    'TOO_MANY_ATTEMPTS',
    `Too many failed attempts. Try again in ${secondsLeft} second(s).`,
  );
}

function recordFailure(id = 'unlock') {
  const record = prune(id) || { count: 0, firstAt: Date.now() };
  record.count += 1;
  attempts.set(id, record);
}

function reset(id = 'unlock') {
  attempts.delete(id);
}

module.exports = {
  assertAllowed,
  recordFailure,
  reset,
  MAX_ATTEMPTS,
  WINDOW_MS,
};
