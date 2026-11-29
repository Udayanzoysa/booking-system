export function frontendCors(): { origin: string[] } {
  const raw = process.env.FRONTEND_ORIGIN;
  if (!raw) return { origin: [] };

  const origins = raw.split(',').map((entry) => entry.trim()).filter(Boolean);
  for (const origin of origins) {
    const parsed = new URL(origin);
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== origin) {
      throw new Error('FRONTEND_ORIGIN entries must be HTTP or HTTPS origins without a trailing slash');
    }
  }
  return { origin: origins };
}
