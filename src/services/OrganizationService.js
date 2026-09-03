import { ref, get, set, update, remove } from '@react-native-firebase/database';
import { database, getServerTimestamp } from './firebase';
import {
  ROLES,
  getPlan,
  getCommissionRate,
  getEventLimit,
  getMaxUsers,
  getRole,
  canManageTeam,
  canAccessOrganizerData,
} from '../constants/accessControl';

const invitationKey = email =>
  String(email || '')
    .trim()
    .toLowerCase()
    .replaceAll('.', '_')
    .replaceAll('#', '_')
    .replaceAll('$', '_')
    .replaceAll('[', '_')
    .replaceAll(']', '_');

const normalizeString = value => String(value || '').trim();

const firstExistingSnapshot = async paths => {
  for (const path of paths) {
    const snapshot = await get(ref(database, path));
    if (snapshot.exists()) {
      return snapshot;
    }
  }

  return null;
};

class OrganizationService {
  static plan(planKey = 'free') {
    return getPlan(planKey);
  }

  static getCommissionRate(planKey) {
    return getCommissionRate(planKey);
  }

  static getEventLimit(planKey) {
    return getEventLimit(planKey);
  }

  static getMaxUsers(planKey) {
    return getMaxUsers(planKey);
  }

  static getCurrentUserRole(user) {
    return getRole(user);
  }

  static async getOrganizerSubscription(organizerId) {
    return this.getSubscription(organizerId);
  }

  static async getOrganization(organizerId) {
    if (!organizerId) return null;

    const snapshot = await firstExistingSnapshot([
      `Organizers/${organizerId}`,
      `organizers/${organizerId}`,
    ]);
    return snapshot ? snapshot.val() : null;
  }

  static async getSubscription(organizerId) {
    const organization = await this.getOrganization(organizerId);
    if (!organization) return this.plan('free');
    return {
      ...this.plan(organization.subscription?.plan || 'free'),
      ...organization.subscription,
    };
  }

  static async countUsers(organizerId) {
    if (!organizerId) return 0;
    const snapshot = await firstExistingSnapshot(['Users', 'users']);
    let count = 0;
    if (snapshot) {
      snapshot.forEach(child => {
        const user = child.val() || {};
        if (user.organizerId === organizerId && getRole(user) !== ROLES.LEGACY) {
          count += 1;
        }
      });
    }
    return count;
  }

  static async countEvents(organizerId) {
    if (!organizerId) return 0;
    const snapshot = await firstExistingSnapshot(['Events', 'events']);
    let count = 0;
    if (snapshot) {
      snapshot.forEach(child => {
        const event = child.val() || {};
        if (event.organizerId === organizerId) {
          count += 1;
        }
      });
    }
    return count;
  }

  static async createOrganizerForUser(user) {
    if (!user?.id) {
      throw new Error('User ID is required to create an organizer');
    }

    const organizerId = `org_${user.id}`;
    const plan = this.plan('free');
    const createdAt = getServerTimestamp();
    const organization = {
      id: organizerId,
      name: normalizeString(user.name || user.email) || 'Organizer',
      ownerId: user.id,
      subscription: {
        ...plan,
        status: 'active',
        startDate: new Date().toISOString(),
        expiryDate: null,
        updatedAt: new Date().toISOString(),
      },
      members: {
        [user.id]: {
          role: ROLES.ORGANIZER_ADMIN,
          name: normalizeString(user.name),
          email: normalizeString(user.email).toLowerCase(),
          status: 'active',
          createdAt,
        },
      },
      createdAt,
      updatedAt: createdAt,
    };

    await set(ref(database, `Organizers/${organizerId}`), organization);
    await update(ref(database, `Users/${user.id}`), {
      role: ROLES.ORGANIZER_ADMIN,
      organizerId,
      updatedAt: createdAt,
    });

    return { organizerId, organization };
  }

  static async ensureOrganizerForUser(user) {
    if (!user?.id) {
      return user;
    }

    if (user.organizerId) {
      const organization = await this.getOrganization(user.organizerId);
      if (organization) {
        return {
          ...user,
          role: getRole(user) === ROLES.LEGACY ? ROLES.ORGANIZER_ADMIN : getRole(user),
          organizerId: user.organizerId,
          organization,
          subscription: await this.getSubscription(user.organizerId),
        };
      }
    }

    const result = await this.createOrganizerForUser(user);
    return {
      ...user,
      role: ROLES.ORGANIZER_ADMIN,
      organizerId: result.organizerId,
      organization: result.organization,
      subscription: result.organization.subscription,
    };
  }

