const BASE64_RE =
  /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
const BASE64_MIN_LENGTH = 64;

export function sanitizeBody(value: unknown, sensitiveKeys: string[]): unknown {
  const seen = new WeakSet();
  if (typeof value === 'string') {
    if (
      value.startsWith('data:') ||
      (value.length >= BASE64_MIN_LENGTH && BASE64_RE.test(value))
    ) {
      return '[BASE64_DATA]';
    }
    return value;
  }
  if (Array.isArray(value)) {
    if (seen.has(value)) return '[CIRCULAR]';
    seen.add(value);
    return value.map((v) => sanitizeBody(v, sensitiveKeys));
  }
  if (value !== null && typeof value === 'object') {
    if (seen.has(value as object)) return '[CIRCULAR]';
    seen.add(value as object);
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [
        k,
        sensitiveKeys.find((sensitiveKey) =>
          k.toLowerCase().includes(sensitiveKey),
        )
          ? '[REDACTED]'
          : sanitizeBody(v, sensitiveKeys),
      ]),
    );
  }
  return value;
}
