import { ref, get, set, update, push } from '@react-native-firebase/database';
import { auth, database, checkFirebaseConnection, getServerTimestamp } from './firebase';
import { User } from '../models/User';
import OrganizationService from './OrganizationService';
import { ROLES, getRole } from '../constants/accessControl';

const normalizeEmail = value => String(value || '').trim().toLowerCase();
const normalizeName = value => String(value || '').trim();

const firstExistingSnapshot = async paths => {
  for (const path of paths) {
    const snapshot = await get(ref(database, path));
    if (snapshot.exists()) {
      return snapshot;
    }
  }

  return null;
};

class AuthService {
  static async buildSessionUser(userId, email, profile = {}) {
    const baseUser = new User({
      id: userId,
      email,
      ...profile,
      name: profile.name || email.split('@')[0] || 'User',
      role: profile.role || ROLES.LEGACY,
      organizerId: profile.organizerId || '',
      createdAt: profile.createdAt || new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
      lastUpdated: profile.lastUpdated || new Date().toISOString(),
    });

    const organization = baseUser.organizerId
      ? await OrganizationService.getOrganization(baseUser.organizerId)
      : null;
    const subscription = baseUser.organizerId
      ? await OrganizationService.getSubscription(baseUser.organizerId)
      : null;

    const sessionUser = baseUser.toPublicObject();
    return {
      ...sessionUser,
      role: getRole(baseUser),
      organizerId: baseUser.organizerId || '',
      organization,
      subscription,
      isAdmin: getRole(baseUser) === ROLES.SUPER_ADMIN,
      getDisplayName: baseUser.getDisplayName.bind(baseUser),
      getInitials: baseUser.getInitials.bind(baseUser),
    };
  }

  static async registerUser(formData = {}) {
    try {
      const name = normalizeName(formData.name);
      const email = normalizeEmail(formData.email);
      const phone = normalizeName(formData.phone);
      const city = normalizeName(formData.city);
      const password = formData.password || '';

      if (!name || !email || !password) {
        return {
          success: false,
          message: 'Name, email and password are required',
          code: 'MISSING_FIELDS',
        };
      }

      if (name.length < 2) {
        return { success: false, message: 'Please enter your full name', code: 'INVALID_NAME' };
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return {
          success: false,
          message: 'Please enter a valid email address',
          code: 'INVALID_EMAIL_FORMAT',
        };
      }

      if (password.length < 6) {
        return {
          success: false,
          message: 'Password must be at least 6 characters',
          code: 'WEAK_PASSWORD',
        };
      }

      if (phone && !/^[\d+\s\-()]{7,20}$/.test(phone)) {
        return {
          success: false,
          message: 'Please enter a valid phone number',
          code: 'INVALID_PHONE',
        };
      }

      const existingInvitationRef = ref(database, 'OrganizerInvitations');
      const invitationSnapshot = await get(existingInvitationRef);
      let matchedInvitation = null;
      if (invitationSnapshot.exists()) {
        invitationSnapshot.forEach(orgSnapshot => {
          if (matchedInvitation) return;
          orgSnapshot.forEach(invitationSnapshotChild => {
            const invitation = invitationSnapshotChild.val() || {};
            if (normalizeEmail(invitation.email) === email) {
              matchedInvitation = invitation;
            }
          });
        });
      }

      const credential = await auth().createUserWithEmailAndPassword(email, password);
      const userId = credential.user.uid;

      const profile = new User({
        id: userId,
        name,
        email,
        phone,
        city,
        role: matchedInvitation?.role || ROLES.ORGANIZER_ADMIN,
        organizerId: matchedInvitation?.organizerId || `org_${userId}`,
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
      });

      if (matchedInvitation) {
        await OrganizationService.acceptInvitationForUser(profile.toPublicObject(), matchedInvitation);
        await set(ref(database, `Users/${userId}`), {
          ...profile.toFirebaseObject(),
          role: matchedInvitation.role || ROLES.TEAM_MEMBER,
          organizerId: matchedInvitation.organizerId,
          createdAt: getServerTimestamp(),
          lastUpdated: getServerTimestamp(),
        });
      } else {
        const organizerResult = await OrganizationService.ensureOrganizerForUser(profile.toPublicObject());
        await set(ref(database, `Users/${userId}`), {
          ...profile.toFirebaseObject(),
          role: organizerResult.role || ROLES.ORGANIZER_ADMIN,
          organizerId: organizerResult.organizerId,
          createdAt: getServerTimestamp(),
          lastUpdated: getServerTimestamp(),
        });
      }

      return {
        success: true,
        message: 'Account created successfully',
        code: 'REGISTER_SUCCESS',
        profileSaved: true,
        user: await this.buildSessionUser(userId, email, {
          ...profile.toPublicObject(),
          role: matchedInvitation?.role || ROLES.ORGANIZER_ADMIN,
          organizerId: matchedInvitation?.organizerId || `org_${userId}`,
        }),
      };
    } catch (error) {
      console.error('Register user error:', error);

      const authErrors = {
        'auth/email-already-in-use': {
          message: 'An account with this email already exists',
          code: 'EMAIL_EXISTS',
        },
        'auth/invalid-email': {
          message: 'Please enter a valid email address',
          code: 'INVALID_EMAIL_FORMAT',
        },
        'auth/weak-password': {
          message: 'Password must be at least 6 characters',
          code: 'WEAK_PASSWORD',
        },
        'auth/operation-not-allowed': {
          message: 'Email/password sign-up is not enabled in Firebase yet',
          code: 'AUTH_NOT_ENABLED',
        },
      };

      if (authErrors[error.code]) {
        return { success: false, ...authErrors[error.code] };
      }

      return {
        success: false,
        message: 'Could not create account. Please try again.',
        code: 'UNKNOWN_ERROR',
        error: error.message,
      };
    }
  }

