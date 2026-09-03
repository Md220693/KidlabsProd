const PLANS = {
  free: {
    key: 'free',
    label: 'Free',
    price: 0,
    eventLimit: 1,
    commission: 0.1,
    maxUsers: 1,
  },
  starter: {
    key: 'starter',
    label: 'Starter',
    price: 9.9,
    eventLimit: 4,
    commission: 0.1,
    maxUsers: 2,
  },
  growth: {
    key: 'growth',
    label: 'Growth',
    price: 19.9,
    eventLimit: 10,
    commission: 0.07,
    maxUsers: 3,
  },
  pro: {
    key: 'pro',
    label: 'Pro',
    price: 39.9,
    eventLimit: null,
    commission: 0.05,
    maxUsers: 5,
  },
};

const getPlan = planKey => PLANS[(planKey || 'free').toLowerCase()] || PLANS.free;

module.exports = { PLANS, getPlan };
