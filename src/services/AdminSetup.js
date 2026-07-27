import { ref, get, set } from '@react-native-firebase/database';
import { database, getServerTimestamp } from './firebase';

class AdminSetup {
  /**
   * Check if admin exists in database
   * @returns {Promise<boolean>} Admin exists status
   */
  static async adminExists() {
    try {
      const adminRef = ref(database, 'Admin');
      const snapshot = await get(adminRef);
      return snapshot.exists();
    } catch (error) {
      console.error('Error checking admin existence:', error);
      return false;
    }
  }

  /**
   * Create admin in database if it doesn't exist
   * @param {string} email - Admin email
   * @param {string} password - Admin password
   * @returns {Promise<Object>} Creation result
   */
  static async ensureAdminExists(email, password) {
    try {
      const exists = await this.adminExists();
      
      if (!exists) {
        console.log('Creating admin in database...');
        const adminRef = ref(database, 'Admin');
        await set(adminRef, {
          email: email,
          password: password,
          name: email.split('@')[0],
          phone: '',
          profileImage: '',
          city: '',
          isAdmin: true,
          createdAt: getServerTimestamp(),
          lastLogin: null,
          lastLoginEmail: null
        });
        
        console.log('Admin created successfully');
        return { success: true, message: 'Admin created successfully' };
      } else {
        console.log('Admin already exists');
        return { success: true, message: 'Admin already exists' };
      }
    } catch (error) {
      console.error('Error ensuring admin exists:', error);
      return { 
        success: false, 
        message: 'Failed to create admin', 
        error: error.message 
      };
    }
  }

  /**
   * Get admin data from database
   * @returns {Promise<Object>} Admin data
   */
  static async getAdminData() {
    try {
      const adminRef = ref(database, 'Admin');
      const snapshot = await get(adminRef);
      
      if (snapshot.exists()) {
        const adminData = snapshot.val();
        console.log('✅ Admin node exists');
        console.log('📧 Email in database:', adminData.email);
        console.log('🔑 Password exists:', adminData.password);
        console.log('📅 Last login:', adminData.lastLogin);
        return {
          success: true,
          admin: snapshot.val()
        };
      } else {
        return {
          success: false,
          message: 'Admin not found'
        };
      }
    } catch (error) {
      console.error('Error getting admin data:', error);
      return {
        success: false,
        message: 'Failed to get admin data',
        error: error.message
      };
    }
  }
}

export default AdminSetup;
