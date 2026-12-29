import { Suspense } from "react";

import { KundliPage } from "@/components/kundli/kundli-page";
import { Messages } from "@/components/messages";
import { pageLocale, privateMeta } from "@/lib/page";

export const generateMetadata = privateMeta("navKundli");

export default async function Page(props: PageProps<"/[locale]/kundli">) {
  await pageLocale(props);
  return (
    <Messages groups={["kundli", "chart", "life", "matchChoose", "birthAddTitle", "birthGender", "gender", "preparingHeading", "planet", "dosha", "tithi", "paksha", "yoga", "karana", "varna", "vashya", "yoni", "gana", "nadi", "tatva", "paya", "stone", "month", "relation", "sign", "premiumGet", "premiumPdfTitle", "pdf"]}>
      <Suspense>
        <KundliPage />
      </Suspense>
    </Messages>
  );
}
