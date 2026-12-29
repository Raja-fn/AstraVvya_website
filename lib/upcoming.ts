/** Pages the app has that this site gets in a later phase. */
const UPCOMING = [
  /^profile\/pandit$/,
  /^astrologer(\/pooja(\/package)?)?$/,
];
export const isUpcoming = (path: string): boolean =>
  UPCOMING.some((p) => p.test(path));
