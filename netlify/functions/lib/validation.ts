export function cleanText(value: unknown, maxLength = 500): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

export function normalizePhone(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.startsWith('234') && digits.length === 13) return `0${digits.slice(3)}`;
  return digits;
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

/**
 * Formats an order sequence number into a readable code such as JAM-042.
 */
export function formatOrderCode(id: number): string {
  return `JAM-${String(id).padStart(3, '0')}`;
}

/**
 * Returns true if the given WAT (UTC+1) ISO timestamp has already passed.
 */
export function isPastWatTimestamp(watIso: string): boolean {
  const targetMs = Date.parse(watIso);
  if (Number.isNaN(targetMs)) return false;
  return Date.now() > targetMs;
}
