# Backend requests

Changes the website needs in `E:\Astrologer_app\supabase`. Nothing here has
been made; the owner makes them in the app project.

## 1. `create-premium-order` (Razorpay)

- **What:** a server function that starts a monthly Premium purchase for the
  web and answers in the same shape as `create-store-order`, with a
  `subscription_id`. The Razorpay webhook then adds a `subscriptions` row
  with platform `razorpay`.
- **Why:** the app sells Premium through Google Play billing, which a website
  can't use.
- **Page:** `/premium`, `/get-premium`. Until then they will point to the
  Android app.

## 2. Panchang and Muhurat for signed-out visitors

- **What:** let the `panchang` function answer without a signed-in user (it
  uses `withSupabase({ auth: "user" })` today). It stores nothing and reads
  no user data. Please add a rate limit if it is opened.
- **Why:** the brief makes Panchang a public page that search engines can
  read, but signed-out calls are refused.
- **Page:** `/panchang`, `/muhurat`. Until then signed-out visitors will be
  asked to sign in.

## 3. Horoscopes for signed-out visitors (optional)

- **What:** make sure each day's and week's readings are written before
  anyone asks, for example with a nightly job.
- **Why:** the `horoscopes` table is public, but a new reading is only
  written when a signed-in user calls the `horoscope` function. Signed-out
  visitors and search engines may see a sample or no reading.
- **Page:** `/horoscope`, Home.
