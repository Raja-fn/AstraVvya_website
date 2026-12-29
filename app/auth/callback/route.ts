import { NextResponse, type NextRequest } from "next/server";

import { routing } from "@/i18n/routing";
import { safeNext } from "@/lib/private-paths";
import { supabaseServer } from "@/lib/supabase/server";

/** Google sends people back here with a code to exchange for a session. */
export async function GET(request: NextRequest) {
  const [lang = "", next] = (
    request.cookies.get("av_return")?.value ?? ""
  ).split(/\|(.*)/s);
  const locale = routing.locales.find((l) => l === lang) ?? routing.defaultLocale;
  // The login page sends signed-in people on to [next].
  const login = new URL(`/${locale}/login`, request.nextUrl.origin);
  login.searchParams.set("next", safeNext(next));

  const code = request.nextUrl.searchParams.get("code");
  const failed = code
    ? (await (await supabaseServer()).auth.exchangeCodeForSession(code)).error
    : true;
  // Closing Google's page isn't an error.
  if (failed && request.nextUrl.searchParams.get("error") !== "access_denied") {
    login.searchParams.set("error", "google");
  }
  const response = NextResponse.redirect(login);
  response.cookies.delete("av_return");
  return response;
}
