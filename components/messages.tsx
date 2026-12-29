import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import type { ReactNode } from "react";

import { pickMessages, SHARED } from "@/lib/pick-messages";

/**
 * Sends browser components only the strings they need: the shared ones and
 * those whose key starts with one of [groups] ("store" → storeTitle).
 */
export async function Messages({
  groups = [],
  children,
}: {
  groups?: string[];
  children: ReactNode;
}) {
  const all = (await getMessages()) as Record<string, string>;
  return (
    <NextIntlClientProvider messages={pickMessages(all, [...SHARED, ...groups])}>
      {children}
    </NextIntlClientProvider>
  );
}
