import { database, checkFirebaseConnection } from './firebase';
import { ref, set, get } from '@react-native-firebase/database';

/**
 * Simple Firebase connection test
 */
export const testFirebaseConnection = async () => {
  try {
    console.log('Testing Firebase connection...');
    
    // Test 1: Check if database is available
    if (!database) {
      throw new Error('Database instance not available');
    }
    
    // Test 2: Try to write and read a test value
    const testRef = ref(database, 'connectionTest');
    const testData = {
      test: true,
      timestamp: Date.now(),
      message: 'Firebase connection test successful'
    };
    
    await set(testRef, testData);
    console.log('✅ Firebase write test successful');
    
    const snapshot = await get(testRef);
    if (snapshot.exists()) {
      console.log('✅ Firebase read test successful');
      console.log('Test data:', snapshot.val());
      return {
        success: true,
        message: 'Firebase connection test successful',
        data: snapshot.val()
      };
    } else {
      throw new Error('Failed to read test data');
    }
    
  } catch (error) {
    console.error('❌ Firebase connection test failed:', error);
    return {
      success: false,
      message: 'Firebase connection test failed',
      error: error.message
    };
  }
};

/**
 * Test Firebase services availability
 */
export const testFirebaseServices = () => {
  const services = {
    database: !!database,
    app: true, // App is always available if we reach this point
  };
  
  console.log('Firebase services status:', services);
  return services;
};
