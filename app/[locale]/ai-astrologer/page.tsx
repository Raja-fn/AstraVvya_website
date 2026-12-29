import { Suspense } from "react";

import { AiAstrologer } from "@/components/ai/ai-astrologer";
import { Messages } from "@/components/messages";
import { pageLocale, privateMeta } from "@/lib/page";

export const generateMetadata = privateMeta("serviceAi");

export default async function Page(props: PageProps<"/[locale]/ai-astrologer">) {
  await pageLocale(props);
  return (
    <Messages groups={["ai", "serviceAi", "preparingHeading", "premiumGet", "chatSend"]}>
      <Suspense>
        <AiAstrologer />
      </Suspense>
    </Messages>
  );
}
