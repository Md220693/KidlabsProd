import { ref, get, set, update } from '@react-native-firebase/database';
import { getFunctions, httpsCallable } from '@react-native-firebase/functions';
import { database, getServerTimestamp } from './firebase';

class UserService {
  static async getAllUsers() {
    try {
      const snapshot = await get(ref(database, 'Users'));
      const users = [];
      if (snapshot.exists()) {
        snapshot.forEach(child => users.push({ id: child.key, ...(child.val() || {}) }));
      }
      return { success: true, users };
    } catch (error) {
      console.error('Error getting all users:', error);
      return { success: false, message: 'Failed to load users', users: [] };
    }
  }

  static async updateUserByAdmin(userId, changes) {
    try {
      if (!userId) return { success: false, message: 'User ID is required' };
      const allowedChanges = {};
      ['name', 'phone', 'city', 'role', 'organizerId'].forEach(key => {
        if (Object.prototype.hasOwnProperty.call(changes, key)) allowedChanges[key] = changes[key];
      });
      allowedChanges.lastUpdated = getServerTimestamp();
      await update(ref(database, `Users/${userId}`), allowedChanges);
      return { success: true };
    } catch (error) {
      console.error('Admin user update error:', error);
      return { success: false, message: error.message || 'Failed to update user' };
    }
  }

  static async deleteUserByAdmin(userId) {
    try {
      const deleteUser = httpsCallable(getFunctions(), 'adminDeleteUser');
      const result = await deleteUser({ userId });
      return { success: true, ...(result.data || {}) };
    } catch (error) {
      console.error('Admin user deletion error:', error);
      return { success: false, message: error.message || 'Failed to delete user' };
    }
  }

  /**
   * Get user profile data
   * @param {string} userId - User ID
   * @returns {Promise<Object>} User profile result
   */
  static async getUserProfile(userId) {
    try {
      if (!userId) {
        return {
          success: false,
          message: 'User ID is required'
        };
      }

      const userRef = ref(database, `Users/${userId}`);
      const snapshot = await get(userRef);

      if (snapshot.exists()) {
        return {
          success: true,
          user: snapshot.val()
        };
      } else {
        return {
          success: false,
          message: 'User not found'
        };
      }
    } catch (error) {
      console.error('Error getting user profile:', error);
      return {
        success: false,
        message: 'Failed to get user profile',
        error: error.message
      };
    }
  }

  /**
   * Update user profile
   * @param {string} userId - User ID
   * @param {Object} profileData - Profile data to update
   * @returns {Promise<Object>} Update result
   */
  static async updateUserProfile(userId, profileData) {
    try {
      if (!userId) {
        return {
          success: false,
          message: 'User ID is required'
        };
      }

      const userRef = ref(database, `Users/${userId}`);
      const updateData = {
        ...profileData,
        lastUpdated: getServerTimestamp()
      };

      await update(userRef, updateData);

      return {
        success: true,
        message: 'Profile updated successfully'
      };
    } catch (error) {
      console.error('Error updating user profile:', error);
      return {
        success: false,
        message: 'Failed to update profile',
        error: error.message
      };
    }
  }

  /**
   * Create user profile
   * @param {string} userId - User ID
   * @param {Object} userData - User data
   * @returns {Promise<Object>} Creation result
   */
  static async createUserProfile(userId, userData) {
    try {
      if (!userId) {
        return {
          success: false,
          message: 'User ID is required'
        };
      }

      const userRef = ref(database, `Users/${userId}`);
      const userProfile = {
        ...userData,
        createdAt: getServerTimestamp(),
        lastUpdated: getServerTimestamp()
      };

      await set(userRef, userProfile);

      return {
        success: true,
        message: 'User profile created successfully',
        user: userProfile
      };
    } catch (error) {
      console.error('Error creating user profile:', error);
      return {
        success: false,
        message: 'Failed to create user profile',
        error: error.message
      };
    }
  }

  /**
   * Get user statistics (for admin dashboard)
   * @returns {Promise<Object>} User statistics
   */
  static async getUserStats() {
    try {
      const usersRef = ref(database, 'Users');
      const snapshot = await get(usersRef);

      let totalUsers = 0;
      let activeUsers = 0;
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      if (snapshot.exists()) {
        snapshot.forEach((childSnapshot) => {
          totalUsers++;
          const user = childSnapshot.val();
          
          if (user.lastLoginAt) {
            const lastLogin = new Date(user.lastLoginAt);
            if (lastLogin > thirtyDaysAgo) {
              activeUsers++;
            }
          }
        });
      }

      return {
        success: true,
        stats: {
          totalUsers,
          activeUsers,
          inactiveUsers: totalUsers - activeUsers
        }
      };
    } catch (error) {
      console.error('Error getting user stats:', error);
      return {
        success: false,
        message: 'Failed to get user statistics',
        stats: {
          totalUsers: 0,
          activeUsers: 0,
          inactiveUsers: 0
        }
      };
    }
  }
}

export default UserService;
