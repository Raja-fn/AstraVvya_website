/** Money is integer paise everywhere; it becomes text only on screen. */
const whole = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const fraction = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 125000 → ₹1,250; 12550 → ₹125.50 */
export const formatMoney = (paise: number): string =>
  (paise % 100 === 0 ? whole : fraction).format(paise / 100);

const MINUTE: Record<string, string> = { hi: "मिनट", mr: "मिनिट", gu: "મિનિટ" };

/** 1500 → ₹15/min */
export const perMinute = (paise: number, lang: string): string =>
  `${formatMoney(paise)}/${MINUTE[lang] ?? "min"}`;
