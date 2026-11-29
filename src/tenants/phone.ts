/** Normalize Sri Lankan local numbers (e.g. 070 126 1966) and international phone inputs to E.164 format. */
export function normalizePhone(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const stripped = trimmed.replace(/[\s()-]/g, '');
  if (/^0\d{9}$/u.test(stripped)) {
    return '+94' + stripped.slice(1);
  }
  if (/^94\d{9}$/u.test(stripped)) {
    return '+' + stripped;
  }
  return stripped;
}

export const E164_PHONE = /^\+[1-9]\d{6,14}$/u;
