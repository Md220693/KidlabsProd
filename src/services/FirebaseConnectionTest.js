import { getDatabase, ref, get, connectDatabaseEmulator } from '@react-native-firebase/database';
import { getApp, getApps } from '@react-native-firebase/app';

class FirebaseConnectionTest {
  /**
   * Test Firebase connection and configuration
   * @returns {Promise<Object>} Connection test results
   */
  static async testConnection() {
    const results = {
      appInitialized: false,
      databaseConnected: false,
      canReadData: false,
      canWriteData: false,
      errors: [],
      warnings: []
    };

    try {
      // Test 1: Check if Firebase app is initialized
      console.log('🔍 Testing Firebase app initialization...');
      const apps = getApps();
      
      if (apps.length === 0) {
        results.errors.push('No Firebase apps initialized');
        return results;
      }
      
      results.appInitialized = true;
      console.log('✅ Firebase app initialized successfully');
      console.log('Available apps:', apps.map(app => app.name));

      // Test 2: Get database instance
      console.log('🔍 Testing database connection...');
      const app = getApp();
      const database = getDatabase(app, 'https://kid-labs-and-fun-default-rtdb.firebaseio.com');
      
      if (!database) {
        results.errors.push('Failed to get database instance');
        return results;
      }
      
      results.databaseConnected = true;
      console.log('✅ Database instance created successfully');

      // Test 3: Test read access
      console.log('🔍 Testing database read access...');
      try {
        const testRef = ref(database, '.info/connected');
        const snapshot = await get(testRef);
        
        if (snapshot.exists()) {
          results.canReadData = true;
          console.log('✅ Database read access successful');
          console.log('Connection status:', snapshot.val());
        } else {
          results.warnings.push('Connection status unavailable');
        }
      } catch (readError) {
        console.error('❌ Database read test failed:', readError);
        results.errors.push(`Read test failed: ${readError.message}`);
      }

      // Test 4: Test specific data access
      console.log('🔍 Testing specific data access...');
      try {
        const eventsRef = ref(database, 'Events');
        const eventsSnapshot = await get(eventsRef);
        
        if (eventsSnapshot.exists()) {
          const eventsCount = Object.keys(eventsSnapshot.val()).length;
          console.log(`✅ Events data accessible: ${eventsCount} events found`);
          results.canReadData = true;
        } else {
          console.log('⚠️ Events node is empty or doesn\'t exist');
          results.warnings.push('Events node is empty');
          results.canReadData = true; // Still connected, just no data
        }
      } catch (eventsError) {
        console.error('❌ Events access failed:', eventsError);
        results.errors.push(`Events access failed: ${eventsError.message}`);
      }

      // Test 5: Test admin data access
      console.log('🔍 Testing admin data access...');
      try {
        const adminRef = ref(database, 'Admin');
        const adminSnapshot = await get(adminRef);
        
        if (adminSnapshot.exists()) {
          console.log('✅ Admin data accessible');
        } else {
          console.log('⚠️ Admin node doesn\'t exist');
          results.warnings.push('Admin node not found');
        }
      } catch (adminError) {
        console.error('❌ Admin access failed:', adminError);
        results.errors.push(`Admin access failed: ${adminError.message}`);
      }

    } catch (error) {
      console.error('❌ Firebase connection test failed:', error);
      results.errors.push(`Connection test failed: ${error.message}`);
    }

    return results;
  }

  /**
   * Get detailed Firebase configuration info
   * @returns {Object} Configuration details
   */
  static getConfigInfo() {
    try {
      const apps = getApps();
      const configInfo = {
        appsCount: apps.length,
        apps: apps.map(app => ({
          name: app.name,
          options: app.options
        }))
      };

      console.log('Firebase Configuration:', configInfo);
      return configInfo;
    } catch (error) {
      console.error('Failed to get config info:', error);
      return { error: error.message };
    }
  }

  /**
   * Test network connectivity
   * @returns {Promise<boolean>} Network status
   */
  static async testNetworkConnectivity() {
    try {
      const response = await fetch('https://www.google.com', {
        method: 'HEAD',
        timeout: 5000
      });
      return response.ok;
    } catch (error) {
      console.error('Network connectivity test failed:', error);
      return false;
    }
  }

  /**
   * Run comprehensive diagnostics
   * @returns {Promise<Object>} Diagnostic results
   */
  static async runDiagnostics() {
    console.log('🚀 Starting Firebase diagnostics...');
    
    const diagnostics = {
      timestamp: new Date().toISOString(),
      networkConnected: false,
      firebaseResults: null,
      configInfo: null,
      recommendations: []
    };

    // Test network connectivity
    console.log('🔍 Testing network connectivity...');
    diagnostics.networkConnected = await this.testNetworkConnectivity();
    
    if (!diagnostics.networkConnected) {
      diagnostics.recommendations.push('Check internet connection');
      console.log('❌ Network connectivity failed');
    } else {
      console.log('✅ Network connectivity successful');
    }

    // Get configuration info
    diagnostics.configInfo = this.getConfigInfo();

    // Test Firebase connection
    diagnostics.firebaseResults = await this.testConnection();

    // Generate recommendations
    if (diagnostics.firebaseResults.errors.length > 0) {
      diagnostics.recommendations.push('Check Firebase configuration');
      diagnostics.recommendations.push('Verify google-services.json is correct');
      diagnostics.recommendations.push('Check Firebase project settings');
    }

    if (diagnostics.firebaseResults.warnings.length > 0) {
      diagnostics.recommendations.push('Review Firebase database structure');
    }

    if (!diagnostics.firebaseResults.canReadData) {
      diagnostics.recommendations.push('Check Firebase database rules');
      diagnostics.recommendations.push('Verify database URL is correct');
    }

    console.log('📊 Diagnostics complete:', diagnostics);
    return diagnostics;
  }
}

export default FirebaseConnectionTest;
