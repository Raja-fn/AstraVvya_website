import { Suspense } from "react";

import { MatchResultPage } from "@/components/matching/match-result";
import { Messages } from "@/components/messages";
import { pageLocale, privateMeta } from "@/lib/page";

export const generateMetadata = privateMeta("matchResultTitle");

export default async function Page(props: PageProps<"/[locale]/matching/result">) {
  await pageLocale(props);
  return (
    <Messages groups={["match", "koota", "sign", "premiumGet", "premiumPdfTitle", "pdf"]}>
      <Suspense>
        <MatchResultPage />
      </Suspense>
    </Messages>
  );
}
