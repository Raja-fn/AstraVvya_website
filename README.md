# AstraVvya website

The web version of the AstraVvya app, on the same Supabase backend. The app
in `E:\Astrologer_app` is the source of truth for wording and behaviour.

## Run it

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill it in (public keys only).
3. `npm run dev`, then open http://localhost:3000

## Commands

| Command | What it does |
| --- | --- |
| `npm run check` | Lint, typecheck and unit tests |
| `npm run build` | Production build |
| `npm run build:e2e`, then `npm run test:e2e` | Browser tests in Chrome, against a mock backend (`e2e/backend.mts`). They never touch the live database, SMS or payments. |
| `npm run import-arb` | Refreshes `messages/<lang>.json` from the app's `.arb` files |
| `npm run icons` | Rebuilds `public/icons.svg`. Run it after using a new icon. |

Web-only wording lives in `messages/web-<lang>.json`, in all four languages.
Backend changes the site needs are listed in `BACKEND_REQUESTS.md`.

## Going live

Once, by the owner:

1. Push this folder to its own private git repository and import it in Vercel.
   The defaults work.
2. In Vercel, add the variables from `.env.example`. `NEXT_PUBLIC_SITE_URL` is
   the real address, such as `https://example.com`, with no `/` at the end:
   the sitemap, link previews and sign-in all use it. Never add a secret key.
3. Supabase, Authentication, URL Configuration: add
   `https://<domain>/auth/callback` and `http://localhost:3000/auth/callback`
   to the redirect URLs.
4. Google Cloud, the OAuth web client: add `https://<domain>` to the
   authorised JavaScript origins.
5. Razorpay dashboard: add the website's domain.
6. Remove test content (pandits, poojas, posts, horoscopes) in the app's admin
   area. The website shows whatever is there.
7. On the live site, sign in by SMS and with Google, then buy something for
   ₹51 or more and refund it.
8. In Google Search Console, submit `https://<domain>/sitemap.xml`.

## Progress

- [x] 1. Foundation
- [x] 2. Sign-in and profile
- [x] 3. Public content
- [x] 4. Paying
- [x] 5. Chat and AI
- [x] 6. Pandit area
- [x] 7. Polish and launch
