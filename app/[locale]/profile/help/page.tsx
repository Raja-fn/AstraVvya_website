import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { TopBar } from "@/components/layout/top-bar";
import { Messages } from "@/components/messages";
import { CopyTile } from "@/components/profile/copy-tile";
import { AppCard } from "@/components/ui/card";
import { EmptyView } from "@/components/ui/states";
import { pageLocale, publicMeta } from "@/lib/page";
import { supabasePublic } from "@/lib/supabase/server";
import { fetchSupport } from "@/lib/support";

export const revalidate = 300;

export async function generateMetadata(
  props: PageProps<"/[locale]/profile/help">,
): Promise<Metadata> {
  const locale = await pageLocale(props);
  const t = await getTranslations();
  return publicMeta(locale, "/profile/help", { title: t("profileHelp") });
}

export default async function HelpPage(props: PageProps<"/[locale]/profile/help">) {
  await pageLocale(props);
  const t = await getTranslations();
  const info = await fetchSupport(supabasePublic(300));
  return (
    <Messages groups={["support"]}>
      <TopBar narrow title={t("profileHelp")} backTo="/profile" />
      <div className="page-narrow space-y-3.5 py-5">
        {!info.email && !info.phone ? (
          <EmptyView title={t("supportSoon")} message={t("supportSoonBody")} />
        ) : (
          <>
            <p>{t("supportIntro")}</p>
            <AppCard padded={false}>
              {info.email && (
                <CopyTile
                  icon="mail_outline"
                  label={t("supportEmail")}
                  value={info.email}
                  href={`mailto:${info.email}`}
                />
              )}
              {info.phone && (
                <CopyTile
                  icon="call_outlined"
                  label={t("supportPhone")}
                  value={info.phone}
                  href={`tel:${info.phone.replace(/[^\d+]/g, "")}`}
                />
              )}
            </AppCard>
            {info.hours && (
              <p className="t-caption text-text-secondary">{info.hours}</p>
            )}
          </>
        )}
      </div>
    </Messages>
  );
}
