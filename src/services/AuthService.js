import { ref, get, set, push, update } from '@react-native-firebase/database';
import { auth, database, checkFirebaseConnection, getServerTimestamp } from './firebase';
import { User } from '../models/User';

class AuthService {
  /**
   * Register a new user account in Realtime Database
   * @param {Object} formData - { name, email, phone, city, password }
   * @returns {Promise<Object>} Registration result
   */
  static async registerUser(formData = {}) {
    try {
      const name = (formData.name || '').trim();
      const email = (formData.email || '').trim().toLowerCase();
      const phone = (formData.phone || '').trim();
      const city = (formData.city || '').trim();
      const password = formData.password || '';

      if (!name || !email || !password) {
        return {
          success: false,
          message: 'Name, email and password are required',
          code: 'MISSING_FIELDS',
        };
      }

      if (name.length < 2) {
        return {
          success: false,
          message: 'Please enter your full name',
          code: 'INVALID_NAME',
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

      // Firebase Authentication owns the password and guarantees unique emails.
      // Do not store passwords in Realtime Database.
      const credential = await auth().createUserWithEmailAndPassword(email, password);
      const userId = credential.user.uid;

      const user = new User({
        id: userId,
        name,
        email,
        phone,
        city,
        isAdmin: false,
        createdAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
      });

      let profileSaved = true;
      try {
        await set(ref(database, `Users/${userId}`), {
          ...user.toFirebaseObject(),
          createdAt: getServerTimestamp(),
          lastUpdated: getServerTimestamp(),
        });
      } catch (profileError) {
        // Authentication is already successful. Keep that account valid even
        // when database rules prevent writing the optional profile.
        profileSaved = false;
        console.error('Firebase profile save failed after sign-up:', {
          code: profileError.code,
          message: profileError.message,
        });
      }

      return {
        success: true,
        message: 'Account created successfully',
        code: 'REGISTER_SUCCESS',
        profileSaved,
        user: user.toPublicObject(),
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

  /**
   * Sign in an account created through Firebase Authentication.
   * @param {string} email
   * @param {string} password
   * @returns {Promise<Object>} Sign-in result with the user's database profile.
   */
  static async loginUser(email, password) {
    const normalizedEmail = (email || '').trim().toLowerCase();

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
      let profile = {};
      try {
        const profileSnapshot = await get(ref(database, `Users/${userId}`));
        profile = profileSnapshot.val() || {};
      } catch (profileError) {
        console.warn('Firebase profile could not be read after sign-in:', {
          code: profileError.code,
          message: profileError.message,
        });
      }

      await update(ref(database, `Users/${userId}`), {
        lastLoginAt: getServerTimestamp(),
      }).catch(error => {
        console.warn('Firebase profile login timestamp could not be updated:', error.code, error.message);
      });

      return {
        success: true,
        message: 'Login successful',
        code: 'LOGIN_SUCCESS',
        user: new User({
          ...profile,
          id: userId,
          email: credential.user.email || normalizedEmail,
          lastLoginAt: new Date().toISOString(),
        }).toPublicObject(),
      };
    } catch (error) {
      // These logs appear in the Metro terminal / Android Logcat for diagnosis.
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

  /**
   * Admin login with email and password using real-time database
   * @param {string} email - Admin email
   * @param {string} password - Admin password
   * @returns {Promise<Object>} Login result with success status and message
   */
  static async adminLogin(email, password) {
    try {
      // Input validation
      if (!email || !password) {
        return {
          success: false,
          message: 'Email and password are required',
          code: 'MISSING_CREDENTIALS'
        };
      }

      // Email format validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return {
          success: false,
          message: 'Please enter a valid email address',
          code: 'INVALID_EMAIL_FORMAT'
        };
      }

      // Check Firebase connection with timeout
      const isConnected = await checkFirebaseConnection();
      if (!isConnected) {
        return {
          success: false,
          message: 'Unable to connect to server. Please check your internet connection.',
          code: 'NETWORK_ERROR'
        };
      }

      // Get admin data from database
      const adminRef = ref(database, 'Admin');
      const snapshot = await get(adminRef);
      const adminData = snapshot.val();
      console.log('✅ Admin node exists');
        console.log('📧 Email in database:', adminData.email);
        console.log('🔑 Password exists:', adminData.password);
        console.log('📅 Last login:', adminData.lastLogin);
      
      if (!snapshot.exists()) {
        return {
          success: false,
          message: 'Admin configuration not found',
          code: 'ADMIN_NOT_CONFIGURED'
        };
      }

      const admin = snapshot.val();
      
      // Email verification (case-insensitive)
      if (admin.email.toLowerCase() !== email.toLowerCase()) {
        await this.logFailedLoginAttempt(email, 'Invalid Email');
        return {
          success: false,
          message: 'Invalid email address',
          code: 'INVALID_EMAIL'
        };
      }

      // Password verification
      if (admin.password !== password) {
        await this.logFailedLoginAttempt(email, 'Invalid Password');
        return {
          success: false,
          message: 'Invalid password',
          code: 'INVALID_PASSWORD'
        };
      }

      // Update last login timestamp
      await this.updateLastLogin(admin.email);
      
      // Successful authentication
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
          createdAt: admin.createdAt || new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
          loginTime: new Date().toISOString()
        }
      };

    } catch (error) {
      console.error('Login error:', error);
      return {
        success: false,
        message: 'Login failed. Please try again.',
        code: 'UNKNOWN_ERROR',
        error: error.message
      };
    }
  }

  /**
   * Log failed login attempt for security monitoring
   * @param {string} email - Attempted email
   * @param {string} reason - Failure reason
   */
  static async logFailedLoginAttempt(email, reason) {
    try {
      const logRef = push(ref(database, 'LoginAttempts'));
      await set(logRef, {
        email: email,
        reason: reason,
        timestamp: getServerTimestamp(),
        success: false
      });
    } catch (error) {
      console.error('Error logging failed login attempt:', error);
    }
  }

  /**
   * Update admin last login timestamp
   * @param {string} email - Admin email
   */
  static async updateLastLogin(email) {
    try {
      const adminRef = ref(database, 'Admin');
      await update(adminRef, {
        lastLogin: getServerTimestamp(),
        lastLoginEmail: email
      });
    } catch (error) {
      console.error('Error updating last login:', error);
    }
  }

  /**
   * Check if user is authenticated (placeholder for future implementation)
   * @returns {Promise<boolean>} Authentication status
   */
  static async isAuthenticated() {
    // For now, we'll implement a simple check
    // In a real app, you might store auth tokens or session data
    try {
      const adminRef = ref(database, 'Admin');
      const snapshot = await get(adminRef);
      return snapshot.exists();
    } catch (error) {
      console.error('Error checking authentication:', error);
      return false;
    }
  }

  /**
   * Logout (placeholder for future implementation)
   */
  static async logout() {
    await auth().signOut();
    return {
      success: true,
      message: 'Logged out successfully'
    };
  }
}

export default AuthService;