  static async acceptInvitationForUser(user, invitation) {
    if (!user?.id || !invitation?.organizerId) {
      return { success: false, message: 'Invalid invitation data' };
    }

    const organizerId = invitation.organizerId;
    const memberRole = invitation.role || ROLES.TEAM_MEMBER;
    const createdAt = getServerTimestamp();

    await update(ref(database, `Users/${user.id}`), {
      role: memberRole,
      organizerId,
      updatedAt: createdAt,
    });

    await update(ref(database, `Organizers/${organizerId}/members/${user.id}`), {
      role: memberRole,
      name: normalizeString(user.name || invitation.name),
      email: normalizeString(user.email || invitation.email).toLowerCase(),
      status: 'active',
      invitedAt: invitation.createdAt || createdAt,
      joinedAt: createdAt,
    });

    await remove(ref(database, `OrganizerInvitations/${organizerId}/${invitationKey(invitation.email)}`));

    const organization = await this.getOrganization(organizerId);
    return {
      success: true,
      user: {
        ...user,
        role: memberRole,
        organizerId,
      },
      organization,
    };
  }

  static async getInvitationForEmail(organizerId, email) {
    if (!organizerId || !email) return null;
    const snapshot = await firstExistingSnapshot([
      `OrganizerInvitations/${organizerId}/${invitationKey(email)}`,
      `organizerInvitations/${organizerId}/${invitationKey(email)}`,
    ]);
    return snapshot ? snapshot.val() : null;
  }

  static async assertEventCreationAllowed(user) {
    if (!user?.id) {
      return { allowed: false, message: 'You must be signed in to create events.' };
    }

    if (getRole(user) === ROLES.SUPER_ADMIN) {
      return { allowed: true, organization: null };
    }

    if (!user.organizerId) {
      return {
        allowed: false,
        message: 'Your account must belong to an organizer before creating events.',
      };
    }

    const organization = await this.getOrganization(user.organizerId);
    if (!organization) {
      return { allowed: false, message: 'Organizer account was not found.' };
    }

    const subscription = await this.getSubscription(user.organizerId);
    const eventLimit = subscription.eventLimit;
    if (eventLimit == null) {
      return { allowed: true, organization, subscription };
    }

    const eventCount = await this.countEvents(user.organizerId);
    if (eventCount >= eventLimit) {
      return {
        allowed: false,
        message: "You've reached your event limit. Please upgrade your subscription to create more events.",
      };
    }

    return { allowed: true, organization, subscription };
  }

  static async assertMemberCreationAllowed(user) {
    if (!user?.id) {
      return { allowed: false, message: 'You must be signed in to manage team members.' };
    }

    if (getRole(user) === ROLES.SUPER_ADMIN) {
      return { allowed: true };
    }

    if (!canManageTeam(user)) {
      return { allowed: false, message: 'You do not have permission to manage team members.' };
    }

    if (!user.organizerId) {
      return { allowed: false, message: 'Organizer account not found.' };
    }

    const subscription = await this.getSubscription(user.organizerId);
    const userCount = await this.countUsers(user.organizerId);
    if (userCount >= (subscription.maxUsers || 1)) {
      return {
        allowed: false,
        message: 'You have reached your team member limit. Please upgrade your subscription.',
      };
    }

    return { allowed: true, subscription, userCount };
  }

  static async listMembers(organizerId) {
    if (!organizerId) return [];

    const snapshot = await firstExistingSnapshot(['Users', 'users']);
    const members = [];

    if (snapshot) {
      snapshot.forEach(child => {
        const user = child.val() || {};
        if (user.organizerId === organizerId) {
          members.push({
            id: child.key,
            ...user,
          });
        }
      });
    }

    return members.sort((a, b) => {
      if (a.role === ROLES.ORGANIZER_ADMIN) return -1;
      if (b.role === ROLES.ORGANIZER_ADMIN) return 1;
      return (a.name || '').localeCompare(b.name || '');
    });
  }

