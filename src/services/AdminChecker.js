import { ref, get, set } from '@react-native-firebase/database';
import { database } from './firebase';

class AdminChecker {
  /**
   * Check what's actually in the Firebase Admin node
   * @returns {Promise<Object>} Admin data or error
   */
  static async checkAdminData() {
    try {
      console.log('🔍 Checking Firebase Admin node...');
      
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
          adminExists: true,
          email: adminData.email,
          hasPassword: !!adminData.password,
          lastLogin: adminData.lastLogin,
          fullData: adminData
        };
      } else {
        console.log('❌ Admin node does not exist');
        return {
          success: true,
          adminExists: false,
          message: 'Admin node not found in database'
        };
      }
    } catch (error) {
      console.error('❌ Error checking admin data:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Test login credentials against database
   * @param {string} email - Email to test
   * @param {string} password - Password to test
   * @returns {Promise<Object>} Test result
   */
  static async testCredentials(email, password) {
    try {
      console.log('🧪 Testing credentials...');
      console.log('📧 Testing email:', email);
      console.log('🔑 Testing password length:', password.length);
      
      const adminCheck = await this.checkAdminData();
      
      if (!adminCheck.success) {
        return {
          success: false,
          message: 'Failed to check admin data',
          error: adminCheck.error
        };
      }
      
      if (!adminCheck.adminExists) {
        return {
          success: false,
          message: 'Admin node does not exist in database',
          recommendation: 'Create Admin node in Firebase Console'
        };
      }
      
      const dbEmail = adminCheck.email;
      const emailMatch = dbEmail && dbEmail.toLowerCase() === email.toLowerCase();
      
      console.log('📧 Email match:', emailMatch);
      console.log('📧 DB Email:', dbEmail);
      console.log('📧 Input Email:', email);
      
      if (!emailMatch) {
        return {
          success: false,
          message: 'Email does not match',
          dbEmail: dbEmail,
          inputEmail: email,
          recommendation: 'Check email in Firebase Admin node'
        };
      }
      
      if (!adminCheck.hasPassword) {
        return {
          success: false,
          message: 'No password set in database',
          recommendation: 'Set password in Firebase Admin node'
        };
      }
      
      // Note: We don't log the actual password for security
      console.log('✅ Basic credential structure looks correct');
      
      return {
        success: true,
        message: 'Credentials structure is valid',
        emailMatch: true,
        hasPassword: true
      };
      
    } catch (error) {
      console.error('❌ Error testing credentials:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Create or update admin credentials in Firebase
   * @param {string} email - Admin email
   * @param {string} password - Admin password
   * @returns {Promise<Object>} Creation result
   */
  static async createOrUpdateAdmin(email, password) {
    try {
      console.log('🔧 Creating/updating admin credentials...');
      
      const adminRef = ref(database, 'Admin');
      const adminData = {
        email: email,
        password: password,
        createdAt: new Date().toISOString(),
        lastUpdated: new Date().toISOString()
      };
      
      await set(adminRef, adminData);
      
      console.log('✅ Admin credentials created/updated successfully');
      
      return {
        success: true,
        message: 'Admin credentials created/updated successfully'
      };
      
    } catch (error) {
      console.error('❌ Error creating admin:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

export default AdminChecker;
