export const ROLES = Object.freeze({
  SUPER_ADMIN: 'super_admin',
  ORGANIZER_ADMIN: 'organizer_admin',
  TEAM_MEMBER: 'team_member',
  LEGACY: 'legacy',
});

export const PLANS = Object.freeze({
  free: {
    key: 'free',
    label: 'Free',
    price: 0,
    eventLimit: 1,
    commission: 0.10,
    maxUsers: 1,
  },
  starter: {
    key: 'starter',
    label: 'Starter',
    price: 9.9,
    eventLimit: 4,
    commission: 0.10,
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
});

export const getPlan = planKey => PLANS[(planKey || 'free').toLowerCase()] || PLANS.free;
export const getCommissionRate = planKey => getPlan(planKey).commission;
export const getEventLimit = planKey => getPlan(planKey).eventLimit;
export const getMaxUsers = planKey => getPlan(planKey).maxUsers;

const permissionMap = {
  [ROLES.SUPER_ADMIN]: ['*'],
  [ROLES.ORGANIZER_ADMIN]: [
    'view_events',
    'create_events',
    'edit_events',
    'view_bookings',
    'manage_bookings',
    'view_analytics',
    'delete_events',
    'cancel_events',
    'manage_subscription',
    'manage_billing',
    'manage_team',
    'manage_organization',
    'access_all_organizers',
  ],
  [ROLES.TEAM_MEMBER]: [
    'view_events',
    'create_events',
    'edit_events',
    'view_bookings',
    'manage_bookings',
    'view_analytics',
  ],
  [ROLES.LEGACY]: [],
};

export const getRole = user => {
  if (!user) return ROLES.LEGACY;
  if (user.role === ROLES.SUPER_ADMIN || user.isAdmin) return ROLES.SUPER_ADMIN;
  if (user.role === ROLES.ORGANIZER_ADMIN) return ROLES.ORGANIZER_ADMIN;
  if (user.role === ROLES.TEAM_MEMBER) return ROLES.TEAM_MEMBER;
  return ROLES.LEGACY;
};

export const getCurrentUserRole = user => getRole(user);

export const can = (user, permission) => {
  const role = getRole(user);
  const permissions = permissionMap[role] || [];
  return permissions.includes('*') || permissions.includes(permission);
};

export const canAccessOrganizerData = (user, organizerId) => {
  if (!user) return false;
  if (getRole(user) === ROLES.SUPER_ADMIN) return true;
  if (!organizerId) return false;
  return user.organizerId === organizerId;
};

export const canViewOrganizer = (user, organizerId) =>
  canAccessOrganizerData(user, organizerId);

export const canCreateEvent = user => can(user, 'create_events');
export const canEditEvent = user => can(user, 'edit_events');
export const canDeleteEvent = user => can(user, 'delete_events');
export const canCancelEvent = user => can(user, 'cancel_events');
export const canManageSubscription = user => getRole(user) === ROLES.ORGANIZER_ADMIN;
export const canManageBilling = user => getRole(user) === ROLES.ORGANIZER_ADMIN;
export const canManageUsers = user => getRole(user) === ROLES.SUPER_ADMIN;
export const canManageTeam = user => can(user, 'manage_team');
export const canManageOrganization = user => can(user, 'manage_organization');
export const canManageBookings = user => can(user, 'manage_bookings');
export const canViewAnalytics = user => can(user, 'view_analytics');
export const canInviteMember = user => canManageTeam(user);

export default {
  ROLES,
  PLANS,
  getPlan,
  getCommissionRate,
  getEventLimit,
  getMaxUsers,
  getRole,
  getCurrentUserRole,
  can,
  canAccessOrganizerData,
  canViewOrganizer,
  canCreateEvent,
  canEditEvent,
  canDeleteEvent,
  canCancelEvent,
  canManageSubscription,
  canManageBilling,
  canManageUsers,
  canManageTeam,
  canManageOrganization,
  canManageBookings,
  canViewAnalytics,
  canInviteMember,
};
