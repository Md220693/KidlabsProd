const { onCall, onRequest, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getDatabase } = require('firebase-admin/database');
const Stripe = require('stripe');
const { getPlan } = require('./plans');
const { createDeleteEventHandler } = require('./deleteEvent');

initializeApp();

const REGION = 'us-central1';
const stripeSecret = defineSecret('STRIPE_SECRET_KEY');
const webhookSecretParam = defineSecret('STRIPE_WEBHOOK_SECRET');
const priceStarter = defineSecret('STRIPE_PRICE_STARTER');
const priceGrowth = defineSecret('STRIPE_PRICE_GROWTH');
const pricePro = defineSecret('STRIPE_PRICE_PRO');
const STRIPE_SECRETS = [stripeSecret, webhookSecretParam, priceStarter, priceGrowth, pricePro];
const PRICE_ENV = {
  starter: 'STRIPE_PRICE_STARTER',
  growth: 'STRIPE_PRICE_GROWTH',
  pro: 'STRIPE_PRICE_PRO',
};

const stripeClient = () => {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new HttpsError('failed-precondition', 'STRIPE_SECRET_KEY is not set on Cloud Functions.');
  }
  return new Stripe(key, { apiVersion: '2025-06-30.basil' });
};

const db = () => getDatabase();
const adminAuth = () => getAuth();

exports.adminDeleteEvent = onCall(
  { region: REGION },
  createDeleteEventHandler(db, HttpsError),
);

exports.findInvitationByEmail = onCall({ region: REGION }, async request => {
  const email = String(request.data?.email || '').trim().toLowerCase();
  if (!email) {
    throw new HttpsError('invalid-argument', 'Email is required.');
  }

  const snapshot = await db().ref('OrganizerInvitations').get();
  let invitation = null;
  if (snapshot.exists()) {
    snapshot.forEach(organizerSnapshot => {
      if (invitation) return;
      organizerSnapshot.forEach(invitationSnapshot => {
        const candidate = invitationSnapshot.val() || {};
        if (String(candidate.email || '').trim().toLowerCase() === email) {
          invitation = candidate;
        }
      });
    });
  }
  return { invitation };
});

const requireAuth = request => {
  if (!request.auth?.uid) {
    throw new HttpsError('unauthenticated', 'Sign in required.');
  }
  return request.auth.uid;
};

const loadUser = async uid => {
  const snap = await db().ref(`Users/${uid}`).get();
  return snap.exists() ? { id: uid, ...snap.val() } : { id: uid };
};

const assertSuperAdmin = user => {
  if (user.role !== 'super_admin' && !user.isAdmin) {
    throw new HttpsError('permission-denied', 'Super admin access is required.');
  }
};

exports.adminDeleteUser = onCall({ region: REGION }, async request => {
  const uid = requireAuth(request);
  const actor = await loadUser(uid);
  assertSuperAdmin(actor);
  const userId = request.data?.userId;
  if (!userId || userId === uid) {
    throw new HttpsError('invalid-argument', 'Choose another user to delete.');
  }

  const target = await loadUser(userId);
  if (target.organizerId) {
    await db().ref(`Organizers/${target.organizerId}/members/${userId}`).remove();
  }
  await db().ref(`Users/${userId}`).remove();
  try {
    await adminAuth().deleteUser(userId);
  } catch (error) {
    if (error.code !== 'auth/user-not-found') throw error;
  }
  return { success: true };
});

const assertCanManageOrganizer = (user, organizerId) => {
  if (!organizerId) {
    throw new HttpsError('invalid-argument', 'organizerId is required.');
  }
  if (user.role === 'super_admin' || user.isAdmin) {
    return;
  }
  if (user.role === 'organizer_admin' && user.organizerId === organizerId) {
    return;
  }
  throw new HttpsError('permission-denied', 'You cannot manage this organization subscription.');
};

const priceIdForPlan = planKey => {
  const envName = PRICE_ENV[planKey];
  const priceId = envName ? process.env[envName] : null;
  if (!priceId) {
    throw new HttpsError(
      'failed-precondition',
      `Stripe price id for plan "${planKey}" is missing. Set ${envName} on Cloud Functions.`,
    );
  }
  return priceId;
};

