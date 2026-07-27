import { getDatabase, ref, get, set, remove } from '@react-native-firebase/database';
import { getApp, getApps } from '@react-native-firebase/app';
import AsyncStorage from '@react-native-async-storage/async-storage';

class FirebaseFix {
  /**
   * Comprehensive Firebase connection fix
   * @returns {Promise<Object>} Fix results
   */
  static async fixFirebaseConnection() {
    console.log('🔧 Starting Firebase connection fix...');
    
    const fixResults = {
      success: false,
      steps: [],
      errors: [],
      warnings: [],
      recommendations: []
    };

    try {
      // Step 1: Check Firebase app initialization
      console.log('Step 1: Checking Firebase app initialization...');
      const apps = getApps();
      
      if (apps.length === 0) {
        fixResults.errors.push('No Firebase apps initialized');
        fixResults.recommendations.push('Check google-services.json file');
        fixResults.recommendations.push('Rebuild the app after adding Firebase config');
        return fixResults;
      }
      
      fixResults.steps.push('✅ Firebase app initialized');
      console.log('✅ Firebase apps found:', apps.length);

      // Step 2: Get database instance with correct URL
      console.log('Step 2: Getting database instance...');
      const app = getApp();
      const databaseURL = 'https://kid-labs-and-fun-default-rtdb.firebaseio.com';
      const database = getDatabase(app, databaseURL);
      
      if (!database) {
        fixResults.errors.push('Failed to get database instance');
        return fixResults;
      }
      
      fixResults.steps.push('✅ Database instance created');
      console.log('✅ Database instance created with URL:', databaseURL);

      // Step 3: Test basic connectivity
      console.log('Step 3: Testing basic connectivity...');
      try {
        const connectedRef = ref(database, '.info/connected');
        const connectedSnapshot = await get(connectedRef);
        
        if (connectedSnapshot.exists()) {
          const isConnected = connectedSnapshot.val();
          fixResults.steps.push(`✅ Connection status: ${isConnected}`);
          console.log('✅ Connection status:', isConnected);
        } else {
          fixResults.warnings.push('Connection status unavailable');
        }
      } catch (connectError) {
        fixResults.errors.push(`Connection test failed: ${connectError.message}`);
        console.error('❌ Connection test error:', connectError);
      }

      // Step 4: Test database read access
      console.log('Step 4: Testing database read access...');
      try {
        // Try to read from a simple path first
        const testRef = ref(database, 'test');
        const testSnapshot = await get(testRef);
        
        fixResults.steps.push('✅ Database read access working');
        console.log('✅ Database read test successful');
      } catch (readError) {
        fixResults.errors.push(`Read access failed: ${readError.message}`);
        console.error('❌ Read access error:', readError);
        
        // Check if it's a permission issue
        if (readError.code === 'PERMISSION_DENIED') {
          fixResults.recommendations.push('Check Firebase database rules');
          fixResults.recommendations.push('Ensure read access is allowed');
        }
      }

      // Step 5: Test database write access
      console.log('Step 5: Testing database write access...');
      try {
        const writeTestRef = ref(database, 'connectionTest');
        const testData = {
          timestamp: Date.now(),
          test: true,
          source: 'React Native Fix'
        };
        
        await set(writeTestRef, testData);
        fixResults.steps.push('✅ Database write access working');
        console.log('✅ Database write test successful');
        
        // Clean up test data
        await remove(writeTestRef);
        fixResults.steps.push('✅ Test data cleaned up');
        
      } catch (writeError) {
        fixResults.errors.push(`Write access failed: ${writeError.message}`);
        console.error('❌ Write access error:', writeError);
        
        if (writeError.code === 'PERMISSION_DENIED') {
          fixResults.recommendations.push('Check Firebase database rules');
          fixResults.recommendations.push('Ensure write access is allowed');
        }
      }

      // Step 6: Test specific app data access
      console.log('Step 6: Testing app-specific data access...');
      try {
        // Test Events access
        const eventsRef = ref(database, 'Events');
        const eventsSnapshot = await get(eventsRef);
        
        if (eventsSnapshot.exists()) {
          const eventsData = eventsSnapshot.val();
          const eventsCount = Object.keys(eventsData).length;
          fixResults.steps.push(`✅ Events data accessible: ${eventsCount} events`);
          console.log(`✅ Events accessible: ${eventsCount} events found`);
        } else {
          fixResults.warnings.push('Events node is empty or doesn\'t exist');
          fixResults.recommendations.push('Create Events node in Firebase console');
        }

        // Test Admin access
        const adminRef = ref(database, 'Admin');
        const adminSnapshot = await get(adminRef);
        
        if (adminSnapshot.exists()) {
          fixResults.steps.push('✅ Admin data accessible');
          console.log('✅ Admin data accessible');
        } else {
          fixResults.warnings.push('Admin node doesn\'t exist');
          fixResults.recommendations.push('Create Admin node in Firebase console');
        }
        
      } catch (dataError) {
        fixResults.errors.push(`App data access failed: ${dataError.message}`);
        console.error('❌ App data access error:', dataError);
      }

      // Step 7: Clear any cached connection issues
      console.log('Step 7: Clearing cached connection data...');
      try {
        await AsyncStorage.removeItem('firebase_connection_error');
        await AsyncStorage.removeItem('firebase_last_error');
        fixResults.steps.push('✅ Cached error data cleared');
      } catch (cacheError) {
        fixResults.warnings.push('Failed to clear cache');
      }

      // Determine overall success
      if (fixResults.errors.length === 0) {
        fixResults.success = true;
        fixResults.steps.push('🎉 Firebase connection fix completed successfully');
        console.log('🎉 Firebase connection fix completed successfully');
      } else {
        fixResults.recommendations.push('Review errors and follow recommendations');
        console.log('⚠️ Firebase connection fix completed with errors');
      }

    } catch (error) {
      fixResults.errors.push(`Fix process failed: ${error.message}`);
      console.error('❌ Firebase fix process error:', error);
    }

    return fixResults;
  }

