import { useTranslations } from "next-intl";

import { formatMoney } from "@/lib/money";

/** What is paid online now, and what the pandit gets after the pooja. */
export function PaymentPlan({ now, later }: { now: number; later: number }) {
  const t = useTranslations();
  const parts = [
    ["webPayNow", now, "webPayNowBody", "bg-success-soft"],
    ["webPayAfter", later, "webPayAfterBody", "bg-accent-tint"],
  ] as const;
  return (
    <dl className="grid grid-cols-2 gap-2.5">
      {parts.map(([title, amount, body, colour]) => (
        <div key={title} className={`rounded-card p-3.5 ${colour}`}>
          <dt className="t-caption-small font-semibold text-text-primary">{t(title)}</dt>
          <dd className="t-price mt-0.5 text-text-primary">{formatMoney(amount)}</dd>
          <dd className="t-caption-small text-text-secondary">{t(body)}</dd>
        </div>
      ))}
    </dl>
  );
}
