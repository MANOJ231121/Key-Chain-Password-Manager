/**
 * Derive a searchable domain from a website name or URL.
 * Examples: "https://www.GitHub.com/a" -> "github.com", "GitHub.com" -> "github.com".
 */
function normalizeDomain(website) {
  const value = website.trim();
  let host = value;

  try {
    const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(value);
    host = new URL(hasScheme ? value : `https://${value}`).hostname;
  } catch {
    // A plain name such as "GitHub" is kept as-is (lower-cased below).
  }

  return host.toLowerCase().replace(/^www\./, '');
}

module.exports = {
  normalizeDomain,
};
