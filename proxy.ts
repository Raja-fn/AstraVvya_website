import { createServerClient } from "@supabase/ssr";
import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";

import { routing } from "./i18n/routing";
import { isPrivatePath } from "./lib/private-paths";

const intl = createMiddleware(routing);

const hasSession = (request: NextRequest) =>
  request.cookies.getAll().some((c) => /^sb-.+-auth-token/.test(c.name));

/** Language prefix, session refresh, and sign-in for private pages. */
export default async function proxy(request: NextRequest) {
  const response = intl(request);
  // A redirect to the language prefix comes back here for the rest.
  if (response.headers.has("location")) return response;

  const [, locale, ...rest] = request.nextUrl.pathname.split("/");
  const path = `/${rest.join("/")}`;

  const toLogin = () => {
    const url = new URL(`/${locale}/login`, request.url);
    url.searchParams.set("next", path + request.nextUrl.search);
    return NextResponse.redirect(url);
  };

  if (!hasSession(request)) return isPrivatePath(path) ? toLogin() : response;

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (all) => {
          for (const { name, value, options } of all) {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );
  // Refreshes an expired session and writes the new cookies.
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims && isPrivatePath(path)) return toLogin();
  return response;
}

export const config = {
  matcher: ["/((?!api|auth|_next|_vercel|.*\\..*).*)"],
};
