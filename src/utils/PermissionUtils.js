/**
 * Permission utility functions for handling app permissions
 */
import { Platform, Alert } from 'react-native';
import { request, check, PERMISSIONS, RESULTS, requestMultiple } from 'react-native-permissions';

class PermissionUtils {
  /**
   * Request all necessary permissions for the app
   * @returns {Promise<Object>} - Detailed permission results
   */
  static async requestAllPermissions() {
    try {
      let permissions = [];
      
      if (Platform.OS === 'android') {
        // For Android 13+ (API 33+), use READ_MEDIA_IMAGES instead of READ_EXTERNAL_STORAGE
        const androidVersion = Platform.Version;
        
        permissions = [PERMISSIONS.ANDROID.CAMERA];
        
        if (androidVersion >= 33) {
          // Android 13+ uses granular media permissions
          permissions.push(PERMISSIONS.ANDROID.READ_MEDIA_IMAGES);
        } else {
          // Android 12 and below
          permissions.push(
            PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE,
            PERMISSIONS.ANDROID.WRITE_EXTERNAL_STORAGE
          );
        }
      } else {
        permissions = [
          PERMISSIONS.IOS.CAMERA,
          PERMISSIONS.IOS.PHOTO_LIBRARY,
        ];
      }

      console.log('Requesting permissions:', permissions);
      const results = await requestMultiple(permissions);
      
      let camera = false;
      let storage = false;
      
      if (Platform.OS === 'android') {
        camera = results[PERMISSIONS.ANDROID.CAMERA] === RESULTS.GRANTED;
        
        const androidVersion = Platform.Version;
        if (androidVersion >= 33) {
          // Android 13+ uses READ_MEDIA_IMAGES
          storage = results[PERMISSIONS.ANDROID.READ_MEDIA_IMAGES] === RESULTS.GRANTED;
        } else {
          // Android 12 and below
          storage = results[PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE] === RESULTS.GRANTED ||
                   results[PERMISSIONS.ANDROID.WRITE_EXTERNAL_STORAGE] === RESULTS.GRANTED;
        }
      } else {
        camera = results[PERMISSIONS.IOS.CAMERA] === RESULTS.GRANTED;
        storage = results[PERMISSIONS.IOS.PHOTO_LIBRARY] === RESULTS.GRANTED;
      }

      const permissionResults = {
        camera,
        storage,
        location: false, // We'll add this later if needed
        allGranted: camera && storage
      };

      console.log('Permission results:', permissionResults);
      return permissionResults;
    } catch (error) {
      console.error('Permission request error:', error);
      return {
        camera: false,
        storage: false,
        location: false,
        allGranted: false
      };
    }
  }

  /**
   * Check if camera permissions are granted
   * @returns {Promise<boolean>} - Camera permission status
   */
  static async checkCameraPermission() {
    try {
      const permission = Platform.OS === 'android' 
        ? PERMISSIONS.ANDROID.CAMERA 
        : PERMISSIONS.IOS.CAMERA;
      
      const result = await check(permission);
      return result === RESULTS.GRANTED;
    } catch (error) {
      console.error('Camera permission check error:', error);
      return false;
    }
  }

  /**
   * Check if storage permissions are granted
   * @returns {Promise<boolean>} - Storage permission status
   */
  static async checkStoragePermission() {
    try {
      if (Platform.OS === 'android') {
        const androidVersion = Platform.Version;
        
        if (androidVersion >= 33) {
          // Android 13+ uses READ_MEDIA_IMAGES
          const result = await check(PERMISSIONS.ANDROID.READ_MEDIA_IMAGES);
          return result === RESULTS.GRANTED;
        } else {
          // Android 12 and below
          const readResult = await check(PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE);
          const writeResult = await check(PERMISSIONS.ANDROID.WRITE_EXTERNAL_STORAGE);
          return readResult === RESULTS.GRANTED || writeResult === RESULTS.GRANTED;
        }
      } else {
        const result = await check(PERMISSIONS.IOS.PHOTO_LIBRARY);
        return result === RESULTS.GRANTED;
      }
    } catch (error) {
      console.error('Storage permission check error:', error);
      return false;
    }
  }

  /**
   * Request camera permission specifically
   * @returns {Promise<boolean>} - Camera permission granted
   */
  static async requestCameraPermission() {
    try {
      const permission = Platform.OS === 'android' 
        ? PERMISSIONS.ANDROID.CAMERA 
        : PERMISSIONS.IOS.CAMERA;
      
      const result = await request(permission);
      return result === RESULTS.GRANTED;
    } catch (error) {
      console.error('Camera permission request error:', error);
      return false;
    }
  }

  /**
   * Request storage permissions specifically
   * @returns {Promise<boolean>} - Storage permission granted
   */
  static async requestStoragePermission() {
    try {
      if (Platform.OS === 'android') {
        const androidVersion = Platform.Version;
        
        if (androidVersion >= 33) {
          // Android 13+ uses READ_MEDIA_IMAGES
          const result = await request(PERMISSIONS.ANDROID.READ_MEDIA_IMAGES);
          return result === RESULTS.GRANTED;
        } else {
          // Android 12 and below
          const results = await requestMultiple([
            PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE,
            PERMISSIONS.ANDROID.WRITE_EXTERNAL_STORAGE,
          ]);
          
          return (
            results[PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE] === RESULTS.GRANTED ||
            results[PERMISSIONS.ANDROID.WRITE_EXTERNAL_STORAGE] === RESULTS.GRANTED
          );
        }
      } else {
        const result = await request(PERMISSIONS.IOS.PHOTO_LIBRARY);
        return result === RESULTS.GRANTED;
      }
    } catch (error) {
      console.error('Storage permission request error:', error);
      return false;
    }
  }

  /**
   * Show permission denied dialog
   * @param {string} permissionType - Type of permission (camera, storage, etc.)
   */
  static showPermissionDeniedDialog(permissionType) {
    Alert.alert(
      'Permission Required',
      `${permissionType} permission is required for this feature. Please enable it in app settings.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Settings', 
          onPress: () => {
            // You can add linking to app settings here if needed
            console.log('Navigate to app settings');
          }
        },
      ]
    );
  }

  /**
   * Check if all required permissions are granted
   * @returns {Promise<Object>} - Detailed permission status
   */
  static async getPermissionStatus() {
    try {
      const camera = await this.checkCameraPermission();
      const storage = await this.checkStoragePermission();

      const status = {
        camera,
        storage,
        location: false, // We don't need location for now
        allGranted: camera && storage
      };

      console.log('Current permission status:', status);
      return status;
    } catch (error) {
      console.error('Permission status check error:', error);
      return {
        camera: false,
        storage: false,
        location: false,
        allGranted: false
      };
    }
  }
}

export default PermissionUtils;