  /**
   * Create Firebase database rules for testing
   * @returns {Object} Suggested database rules
   */
  static getSuggestedDatabaseRules() {
    return {
      rules: {
        ".read": "true",
        ".write": "true",
        "Events": {
          ".read": "true",
          ".write": "true"
        },
        "Admin": {
          ".read": "true",
          ".write": "true"
        },
        "Users": {
          ".read": "true",
          ".write": "true"
        },
        "connectionTest": {
          ".read": "true",
          ".write": "true"
        }
      }
    };
  }

  /**
   * Get package name from google-services.json
   * @returns {Promise<Object>} Package info
   */
  static async checkPackageConfiguration() {
    try {
      // This would need to be implemented based on your build configuration
      // For now, return the expected package names
      return {
        expectedPackages: [
          'com.kidlabsadmin',
          'com.alphacoders.adminchildrenevents',
          'com.alphacoders.childrenevents',
          'com.kidLabs.kidlabsandfunbusiness'
        ],
        currentPackage: 'com.kidlabsadmin', // This should match your app's package name
        recommendation: 'Ensure your app package name matches one in google-services.json'
      };
    } catch (error) {
      return {
        error: error.message,
        recommendation: 'Check google-services.json configuration'
      };
    }
  }

  /**
   * Generate comprehensive troubleshooting report
   * @returns {Promise<Object>} Troubleshooting report
   */
  static async generateTroubleshootingReport() {
    console.log('📋 Generating Firebase troubleshooting report...');
    
    const report = {
      timestamp: new Date().toISOString(),
      fixResults: null,
      packageConfig: null,
      suggestedRules: null,
      actionItems: []
    };

    // Run connection fix
    report.fixResults = await this.fixFirebaseConnection();
    
    // Check package configuration
    report.packageConfig = await this.checkPackageConfiguration();
    
    // Get suggested rules
    report.suggestedRules = this.getSuggestedDatabaseRules();

    // Generate action items based on results
    if (report.fixResults.errors.length > 0) {
      report.actionItems.push('🔧 Fix Firebase connection errors');
      report.actionItems.push('📋 Check Firebase console for database rules');
      report.actionItems.push('🔄 Restart the app after making changes');
    }

    if (report.fixResults.warnings.length > 0) {
      report.actionItems.push('⚠️ Review warnings and create missing data nodes');
    }

    if (report.fixResults.recommendations.length > 0) {
      report.actionItems.push('💡 Follow all recommendations');
    }

    console.log('📋 Troubleshooting report generated:', report);
    return report;
  }
}

export default FirebaseFix;
