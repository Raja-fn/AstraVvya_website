/**
 * Indian numerology, copied from the app's numerology.dart: Moolank (birth
 * day), Bhagyank (whole birth date) and Naamank (name, by Chaldean letter
 * values). Each is reduced to 1 to 9.
 */
const sum = (digits: string) =>
  [...digits].reduce((total, d) => total + Number(d), 0);

export function reduceDigits(n: number): number {
  while (n > 9) n = sum(String(n));
  return n;
}

/** The birth day, reduced: "1995-03-29" gives 2. */
export const moolank = (dob: string): number =>
  reduceDigits(Number(dob.slice(8, 10)));

/** Every digit of the date, reduced: "1995-03-21" gives 3. */
export const bhagyank = (dob: string): number =>
  reduceDigits(sum(dob.replace(/\D/g, "")));

const CHALDEAN: Record<string, number> = {
  a: 1, b: 2, c: 3, d: 4, e: 5, f: 8, g: 3, h: 5, i: 1,
  j: 1, k: 2, l: 3, m: 4, n: 5, o: 7, p: 8, q: 1, r: 2,
  s: 3, t: 4, u: 6, v: 6, w: 6, x: 5, y: 1, z: 7,
};

/** The name's number, from its English letters. Null when it has none. */
export function naamank(name: string): number | null {
  const total = [...name.toLowerCase()].reduce(
    (t, c) => t + (CHALDEAN[c] ?? 0),
    0,
  );
  return total ? reduceDigits(total) : null;
}

/** The planet that rules each number. */
export const numberPlanet = (n: number): string =>
  ["sun", "moon", "jupiter", "rahu", "mercury", "venus", "ketu", "saturn", "mars"][n - 1]!;

/** Lucky weekday for each number, 1 = Monday to 7 = Sunday. */
export const numberDay = (n: number): number => [7, 1, 4, 6, 3, 5, 1, 6, 2][n - 1]!;
