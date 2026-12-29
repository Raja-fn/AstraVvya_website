/** Dates and times on screen are in India time, as "28 Dec 2026, 9:05 AM". */
const ZONE = "Asia/Kolkata";

// en-GB gives the day-first order the app uses; digits stay 0-9 everywhere.
const tag = (lang: string) =>
  lang === "en" ? "en-GB" : `${lang}-IN-u-nu-latn`;

const cache = new Map<string, Intl.DateTimeFormat>();
function fmt(lang: string, options: Intl.DateTimeFormatOptions) {
  const key = lang + JSON.stringify(options);
  let f = cache.get(key);
  if (!f) cache.set(key, (f = new Intl.DateTimeFormat(tag(lang), options)));
  return f;
}

type Input = Date | string | number;
const asDate = (d: Input) => (d instanceof Date ? d : new Date(d));

function parts(d: Input, lang: string, o: Intl.DateTimeFormatOptions, tz = ZONE) {
  const out: Record<string, string> = {};
  for (const p of fmt(lang, { ...o, timeZone: tz }).formatToParts(asDate(d))) {
    out[p.type] = p.value;
  }
  return out;
}

// CLDR changed "Sep" to "Sept" for en-GB; the app shows "Sep".
const month = (m: string | undefined) => (m === "Sept" ? "Sep" : (m ?? ""));

/** "21 Mar 1995" */
export function formatDate(d: Input, lang: string, tz = ZONE): string {
  const p = parts(d, lang, { day: "numeric", month: "short", year: "numeric" }, tz);
  return `${p.day} ${month(p.month)} ${p.year}`;
}

/** "21 Mar" */
export function formatDayMonth(d: Input, lang: string, tz = ZONE): string {
  const p = parts(d, lang, { day: "numeric", month: "short" }, tz);
  return `${p.day} ${month(p.month)}`;
}

/** "Mon, 21 Mar" */
export function formatWeekday(d: Input, lang: string, tz = ZONE): string {
  const p = parts(d, lang, { weekday: "short" }, tz);
  return `${p.weekday}, ${formatDayMonth(d, lang, tz)}`;
}

/** "10:30 AM" */
export function formatTime(d: Input, _lang?: string, tz = ZONE): string {
  const p = parts(
    d,
    "en",
    { hour: "numeric", minute: "2-digit", hour12: true },
    tz,
  );
  return `${p.hour}:${p.minute} ${p.dayPeriod?.toUpperCase()}`;
}

/** "21 Mar 1995, 10:30 AM" */
export const formatDateTime = (d: Input, lang: string): string =>
  `${formatDate(d, lang)}, ${formatTime(d)}`;

/** A calendar date ("1995-03-21") as "21 Mar 1995", with no zone shift. */
export const formatDob = (date: string, lang: string): string =>
  formatDate(`${date.slice(0, 10)}T00:00:00Z`, lang, "UTC");

const NO_TIME: Record<string, string> = {
  hi: "समय पता नहीं",
  mr: "वेळ माहीत नाही",
  gu: "સમય ખબર નથી",
};

/** "10:30" or "10:30:00" as "10:30 AM"; null as "Time not known". */
export function formatTob(time: string | null, lang: string): string {
  if (!time) return NO_TIME[lang] ?? "Time not known";
  const [h = 0, m = 0] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** Today's date in India as "2026-12-28". */
export function istToday(now: Date = new Date()): string {
  const p = parts(now, "en", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return `${p.year}-${p.month}-${p.day}`;
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** "Monday, 28 December 2026" for a calendar date. */
export function formatLongDate(date: string, lang: string): string {
  const p = parts(
    `${date}T00:00:00Z`,
    lang,
    { weekday: "long", day: "numeric", month: "long", year: "numeric" },
    "UTC",
  );
  return `${p.weekday}, ${p.day} ${p.month} ${p.year}`;
}

/** "Dec" for a calendar date. */
export const monthShort = (date: string, lang: string): string =>
  month(parts(`${date}T00:00:00Z`, lang, { month: "short" }, "UTC").month);

/** The weekday's name, 1 = Monday to 7 = Sunday (0 is Sunday too). */
export const weekdayName = (day: number, lang: string): string =>
  // 5 January 2026 was a Monday.
  parts(`2026-01-${String(4 + (day || 7)).padStart(2, "0")}T00:00:00Z`, lang, { weekday: "long" }, "UTC").weekday ?? "";

/** "21 Mar, 10:30 AM" */
export const formatDayTime = (d: Input, lang: string): string =>
  `${formatDayMonth(d, lang)}, ${formatTime(d)}`;

/** "Sun, 10 Jan 2027, 6:30 AM" */
export const formatBookingTime = (d: Input, lang: string): string =>
  `${parts(d, lang, { weekday: "short" }).weekday}, ${formatDateTime(d, lang)}`;