  static async loginUser(email, password) {
    const normalizedEmail = normalizeEmail(email);

    try {
      if (!normalizedEmail || !password) {
        return {
          success: false,
          message: 'Email and password are required',
          code: 'MISSING_CREDENTIALS',
        };
      }

      const credential = await auth().signInWithEmailAndPassword(normalizedEmail, password);
      const userId = credential.user.uid;
      const profileSnapshot = await firstExistingSnapshot([`Users/${userId}`, `users/${userId}`]);
      let profile = profileSnapshot ? profileSnapshot.val() || {} : {};

      if (!profileSnapshot) {
        console.warn('No user profile found for Firebase user:', userId);
      }

      if (normalizedEmail === 'admin@gmail.com' || profile.isAdmin || profile.role === ROLES.SUPER_ADMIN) {
        profile = {
          ...profile,
          email: credential.user.email || normalizedEmail,
          name: profile.name || 'Admin',
          role: ROLES.SUPER_ADMIN,
          isAdmin: true,
        };
        await update(ref(database, `Users/${userId}`), {
          email: profile.email,
          name: profile.name,
          role: ROLES.SUPER_ADMIN,
          isAdmin: true,
          lastLoginAt: getServerTimestamp(),
          lastUpdated: getServerTimestamp(),
        }).catch(error => {
          console.warn('Super admin profile could not be updated:', error.message);
        });
      } else {
        await update(ref(database, `Users/${userId}`), {
          lastLoginAt: getServerTimestamp(),
        }).catch(error => {
          console.warn('Firebase profile login timestamp could not be updated:', {
            code: error.code,
            message: error.message,
          });
        });
      }

      const invitation =
        profile.organizerId && profile.role === ROLES.TEAM_MEMBER
          ? await OrganizationService.getInvitationForEmail(profile.organizerId, normalizedEmail)
          : null;

      if (invitation && !profile.role) {
        await OrganizationService.acceptInvitationForUser(
          {
            id: userId,
            email: credential.user.email || normalizedEmail,
            name: profile.name || normalizedEmail.split('@')[0],
            phone: profile.phone || '',
            city: profile.city || '',
            role: invitation.role,
            organizerId: invitation.organizerId,
          },
          invitation,
        );
      }

      const sessionUser = await this.buildSessionUser(userId, credential.user.email || normalizedEmail, {
        ...profile,
        id: userId,
        email: credential.user.email || normalizedEmail,
        lastLoginAt: new Date().toISOString(),
      });

      return {
        success: true,
        message: 'Login successful',
        code: 'LOGIN_SUCCESS',
        user: sessionUser,
      };
    } catch (error) {
      console.error('Firebase sign-in failed:', {
        code: error.code,
        message: error.message,
        nativeErrorCode: error.nativeErrorCode,
      });

      const errors = {
        'auth/invalid-credential': 'Email or password is incorrect.',
        'auth/user-not-found': 'No Firebase account exists for this email.',
        'auth/wrong-password': 'Email or password is incorrect.',
        'auth/invalid-email': 'Please enter a valid email address.',
        'auth/user-disabled': 'This Firebase account has been disabled.',
        'auth/too-many-requests': 'Too many attempts. Please try again later.',
        'auth/network-request-failed': 'Network error. Please check your internet connection.',
      };

      return {
        success: false,
        message: errors[error.code] || 'Firebase sign-in failed. Check the Metro log for details.',
        code: error.code || 'UNKNOWN_ERROR',
        firebaseCode: error.code,
        error: error.message,
      };
    }
  }

