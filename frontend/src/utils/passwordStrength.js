const COMMON_PATTERNS = [
  'password',
  'passw0rd',
  '123456',
  'qwerty',
  'letmein',
  'welcome',
  'admin123',
  'iloveyou',
  'abc123',
  'monkey',
  'dragon',
  'sunshine',
  'princess',
  'football',
  'keychain',
];

const SEQUENCES = [
  '0123456789',
  'abcdefghijklmnopqrstuvwxyz',
  'qwertyuiop',
  'asdfghjkl',
  'zxcvbnm',
];

const LEVELS = [
  { level: 1, label: 'Weak', tone: 'weak' },
  { level: 2, label: 'Medium', tone: 'medium' },
  { level: 3, label: 'Strong', tone: 'strong' },
  { level: 4, label: 'Very Strong', tone: 'very-strong' },
];

function hasSequentialPattern(password) {
  const lower = password.toLowerCase();
  for (let i = 0; i <= lower.length - 4; i += 1) {
    const chunk = lower.slice(i, i + 4);
    const reversed = chunk.split('').reverse().join('');
    if (SEQUENCES.some((seq) => seq.includes(chunk) || seq.includes(reversed))) {
      return true;
    }
  }
  return false;
}

function hasWeakPattern(password) {
  const lower = password.toLowerCase();
  if (COMMON_PATTERNS.some((pattern) => lower.includes(pattern))) {
    return true;
  }
  // Flag 4 or more identical characters in a row (e.g., "aaaa" or "1111").
  if (/(.)\1{3,}/.test(password)) {
    return true;
  }
  if (password.length >= 6 && new Set(password).size <= 3) {
    return true;
  }
  return hasSequentialPattern(password);
}

function pickSuggestion({ length, minLength, checks, weakPattern, level }) {
  if (weakPattern) {
    return 'Avoid common words, repeated characters, or sequences.';
  }
  if (length < minLength) {
    return `Use at least ${minLength} characters.`;
  }
  if (!checks.uppercase || !checks.lowercase) {
    return 'Mix uppercase and lowercase letters.';
  }
  if (!checks.numbers) {
    return 'Add numbers to make it harder to guess.';
  }
  if (!checks.special) {
    return 'Add symbols (like !@#$) for extra strength.';
  }
  if (level < 4) {
    return 'Use 16+ characters for a Very Strong password.';
  }
  return 'Great password! Hard to guess or crack.';
}

/**
 * Evaluates password strength locally on a 4-level scale:
 * Weak, Medium, Strong, Very Strong.
 * Returns null when the input is empty.
 */
export function evaluatePasswordStrength(password, { minLength = 8 } = {}) {
  if (typeof password !== 'string' || password.length === 0) {
    return null;
  }

  const length = password.length;
  const checks = {
    lowercase: /[a-z]/.test(password),
    uppercase: /[A-Z]/.test(password),
    numbers: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };

  const varietyCount = Object.values(checks).filter(Boolean).length;
  const weakPattern = hasWeakPattern(password);

  let score = 0;
  if (length >= 8) score += 1;
  if (length >= 12) score += 1;
  if (length >= 16) score += 1;

  if (varietyCount >= 2) score += 1;
  if (varietyCount >= 3) score += 1;
  if (varietyCount === 4) score += 1;

  if (weakPattern) {
    score -= 3;
  }

  let level;
  if (length < 6 || (length >= 6 && new Set(password).size <= 3) || score <= 1) {
    level = 1;
  } else if (length < 10 || score <= 3) {
    level = 2;
  } else if (score <= 5) {
    level = 3;
  } else {
    level = 4;
  }

  const meta = LEVELS[level - 1];
  const suggestion = pickSuggestion({
    length,
    minLength,
    checks,
    weakPattern,
    level,
  });

  return {
    ...meta,
    suggestion,
    checks,
  };
}
