import AsyncStorage from '@react-native-async-storage/async-storage';
import AuthService from './AuthService';
import { User } from '../contexts/AuthContext';

/**
 * Compatibility layer between old AuthService and new AuthContext
 * This ensures backward compatibility with existing login system
 */
class AuthCompatibility {
  /**
   * Enhanced admin login that works with both old and new systems
   * @param {string} email - Admin email
   * @param {string} password - Admin password
   * @returns {Promise<Object>} Login result
   */
  static async adminLogin(email, password) {
    try {
      console.log('🔐 Starting admin login...');
      
      // Use the existing AuthService for authentication
      const loginResult = await AuthService.adminLogin(email, password);
      
      if (loginResult.success) {
        console.log('✅ AuthService login successful');
        
        // Create user object compatible with new system
        const userData = {
          id: 'admin',
          email: loginResult.user.email,
          name: loginResult.user.name || loginResult.user.email.split('@')[0],
          isAdmin: true,
          loginTime: loginResult.user.loginTime,
          createdAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString()
        };

        // Store in both old and new formats for compatibility
        await AsyncStorage.setItem('adminUser', JSON.stringify(loginResult.user));
        await AsyncStorage.setItem('user', JSON.stringify(userData));
        
        console.log('✅ User data stored successfully');
        
        return {
          success: true,
          message: loginResult.message,
          user: new User(userData)
        };
      } else {
        console.log('❌ AuthService login failed:', loginResult.message);
        return loginResult;
      }
    } catch (error) {
      console.error('❌ Admin login compatibility error:', error);
      return {
        success: false,
        message: 'Login failed. Please try again.',
        error: error.message
      };
    }
  }

  /**
   * Check if user is authenticated (compatible with both systems)
   * @returns {Promise<Object>} Authentication status and user data
   */
  static async checkAuthStatus() {
    try {
      // Check new format first
      const userData = await AsyncStorage.getItem('user');
      if (userData) {
        const user = JSON.parse(userData);
        return {
          isAuthenticated: true,
          user: new User(user)
        };
      }

      // Check old format for backward compatibility
      const adminData = await AsyncStorage.getItem('adminUser');
      if (adminData) {
        const admin = JSON.parse(adminData);
        const user = new User({
          id: 'admin',
          email: admin.email,
          name: admin.name || admin.email.split('@')[0],
          isAdmin: true,
          loginTime: admin.loginTime
        });
        
        return {
          isAuthenticated: true,
          user: user
        };
      }

      return {
        isAuthenticated: false,
        user: null
      };
    } catch (error) {
      console.error('Check auth status error:', error);
      return {
        isAuthenticated: false,
        user: null
      };
    }
  }

  /**
   * Logout from both old and new systems
   * @returns {Promise<Object>} Logout result
   */
  static async logout() {
    try {
      // Clear both storage formats
      await AsyncStorage.removeItem('user');
      await AsyncStorage.removeItem('adminUser');
      
      // Use existing AuthService logout if available
      if (AuthService.logout) {
        await AuthService.logout();
      }
      
      return {
        success: true,
        message: 'Logged out successfully'
      };
    } catch (error) {
      console.error('Logout compatibility error:', error);
      return {
        success: false,
        message: 'Logout failed'
      };
    }
  }

  /**
   * Migrate old session to new format
   * @returns {Promise<boolean>} Migration success
   */
  static async migrateSession() {
    try {
      const adminData = await AsyncStorage.getItem('adminUser');
      if (adminData && !await AsyncStorage.getItem('user')) {
        const admin = JSON.parse(adminData);
        const userData = {
          id: 'admin',
          email: admin.email,
          name: admin.name || admin.email.split('@')[0],
          isAdmin: true,
          loginTime: admin.loginTime,
          createdAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString()
        };
        
        await AsyncStorage.setItem('user', JSON.stringify(userData));
        console.log('✅ Session migrated successfully');
        return true;
      }
      return false;
    } catch (error) {
      console.error('Session migration error:', error);
      return false;
    }
  }
}

export default AuthCompatibility;
