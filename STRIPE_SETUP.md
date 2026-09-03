# Stripe + Firebase setup (Android)

Secret keys never go in the React Native app. Only the publishable key (`pk_test_...`) is in `src/constants/stripeConfig.js`.

## 1. Firebase Console

1. Open [Firebase Console](https://console.firebase.google.com/) → project **kid-labs-and-fun**.
2. **Upgrade to Blaze (pay as you go)** — Cloud Functions cannot be deployed on the free Spark plan. Test usage is usually ~€0.
3. **Authentication → Users**: `admin@gmail.com` must exist (you already added this).
4. **Authentication → Users → admin@gmail.com**: after first app login the app writes `Users/{uid}` with `role: super_admin` and `isAdmin: true`. Confirm that in **Realtime Database**.
5. **Realtime Database → Rules**: paste `firebase-rules.json` from this repo (or deploy with the command below). Paid `subscription` writes from organizer clients are blocked; Stripe webhooks use the Admin SDK.
6. **Project settings → Service accounts**: Cloud Functions use the default Admin SDK. No extra key file is needed on your PC for deploy if you are logged in with Firebase CLI.

Deploy functions + rules (from the project root, after secrets below):

```bash
npm install -g firebase-tools
firebase login
firebase use kid-labs-and-fun
cd functions && npm install && cd ..
firebase deploy --only functions,database
```

## 2. Stripe Dashboard (Test mode)

Keep **Test mode** ON (toggle in the Stripe dashboard).

1. [API keys](https://dashboard.stripe.com/test/apikeys)
   - **Publishable key** `pk_test_...` → `src/constants/stripeConfig.js` (`STRIPE_PUBLISHABLE_KEY`)
   - **Secret key** `sk_test_...` → Firebase secret `STRIPE_SECRET_KEY` (never in the app)
2. [Products](https://dashboard.stripe.com/test/products) → create 3 recurring monthly products (EUR):
   - Starter · €9.90 / month
   - Growth · €19.90 / month
   - Pro · €39.90 / month
3. Open each price and copy the **Price ID** (`price_...`):
   - `STRIPE_PRICE_STARTER`
   - `STRIPE_PRICE_GROWTH`
   - `STRIPE_PRICE_PRO`
4. After functions are deployed, copy the webhook URL:

   `https://us-central1-kid-labs-and-fun.cloudfunctions.net/stripeWebhook`

   Then [Webhooks](https://dashboard.stripe.com/test/webhooks) → **Add endpoint** → that URL.
   Events to send:
   - `invoice.paid`
   - `invoice.payment_failed`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`

   Copy **Signing secret** `whsec_...` → Firebase secret `STRIPE_WEBHOOK_SECRET`.

## 3. Put secrets on Cloud Functions (not in git)

From the project root:

```bash
firebase functions:secrets:set STRIPE_SECRET_KEY
firebase functions:secrets:set STRIPE_WEBHOOK_SECRET
firebase functions:secrets:set STRIPE_PRICE_STARTER
firebase functions:secrets:set STRIPE_PRICE_GROWTH
firebase functions:secrets:set STRIPE_PRICE_PRO
```

Paste each value when asked, then:

```bash
firebase deploy --only functions
```

## 4. App key

In `src/constants/stripeConfig.js` set:

```js
export const STRIPE_PUBLISHABLE_KEY = 'pk_test_your_real_publishable_key';
```

Rebuild the Android app after this change.

## 5. Test on Android

1. `npm install` in the project root (already adds Stripe + Functions client).
2. Rebuild: `npm run android`.
3. Sign in as an **organizer** (Create Account), not only super admin — organizers pay; super admin can assign a plan without Stripe.
4. Profile → **Subscription & Billing**.
5. Tap **Starter**. Stripe Payment Sheet should open.
6. Card: `4242 4242 4242 4242`, any future expiry, any CVC, any postal code.
7. After success, current plan should show **Starter** and `status: active`.
8. In Stripe Dashboard → Payments / Subscriptions you should see the test payment.
9. In Realtime Database → `Organizers/{id}/subscription` you should see `plan: starter`, `stripeCustomerId`, `stripeSubscriptionId`.
10. Create events until the Free limit would have blocked you (Starter allows 4).
11. Tap **Free** to cancel; Stripe subscription should cancel and the node should go back to Free.

Failed-card test: `4000 0000 0000 9995` should not activate a paid plan.

## Where each key lives

| Key | Where |
|---|---|
| `pk_test_...` | App: `src/constants/stripeConfig.js` |
| `sk_test_...` | Firebase secret `STRIPE_SECRET_KEY` |
| `whsec_...` | Firebase secret `STRIPE_WEBHOOK_SECRET` |
| `price_...` | Firebase secrets `STRIPE_PRICE_*` |

iOS is unchanged; Payment Sheet is Android-only in this pass.
