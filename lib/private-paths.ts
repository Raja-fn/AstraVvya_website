/** Pages that need a signed-in user (paths without the language prefix). */
const PRIVATE = [
  /^\/onboarding(\/|$)/,
  /^\/birth-profiles(\/|$)/,
  /^\/profile$/,
  /^\/profile\/pandit$/,
  /^\/chat\/session(\/|$)/,
  /^\/ai-astrologer$/,
  /^\/kundli(\/|$)/,
  /^\/matching(\/|$)/,
  /^\/store\/(checkout|orders|order-placed)$/,
  /^\/pooja\/bookings$/,
  /^\/pooja\/package\/[^/]+\/book$/,
  /^\/community\/new$/,
  /^\/live\/[^/]+$/,
  /^\/notifications$/,
  /^\/astrologer(\/|$)/,
];

export const isPrivatePath = (path: string): boolean =>
  PRIVATE.some((p) => p.test(path));

/** Only paths on this site, so ?next= can't send people elsewhere. */
export function safeNext(next: string | null | undefined): string {
  return next && /^\/(?![/\\])/.test(next) && !/[\\\n\r\t]/.test(next)
    ? next
    : "/";
}
