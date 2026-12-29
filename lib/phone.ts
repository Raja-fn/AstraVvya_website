/**
 * Converts what was typed to E.164 (+919876543210), or null if it isn't
 * valid. Numbers without a country code are Indian mobile numbers.
 */
export function normalizePhone(input: string): string | null {
  const s = input.replace(/[\s\-()]/g, "");
  if (s.startsWith("+") && !s.startsWith("+91")) {
    return /^\+[1-9]\d{7,14}$/.test(s) ? s : null;
  }
  const match = /^(?:\+91|91|0)?([6-9]\d{9})$/.exec(s);
  return match ? `+91${match[1]}` : null;
}

/** "919876543210" becomes "+91 98765 43210"; others just get a "+". */
export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("91")
    ? `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`
    : `+${digits}`;
}
