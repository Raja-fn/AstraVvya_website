/** Strips the "@key" metadata from an .arb file and keeps the messages. */
export function arbToMessages(
  arb: Record<string, unknown>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(arb)) {
    if (key.startsWith("@") || typeof value !== "string") continue;
    out[key] = escapeApostrophes(value);
  }
  return out;
}

/**
 * Flutter shows apostrophes as they are, but in ICU messages one right
 * before { } < > # or | starts a quoted part, so those are doubled.
 */
export function escapeApostrophes(message: string): string {
  return message.replace(/'(?=[{}<>#|'])/g, "''");
}