  static async adminLogin(email, password) {
    try {
      if (!email || !password) {
        return {
          success: false,
          message: 'Email and password are required',
          code: 'MISSING_CREDENTIALS',
        };
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return {
          success: false,
          message: 'Please enter a valid email address',
          code: 'INVALID_EMAIL_FORMAT',
        };
      }

      const isConnected = await checkFirebaseConnection();
      if (!isConnected) {
        return {
          success: false,
          message: 'Unable to connect to server. Please check your internet connection.',
          code: 'NETWORK_ERROR',
        };
      }

      const adminRef = ref(database, 'Admin');
      const snapshot = await get(adminRef);

      if (!snapshot.exists()) {
        return {
          success: false,
          message: 'Admin configuration not found',
          code: 'ADMIN_NOT_CONFIGURED',
        };
      }

      const admin = snapshot.val();
      if ((admin.email || '').toLowerCase() !== email.toLowerCase()) {
        await this.logFailedLoginAttempt(email, 'Invalid Email');
        return {
          success: false,
          message: 'Invalid email address',
          code: 'INVALID_EMAIL',
        };
      }

      if (admin.password !== password) {
        await this.logFailedLoginAttempt(email, 'Invalid Password');
        return {
          success: false,
          message: 'Invalid password',
          code: 'INVALID_PASSWORD',
        };
      }

      await this.updateLastLogin(admin.email);

      return {
        success: true,
        message: 'Login successful',
        code: 'LOGIN_SUCCESS',
        user: {
          id: 'admin',
          email: admin.email,
          name: admin.name || admin.email.split('@')[0],
          phone: admin.phone || '',
          profileImage: admin.profileImage || '',
          city: admin.city || '',
          isAdmin: true,
          role: ROLES.SUPER_ADMIN,
          organizerId: '',
          createdAt: admin.createdAt || new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
          loginTime: new Date().toISOString(),
        },
      };
    } catch (error) {
      console.error('Login error:', error);
      return {
        success: false,
        message: 'Login failed. Please try again.',
        code: 'UNKNOWN_ERROR',
        error: error.message,
      };
    }
  }

  static async logFailedLoginAttempt(email, reason) {
    try {
      const logRef = push(ref(database, 'LoginAttempts'));
      await set(logRef, {
        email,
        reason,
        timestamp: getServerTimestamp(),
        success: false,
      });
    } catch (error) {
      console.error('Error logging failed login attempt:', error);
    }
  }

  static async updateLastLogin(email) {
    try {
      await update(ref(database, 'Admin'), {
        lastLogin: getServerTimestamp(),
        lastLoginEmail: email,
      });
    } catch (error) {
      console.error('Error updating last login:', error);
    }
  }

  static async isAuthenticated() {
    try {
      const currentUser = auth().currentUser;
      return !!currentUser;
    } catch (error) {
      console.error('Error checking authentication:', error);
      return false;
    }
  }

  static async logout() {
    await auth().signOut();
    return {
      success: true,
      message: 'Logged out successfully',
    };
  }
}

export default AuthService;
