import { Suspense } from "react";

import { Login } from "@/components/auth/login";
import { Messages } from "@/components/messages";
import { pageLocale, privateMeta } from "@/lib/page";

export const generateMetadata = privateMeta("webSignIn");

export default async function Page(props: PageProps<"/[locale]/login">) {
  await pageLocale(props);
  return (
    <Messages groups={["login", "addressPhone"]}>
      <Suspense>
        <Login />
      </Suspense>
    </Messages>
  );
}