  static async inviteMember(actor, { email, name = '', organizerId = null }) {
    if (!canManageTeam(actor)) {
      return { success: false, message: 'You do not have permission to manage team members.' };
    }

    const targetOrganizerId = organizerId || actor?.organizerId;
    if (!targetOrganizerId) {
      return { success: false, message: 'Organizer account not found.' };
    }

    if (!canAccessOrganizerData(actor, targetOrganizerId)) {
      return { success: false, message: 'You cannot invite users to another organizer.' };
    }

    const limitCheck = await this.assertMemberCreationAllowed({ ...actor, organizerId: targetOrganizerId });
    if (!limitCheck.allowed) {
      return limitCheck;
    }

    const normalizedEmail = normalizeString(email).toLowerCase();
    if (!normalizedEmail) {
      return { success: false, message: 'Email is required.' };
    }

    const invitation = {
      email: normalizedEmail,
      name: normalizeString(name),
      role: ROLES.TEAM_MEMBER,
      organizerId: targetOrganizerId,
      status: 'pending',
      invitedBy: actor.id,
      createdAt: getServerTimestamp(),
      updatedAt: getServerTimestamp(),
    };

    await set(
      ref(database, `OrganizerInvitations/${targetOrganizerId}/${invitationKey(normalizedEmail)}`),
      invitation,
    );

    return {
      success: true,
      message:
        'Invitation created. The invited user can sign up with this email to join the organizer account.',
      invitation,
    };
  }

  static async removeMember(actor, memberId) {
    if (!canManageTeam(actor)) {
      return { success: false, message: 'You do not have permission to manage team members.' };
    }

    const targetOrganizerId = actor?.organizerId;
    if (!targetOrganizerId) {
      return { success: false, message: 'Organizer account not found.' };
    }

    if (!canAccessOrganizerData(actor, targetOrganizerId)) {
      return { success: false, message: 'You cannot remove users from another organizer.' };
    }

    const organization = await this.getOrganization(targetOrganizerId);
    if (!organization) {
      return { success: false, message: 'Organizer account was not found.' };
    }

    if (memberId === organization.ownerId) {
      return { success: false, message: 'The organizer owner cannot be removed.' };
    }

    const memberSnapshot = await get(ref(database, `Users/${memberId}`));
    const memberData = memberSnapshot.exists() ? memberSnapshot.val() : null;
    if (!memberData || memberData.organizerId !== targetOrganizerId) {
      return { success: false, message: 'Member not found in this organizer.' };
    }

    const organizerAdmins = (await this.listMembers(targetOrganizerId)).filter(
      member => getRole(member) === ROLES.ORGANIZER_ADMIN,
    );
    if (getRole(memberData) === ROLES.ORGANIZER_ADMIN && organizerAdmins.length <= 1) {
      return {
        success: false,
        message: 'You cannot remove the last organizer admin from the account.',
      };
    }

    const createdAt = getServerTimestamp();
    await update(ref(database, `Users/${memberId}`), {
      role: ROLES.LEGACY,
      organizerId: '',
      updatedAt: createdAt,
    });
    await remove(ref(database, `Organizers/${targetOrganizerId}/members/${memberId}`));

    return { success: true };
  }

  static async changePlan(actor, planKey, organizerId = null) {
    const role = getRole(actor);
    const targetOrganizerId = organizerId || actor?.organizerId;
    const plan = this.plan(planKey);

    if (role !== ROLES.SUPER_ADMIN && role !== ROLES.ORGANIZER_ADMIN) {
      return { success: false, message: 'You do not have permission to manage subscriptions.' };
    }

    if (!targetOrganizerId) {
      return { success: false, message: 'Organizer account not found.' };
    }

    if (role !== ROLES.SUPER_ADMIN && !canAccessOrganizerData(actor, targetOrganizerId)) {
      return { success: false, message: 'You cannot modify another organizer subscription.' };
    }

    if (role !== ROLES.SUPER_ADMIN && plan.key !== 'free') {
      return {
        success: false,
        message: 'Paid plans must be purchased with Stripe.',
        code: 'PAYMENT_REQUIRED',
      };
    }

    const payload = {
      ...plan,
      status: 'active',
      updatedAt: new Date().toISOString(),
    };

    if (plan.key === 'free') {
      payload.stripeSubscriptionId = null;
      payload.expiryDate = null;
    }

    await update(ref(database, `Organizers/${targetOrganizerId}/subscription`), payload);
    await update(ref(database, `Organizers/${targetOrganizerId}`), {
      updatedAt: getServerTimestamp(),
    });

    return { success: true, plan: payload };
  }

  static async getMembersByRole(organizerId, role) {
    const members = await this.listMembers(organizerId);
    return members.filter(member => getRole(member) === role);
  }
}

export default OrganizationService;
