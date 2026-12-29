import { Suspense } from "react";

import { Matching } from "@/components/matching/matching";
import { Messages } from "@/components/messages";
import { pageLocale, privateMeta } from "@/lib/page";

export const generateMetadata = privateMeta("matchTitle");

export default async function Page(props: PageProps<"/[locale]/matching">) {
  await pageLocale(props);
  return (
    <Messages groups={["match"]}>
      <Suspense>
        <Matching />
      </Suspense>
    </Messages>
  );
}
