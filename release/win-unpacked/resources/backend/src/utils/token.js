/** Read the session token from the Authorization header, if present. */
function extractBearerToken(req) {
  const header = req.get('authorization');
  if (!header) return null;

  const match = /^Bearer\s+([^\s]+)$/i.exec(header.trim());
  return match ? match[1] : null;
}

module.exports = {
  extractBearerToken,
};
