import { getTranslations } from "next-intl/server";

import { TopBar } from "@/components/layout/top-bar";
import { SecondaryButton } from "@/components/ui/buttons";
import { EmptyView } from "@/components/ui/states";
import { supabasePublic } from "@/lib/supabase/server";
import { fetchSupport, LEGAL_URLS } from "@/lib/support";

/** The text published in app_config, or a link to the published page. */
export async function LegalPage({ page }: { page: "terms" | "privacy" }) {
  const t = await getTranslations();
  const info = await fetchSupport(supabasePublic(300)).catch(() => null);
  const text = info?.[page];
  const title = t(page === "terms" ? "profileTerms" : "profilePrivacy");
  return (
    <>
      <TopBar narrow title={title} backTo="/profile" />
      <div className="page-narrow py-5">
        {text ? (
          <>
            <div className="mb-6 whitespace-pre-line">{text}</div>
            <SecondaryButton
              icon="open_in_new"
              label={t("legalOpenWebsite")}
              href={LEGAL_URLS[page]}
            />
          </>
        ) : (
          <EmptyView
            title={t("legalReadOnline")}
            message={t("legalOpensInBrowser", { page: title })}
            actionLabel={t("legalOpenWebsite")}
            actionHref={LEGAL_URLS[page]}
          />
        )}
      </div>
    </>
  );
}
