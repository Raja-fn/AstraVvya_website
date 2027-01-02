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

## 4. Pandit payouts: 70/30 split and bank details (needed before release)

- **What:** copy `backend/20261231100000_pandit_payouts.sql` from this
  project into `supabase/migrations` and apply it. It splits each paid chat
  and pooja (30% company, 70% pandit), stores the pandit's bank, PAN and
  Aadhaar (last 4 digits) details, and refuses to approve a pandit without
  them. Admins see every split in the `admin_payment_splits` view.
- **Why:** the website and the app share this database, and only the server
  can decide who earns what.
- **Page:** `/profile/pandit`, `/astrologer`. **Apply it before this version
  of the website goes live**, or both pages show an error.
- **App:** its registration form doesn't ask for these details yet, so
  pandits who apply there must add them on the website before approval.
- **Unused minutes** of a prepaid chat are not shared: the pandit earns 70%
  of the minutes used, as the server already counts them.

## 5. Automatic transfers with Razorpay Route

- **What:** until this exists, the split is a record and pandits are paid by
  hand. Route sends the pandit's part to their bank from Razorpay. It needs:
  Route turned on by Razorpay for the live account; a linked account for each
  pandit (its `acc_...` id saved with their payout details); and a server
  function that calls `POST /v1/payments/{id}/transfers` with the pandit's
  paise.
- **When to transfer:** after the pooja is completed or the chat has ended,
  not when the user pays, because a booking can still be declined or
  refunded and a chat's earnings are only known at its end.
- **Why:** Razorpay's secret key is only on the server.

## 6. Advance for poojas at home, and cash on delivery

- **What:** run `backend/20270103100000_advance_and_cod.sql` (after the file
  in request 4) and copy it into `supabase/migrations`. Poojas at home take
  30% online and the rest is paid to the pandit after the pooja. Store orders
  up to `store_cod_max_paise` (₹2,000) can be paid on delivery.
- **Why:** only the server sets what is charged. The payment functions need
  no change.
- **Page:** `/poojas`, `/pooja/...`, `/store/checkout`. **Run it before this
  version of the website goes live**, or the pooja pages show an error.
- **Admin:** a cash order has status `paid` (customers see "Confirmed") and
  `payment_gateway` `cod`. The cash still has to be collected.
- **App:** it charges the advance too, but still shows only the full price.
