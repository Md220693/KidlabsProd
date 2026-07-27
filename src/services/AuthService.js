import { ref, get, set, push, update } from '@react-native-firebase/database';
import { database, checkFirebaseConnection, getServerTimestamp } from './firebase';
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

      const isConnected = await checkFirebaseConnection();
      if (!isConnected) {
        return {
          success: false,
          message: 'Unable to connect to server. Please check your internet connection.',
          code: 'NETWORK_ERROR',
        };
      }

      // Ensure email is not already registered
      const usersRef = ref(database, 'Users');
      const snapshot = await get(usersRef);

      if (snapshot.exists()) {
        let emailTaken = false;
        snapshot.forEach(child => {
          const existing = child.val();
          if (existing?.email?.toLowerCase() === email) {
            emailTaken = true;
          }
        });

        if (emailTaken) {
          return {
            success: false,
            message: 'An account with this email already exists',
            code: 'EMAIL_EXISTS',
          };
        }
      }

      const newUserRef = push(usersRef);
      const userId = newUserRef.key;

      const user = new User({
        id: userId,
        name,
        email,
        phone,
        city,
        password,
        isAdmin: false,
        createdAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString(),
      });

      await set(newUserRef, {
        ...user.toFirebaseObject(),
        createdAt: getServerTimestamp(),
        lastUpdated: getServerTimestamp(),
      });

      return {
        success: true,
        message: 'Account created successfully',
        code: 'REGISTER_SUCCESS',
        user: user.toPublicObject(),
      };
    } catch (error) {
      console.error('Register user error:', error);
      return {
        success: false,
        message: 'Could not create account. Please try again.',
        code: 'UNKNOWN_ERROR',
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
    try {
      // Clear any stored authentication data
      // For now, just return success
      return {
        success: true,
        message: 'Logged out successfully'
      };
    } catch (error) {
      console.error('Logout error:', error);
      return {
        success: false,
        message: 'Logout failed'
      };
    }
  }
}

export default AuthService;
