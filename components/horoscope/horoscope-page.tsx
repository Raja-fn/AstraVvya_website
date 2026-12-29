import { getTranslations } from "next-intl/server";

import { TopBar } from "@/components/layout/top-bar";
import { Messages } from "@/components/messages";
import { istToday } from "@/lib/dates";
import {
  HOROSCOPE_TABS,
  readHoroscope,
  signKey,
  tabStart,
  type Horoscope,
} from "@/lib/horoscope";
import { supabasePublic } from "@/lib/supabase/server";

import { HoroscopeView } from "./horoscope-view";

/** The four readings of a sign, written into the page for search engines. */
export async function HoroscopePage({
  sign,
  lang,
}: {
  sign: number | null;
  lang: string;
}) {
  const t = await getTranslations();
  const db = supabasePublic(600);
  const today = istToday();
  const readings = await Promise.all(
    HOROSCOPE_TABS.map(({ name, period }) =>
      readHoroscope(db, {
        sign: sign ?? 1,
        period,
        start: tabStart(name, today),
        lang,
      }),
    ),
  );
  return (
    <Messages groups={["horoscope", "sign"]}>
      <TopBar
        title={
          sign ? `${t(signKey(sign))}: ${t("horoscopeTitle")}` : t("horoscopeTitle")
        }
      />
      <HoroscopeView
        sign={sign}
        today={today}
        rendered={readings.filter((r): r is Horoscope => r !== null)}
      />
    </Messages>
  );
}
