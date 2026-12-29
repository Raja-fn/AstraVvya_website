import { Suspense } from "react";

import { BirthProfilePage } from "@/components/onboarding/pages";
import { Messages } from "@/components/messages";
import { pageLocale, privateMeta } from "@/lib/page";

export const generateMetadata = privateMeta("birthEditTitle");

export default async function Page(props: PageProps<"/[locale]/birth-profiles/[id]/edit">) {
  await pageLocale(props);
  return (
    <Messages groups={["birth", "place", "gender"]}>
      <Suspense>
        <BirthProfilePage id={(await props.params).id} />
      </Suspense>
    </Messages>
  );
}
