import { Suspense } from "react";

import { OnboardingDetails } from "@/components/onboarding/pages";
import { Messages } from "@/components/messages";
import { pageLocale, privateMeta } from "@/lib/page";

export const generateMetadata = privateMeta("birthHeadingSelf");

export default async function Page(props: PageProps<"/[locale]/onboarding/birth-details">) {
  await pageLocale(props);
  return (
    <Messages groups={["birth", "place", "gender", "profileLogOut", "logout"]}>
      <Suspense>
        <OnboardingDetails />
      </Suspense>
    </Messages>
  );
}
