import { getDatabase, ref, onValue, off, set, remove, get, serverTimestamp, push, update, query, orderByChild, equalTo } from '@react-native-firebase/database';
import storage from '@react-native-firebase/storage';
import auth from '@react-native-firebase/auth';
import messaging from '@react-native-firebase/messaging';
import { getApp, getApps } from '@react-native-firebase/app';

// Get the default Firebase app (automatically initialized by React Native Firebase)
let app;
let database;

const initializeFirebase = () => {
  try {
    // Check if any Firebase apps are initialized
    const apps = getApps();
    if (apps.length === 0) {
      throw new Error('No Firebase apps initialized. Check google-services.json configuration.');
    }

    app = getApp();
    const databaseURL = 'https://kid-labs-and-fun-default-rtdb.firebaseio.com';
    database = getDatabase(app, databaseURL);
    
    console.log('✅ Firebase database initialized successfully');
    console.log('Database URL:', databaseURL);
    console.log('App name:', app.name);
    
    return true;
  } catch (error) {
    console.error('❌ Firebase initialization error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      stack: error.stack
    });
    return false;
  }
};

// Initialize Firebase
const isInitialized = initializeFirebase();

/**
 * Database reference helper with validation
 * @param {string} path - Database path
 * @returns {database.Reference} Database reference
 */
export const getDBRef = (path) => {
  if (!database) {
    throw new Error('Database instance not available');
  }
  
  if (!path || path === '' || path === '/') {
    return ref(database);
  }
  
  if (typeof path !== 'string') {
    throw new Error('Path must be a string');
  }
  
  const cleanPath = path.startsWith('/') ? path.substring(1) : path;
  return ref(database, cleanPath);
};

/**
 * Get server timestamp
 * @returns {Object} Server timestamp
 */
export const getServerTimestamp = () => {
  return serverTimestamp();
};

/**
 * Check Firebase connection status with timeout
 * @returns {Promise<boolean>} Connection status
 */
export const checkFirebaseConnection = async () => {
  try {
    if (!database) {
      return false;
    }

    return new Promise(resolve => {
      let settled = false;
      let unsubscribe;
      let timeoutId;
      const finish = connected => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutId);
        unsubscribe?.();
        resolve(connected);
      };
      timeoutId = setTimeout(() => finish(false), 8000);
      unsubscribe = onValue(
        ref(database, '.info/connected'),
        snapshot => {
          // The SDK can emit false before the socket is connected. Wait for
          // a true signal instead of showing a false startup error.
          if (snapshot.val() === true) finish(true);
        },
        error => {
          console.error('Firebase connection listener error:', error);
          finish(false);
        },
      );
    });
  } catch (error) {
    console.error('Firebase connection check error:', error);
    return false;
  }
};

/**
 * Create a real-time listener with error handling
 * @param {string} path - Database path
 * @param {Function} callback - Callback function for data changes
 * @param {Function} errorCallback - Error callback function
 * @returns {Function} Unsubscribe function
 */
export const createRealTimeListener = (path, callback, errorCallback = null) => {
  try {
    const dbRef = typeof path === 'string' ? getDBRef(path) : path;
    
    const unsubscribe = onValue(dbRef, 
      (snapshot) => {
        try {
          callback(snapshot);
        } catch (error) {
          console.error('Callback error:', error);
          if (errorCallback) errorCallback(error);
        }
      },
      (error) => {
        console.error('Firebase listener error:', error);
        if (errorCallback) errorCallback(error);
      }
    );

    return unsubscribe;
  } catch (error) {
    console.error('Error creating real-time listener:', error);
    if (errorCallback) errorCallback(error);
    return () => {}; // Return empty function to prevent crashes
  }
};

// Export database instance and other utilities
export { database, storage, auth, messaging, ref, get, set, update, remove, push, onValue, off, query, orderByChild, equalTo };
export default app;
