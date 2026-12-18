const QUOTA_PATTERNS: readonly RegExp[] = [
  /\bOverQuotaMapError\b/i,
  /\bQuotaExceededError\b/i,
  /Maps Demo Key limit reached/i,
  /daily quota/i,
  /\bRESOURCE_EXHAUSTED\b/i,
  /\bOVER_QUERY_LIMIT\b/i,
];

function extractErrorSignals(errOrMessage: unknown): {
  text: string;
  numericStatus: number | null;
} {
  if (errOrMessage === null || errOrMessage === undefined) {
    return { text: '', numericStatus: null };
  }

  if (typeof errOrMessage === 'string') {
    return { text: errOrMessage, numericStatus: null };
  }

  if (typeof errOrMessage === 'number') {
    return { text: String(errOrMessage), numericStatus: errOrMessage };
  }

  if (typeof errOrMessage !== 'object') {
    return { text: String(errOrMessage), numericStatus: null };
  }

  const record = errOrMessage as Record<string, unknown>;
  const parts: string[] = [];
  let numericStatus: number | null = null;

  const pushString = (val: unknown) => {
    if (typeof val === 'string' && val.trim()) {
      parts.push(val);
    }
  };

  if (errOrMessage instanceof Error) {
    pushString(errOrMessage.name);
    pushString(errOrMessage.message);
  }

  for (const key of ['message', 'name', 'code', 'status', 'statusText', 'reason', 'detail']) {
    const val = record[key];
    if (typeof val === 'number' && (key === 'status' || key === 'code')) {
      numericStatus = val;
    } else {
      pushString(val);
    }
  }

  const nestedError = record.error;
  if (nestedError && typeof nestedError === 'object') {
    const nestedRecord = nestedError as Record<string, unknown>;
    for (const key of ['message', 'status', 'code', 'reason']) {
      const val = nestedRecord[key];
      if (typeof val === 'number' && (key === 'status' || key === 'code')) {
        numericStatus ??= val;
      } else {
        pushString(val);
      }
    }
  }

  if (parts.length === 0) {
    const str = String(errOrMessage);
    if (str && str !== '[object Object]' && str !== '[object Event]') {
      parts.push(str);
    }
  }

  return { text: parts.join(' '), numericStatus };
}

/**
 * Detects Google Maps Platform quota exhaustion signals across Demo Key errors,
 * JS SDK errors, Routes API errors, and HTTP 429 responses while ignoring
 * empty results (ZERO_RESULTS / NOT_FOUND / 404) or generic network/WebGL errors.
 */
export function isGoogleMapsQuotaError(errOrMessage: unknown): boolean {
  const { text, numericStatus } = extractErrorSignals(errOrMessage);

  if (numericStatus === 429) {
    return true;
  }

  if (!text) {
    return false;
  }

  for (const pattern of QUOTA_PATTERNS) {
    if (pattern.test(text)) {
      return true;
    }
  }

  if (/\b429\b/.test(text) && /\b(quota|exhausted|rate|limit|too many)\b/i.test(text)) {
    return true;
  }

  return false;
}

export function emitGmpQuotaExceededIfMatched(errOrMessage: unknown): boolean {
  if (!isGoogleMapsQuotaError(errOrMessage)) {
    return false;
  }

  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }

  return true;
}
