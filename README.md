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

## Progress

- [x] 1. Foundation
- [x] 2. Sign-in and profile
- [ ] 3. Public content
- [ ] 4. Paying
- [ ] 5. Chat and AI
- [ ] 6. Pandit area
- [ ] 7. Polish and launch
