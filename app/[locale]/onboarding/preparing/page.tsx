import { Suspense } from "react";

import { PreparingKundli } from "@/components/onboarding/pages";
import { Messages } from "@/components/messages";
import { pageLocale, privateMeta } from "@/lib/page";

export const generateMetadata = privateMeta("preparingTitle");

export default async function Page(props: PageProps<"/[locale]/onboarding/preparing">) {
  await pageLocale(props);
  return (
    <Messages groups={["preparing"]}>
      <Suspense>
        <PreparingKundli />
      </Suspense>
    </Messages>
  );
}
