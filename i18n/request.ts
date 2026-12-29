import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";

import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;
  const [app, web] = await Promise.all([
    import(`../messages/${locale}.json`),
    import(`../messages/web-${locale}.json`),
  ]);
  return {
    locale,
    timeZone: "Asia/Kolkata",
    messages: { ...app.default, ...web.default },
  };
});