const subscriptionPayload = (planKey, extra = {}) => {
  const plan = getPlan(planKey);
  return {
    ...plan,
    plan: plan.key,
    status: extra.status || 'active',
    stripeCustomerId: extra.stripeCustomerId || null,
    stripeSubscriptionId: extra.stripeSubscriptionId || null,
    currentPeriodEnd: extra.currentPeriodEnd || null,
    expiryDate: extra.currentPeriodEnd || extra.expiryDate || null,
    updatedAt: new Date().toISOString(),
  };
};

const writeSubscription = async (organizerId, payload) => {
  await db().ref(`Organizers/${organizerId}/subscription`).update(payload);
  await db().ref(`Organizers/${organizerId}/updatedAt`).set(Date.now());
};

const getOrCreateCustomer = async (stripe, organization, user, organizerId) => {
  const existing = organization?.subscription?.stripeCustomerId;
  if (existing) {
    return existing;
  }

  const customer = await stripe.customers.create({
    email: user.email || undefined,
    name: user.name || organization?.name || undefined,
    metadata: {
      organizerId,
      firebaseUid: user.id,
    },
  });
  await db().ref(`Organizers/${organizerId}/subscription/stripeCustomerId`).set(customer.id);
  return customer.id;
};

const applyStripeSubscription = async (organizerId, stripeSubscription) => {
  const planKey = stripeSubscription.metadata?.planKey || 'free';
  const statusMap = {
    active: 'active',
    trialing: 'active',
    past_due: 'past_due',
    unpaid: 'past_due',
    canceled: 'canceled',
    incomplete: 'incomplete',
    incomplete_expired: 'canceled',
    paused: 'past_due',
  };
  const periodEnd = stripeSubscription.current_period_end
    ? new Date(stripeSubscription.current_period_end * 1000).toISOString()
    : null;

  const currentSnap = await db().ref(`Organizers/${organizerId}/subscription`).get();
  const current = currentSnap.val() || {};
  const isActive = ['active', 'trialing'].includes(stripeSubscription.status);
  const isExistingPaidSubscription = current.stripeSubscriptionId === stripeSubscription.id && current.plan === planKey;
  const resolvedPlan = stripeSubscription.status === 'canceled' || stripeSubscription.status === 'incomplete_expired'
    ? 'free'
    : (isActive || isExistingPaidSubscription ? planKey : current.plan || 'free');

  await writeSubscription(
    organizerId,
    subscriptionPayload(resolvedPlan, {
      status: statusMap[stripeSubscription.status] || stripeSubscription.status,
      stripeCustomerId: stripeSubscription.customer,
      stripeSubscriptionId: stripeSubscription.id,
      currentPeriodEnd: periodEnd,
    }),
  );
};

exports.createSubscriptionPayment = onCall({ region: REGION, secrets: STRIPE_SECRETS }, async request => {
  const uid = requireAuth(request);
  const user = await loadUser(uid);
  const planKey = String(request.data?.planKey || '').toLowerCase();
  const organizerId = request.data?.organizerId || user.organizerId;

  if (!['starter', 'growth', 'pro'].includes(planKey)) {
    throw new HttpsError('invalid-argument', 'Choose starter, growth, or pro.');
  }

  assertCanManageOrganizer(user, organizerId);

  const orgSnap = await db().ref(`Organizers/${organizerId}`).get();
  if (!orgSnap.exists()) {
    throw new HttpsError('not-found', 'Organizer account was not found.');
  }

  const stripe = stripeClient();
  const organization = orgSnap.val();
  const customerId = await getOrCreateCustomer(stripe, organization, user, organizerId);
  const priceId = priceIdForPlan(planKey);

  const currentSubId = organization.subscription?.stripeSubscriptionId;
  if (currentSubId) {
    try {
      await stripe.subscriptions.cancel(currentSubId);
    } catch (error) {
      console.warn('Could not cancel previous Stripe subscription:', error.message);
    }
  }

  const subscription = await stripe.subscriptions.create({
    customer: customerId,
    items: [{ price: priceId }],
    payment_behavior: 'default_incomplete',
    payment_settings: { save_default_payment_method: 'on_subscription' },
    expand: ['latest_invoice.payment_intent', 'latest_invoice.confirmation_secret'],
    metadata: {
      organizerId,
      planKey,
      firebaseUid: uid,
    },
  });

  const invoice = subscription.latest_invoice;
  const paymentIntentSecret = invoice?.payment_intent?.client_secret;
  const confirmationSecret = invoice?.confirmation_secret?.client_secret;
  const clientSecret = confirmationSecret || paymentIntentSecret;
  if (!clientSecret) {
    try {
      await stripe.subscriptions.cancel(subscription.id);
    } catch (error) {
      console.warn('Could not clean up incomplete Stripe subscription:', error.message);
    }
    throw new HttpsError('internal', 'Stripe did not return a payment client secret.');
  }

  const ephemeralKey = await stripe.ephemeralKeys.create(
    { customer: customerId },
    { apiVersion: '2025-06-30.basil' },
  );

  return {
    paymentIntentClientSecret: clientSecret,
    ephemeralKey: ephemeralKey.secret,
    customerId,
    subscriptionId: subscription.id,
  };
});

