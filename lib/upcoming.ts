/** Pages the app has that this site gets in a later phase. */
const UPCOMING = [
  /^store\/(cart|checkout|orders|order-placed)$/,
  /^pooja\/bookings$/,
  /^pooja\/package\/[^/]+\/book$/,
  /^(premium|get-premium|notifications|ai-astrologer)$/,
  /^kundli(\/reading\/[^/]+)?$/,
  /^matching(\/result)?$/,
  /^chat\/session\/[^/]+$/,
  /^live\/[^/]+$/,
  /^profile\/pandit$/,
  /^astrologer(\/pooja(\/package)?)?$/,
];
export const isUpcoming = (path: string): boolean =>
  UPCOMING.some((p) => p.test(path));