exports.refreshSubscription = onCall({ region: REGION, secrets: STRIPE_SECRETS }, async request => {
  const uid = requireAuth(request);
  const user = await loadUser(uid);
  const organizerId = request.data?.organizerId || user.organizerId;
  assertCanManageOrganizer(user, organizerId);

  const orgSnap = await db().ref(`Organizers/${organizerId}`).get();
  const subscriptionId = request.data?.subscriptionId || orgSnap.val()?.subscription?.stripeSubscriptionId;
  if (!subscriptionId) {
    return { success: true, plan: 'free' };
  }

  const stripe = stripeClient();
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  await applyStripeSubscription(organizerId, subscription);
  return { success: true, status: subscription.status };
});

exports.cancelSubscription = onCall({ region: REGION, secrets: STRIPE_SECRETS }, async request => {
  const uid = requireAuth(request);
  const user = await loadUser(uid);
  const organizerId = request.data?.organizerId || user.organizerId;
  assertCanManageOrganizer(user, organizerId);

  const orgSnap = await db().ref(`Organizers/${organizerId}`).get();
  const organization = orgSnap.val() || {};
  const subscriptionId = organization.subscription?.stripeSubscriptionId;

  if (subscriptionId) {
    const stripe = stripeClient();
    try {
      await stripe.subscriptions.cancel(subscriptionId);
    } catch (error) {
      console.warn('Stripe cancel failed:', error.message);
    }
  }

  await writeSubscription(
    organizerId,
    subscriptionPayload('free', {
      status: 'active',
      stripeCustomerId: organization.subscription?.stripeCustomerId || null,
      stripeSubscriptionId: null,
    }),
  );

  return { success: true };
});

exports.stripeWebhook = onRequest({ region: REGION, cors: false, secrets: STRIPE_SECRETS }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).send('Method not allowed');
    return;
  }

  const stripe = stripeClient();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    res.status(500).send('STRIPE_WEBHOOK_SECRET is not set');
    return;
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.rawBody,
      req.headers['stripe-signature'],
      webhookSecret,
    );
  } catch (error) {
    console.error('Webhook signature failed:', error.message);
    res.status(400).send(`Webhook Error: ${error.message}`);
    return;
  }

  try {
    if (event.type === 'invoice.paid' || event.type === 'invoice.payment_failed') {
      const invoice = event.data.object;
      const subscriptionId = invoice.subscription;
      if (subscriptionId) {
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        const organizerId = subscription.metadata?.organizerId;
        if (organizerId) {
          await applyStripeSubscription(organizerId, subscription);
        }
      }
    }

    if (
      event.type === 'customer.subscription.updated' ||
      event.type === 'customer.subscription.deleted'
    ) {
      const subscription = event.data.object;
      const organizerId = subscription.metadata?.organizerId;
      if (organizerId) {
        await applyStripeSubscription(organizerId, subscription);
      }
    }
  } catch (error) {
    console.error('Webhook handler failed:', error);
    res.status(500).send('Handler failed');
    return;
  }

  res.json({ received: true });
});
