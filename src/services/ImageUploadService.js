/**
 * Image Upload Service for handling device gallery access and image selection
 */
import { Alert, Platform } from 'react-native';
import { launchImageLibrary, launchCamera, MediaType } from 'react-native-image-picker';
import PermissionUtils from '../utils/PermissionUtils';

class ImageUploadService {
  /**
   * Request necessary permissions for image access
   * @returns {Promise<boolean>} Permission granted status
   */
  static async requestPermissions() {
    return await PermissionUtils.requestAllPermissions();
  }

  /**
   * Show image selection options (Camera or Gallery)
   * @param {Function} onImageSelected - Callback when image is selected
   * @param {Object} options - Additional options for image picker
   * @returns {void}
   */
  static showImagePicker(onImageSelected, options = {}) {
    console.log('ImageUploadService: showImagePicker called');
    
    const defaultOptions = {
      title: 'Select Event Image',
      cancelButtonTitle: 'Cancel',
      takePhotoButtonTitle: 'Take Photo',
      chooseFromLibraryButtonTitle: 'Choose from Gallery',
      allowsEditing: false,
      ...options
    };

    Alert.alert(
      defaultOptions.title,
      'Choose an option',
      [
        { 
          text: 'Camera', 
          onPress: () => {
            console.log('ImageUploadService: Camera option selected');
            this.openCamera(onImageSelected, defaultOptions);
          }
        },
        { 
          text: 'Gallery', 
          onPress: () => {
            console.log('ImageUploadService: Gallery option selected');
            this.openGallery(onImageSelected, defaultOptions);
          }
        },
        { 
          text: 'Cancel', 
          style: 'cancel',
          onPress: () => console.log('ImageUploadService: Selection cancelled')
        },
      ],
      { cancelable: true }
    );
  }

  /**
   * Open device camera for image capture
   * @param {Function} onImageSelected - Callback when image is captured
   * @param {Object} options - Camera options
   * @returns {void}
   */
  static async openCamera(onImageSelected, options = {}) {
    console.log('ImageUploadService: openCamera called');
    
    try {
      // Check and request permissions
      console.log('ImageUploadService: Checking camera permissions...');
      const permissionStatus = await PermissionUtils.getPermissionStatus();
      console.log('ImageUploadService: Current permission status:', permissionStatus);
      
      if (!permissionStatus.camera) {
        console.log('ImageUploadService: Camera permission not granted, requesting...');
        // Try to request camera permission
        const newPermissionStatus = await PermissionUtils.requestAllPermissions();
        console.log('ImageUploadService: New permission status after request:', newPermissionStatus);
        
        if (!newPermissionStatus.camera) {
          console.log('ImageUploadService: Camera permission denied');
          Alert.alert(
            'Permission Required', 
            'Camera access is needed to take photos for events. Please enable camera permission in settings.'
          );
          return;
        }
      }
      
      console.log('ImageUploadService: Camera permission granted, launching camera...');
    } catch (error) {
      console.error('Camera permission error:', error);
      Alert.alert('Error', 'Unable to access camera. Please check permissions.');
      return;
    }

    const imagePickerOptions = {
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 1024,
      maxHeight: 1024,
      includeBase64: false,
      saveToPhotos: false,
      ...options
    };

    launchCamera(imagePickerOptions, (response) => {
      this.handleImagePickerResponse(response, onImageSelected);
    });
  }

  /**
   * Open device gallery for image selection
   * @param {Function} onImageSelected - Callback when image is selected
   * @param {Object} options - Gallery options
   * @returns {void}
   */
  static async openGallery(onImageSelected, options = {}) {
    console.log('ImageUploadService: openGallery called');
    
    try {
      // Check and request permissions
      console.log('ImageUploadService: Checking gallery permissions...');
      const permissionStatus = await PermissionUtils.getPermissionStatus();
      console.log('ImageUploadService: Current permission status:', permissionStatus);
      
      if (!permissionStatus.storage) {
        console.log('ImageUploadService: Storage permission not granted, requesting...');
        // Try to request storage permission
        const newPermissionStatus = await PermissionUtils.requestAllPermissions();
        console.log('ImageUploadService: New permission status after request:', newPermissionStatus);
        
        if (!newPermissionStatus.storage) {
          console.log('ImageUploadService: Storage permission denied');
          Alert.alert(
            'Permission Required', 
            'Photo library access is needed to select images for events. Please enable photo permission in settings.'
          );
          return;
        }
      }
      
      console.log('ImageUploadService: Storage permission granted, launching gallery...');
    } catch (error) {
      console.error('Gallery permission error:', error);
      Alert.alert('Error', 'Unable to access photo library. Please check permissions.');
      return;
    }

    const imagePickerOptions = {
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 1024,
      maxHeight: 1024,
      includeBase64: false,
      selectionLimit: 1,
      ...options
    };

    launchImageLibrary(imagePickerOptions, (response) => {
      this.handleImagePickerResponse(response, onImageSelected);
    });
  }

  /**
   * Handle response from image picker
   * @param {Object} response - Image picker response
   * @param {Function} onImageSelected - Success callback
   * @returns {void}
   */
  static handleImagePickerResponse(response, onImageSelected) {
    if (response.didCancel) {
      console.log('User cancelled image picker');
      return;
    }

    if (response.errorCode) {
      console.error('ImagePicker Error:', response.errorMessage);
      Alert.alert('Error', 'Failed to select image. Please try again.');
      return;
    }

    if (response.assets && response.assets.length > 0) {
      const selectedImage = response.assets[0];
      
      // Validate the selected image
      const validation = this.validateImage(selectedImage);
      if (!validation.isValid) {
        Alert.alert('Invalid Image', validation.error);
        return;
      }

      // Call success callback with image data
      onImageSelected(selectedImage);
    } else {
      Alert.alert('Error', 'No image was selected. Please try again.');
    }
  }

  /**
   * Validate selected image file
   * @param {Object} imageFile - Image file object from picker
   * @returns {Object} Validation result
   */
  static validateImage(imageFile) {
    if (!imageFile) {
      return { isValid: false, error: 'No image selected' };
    }

    // Check if image has required properties
    if (!imageFile.uri) {
      return { isValid: false, error: 'Invalid image file' };
    }

    // Check file size (max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (imageFile.fileSize && imageFile.fileSize > maxSize) {
      return { 
        isValid: false, 
        error: 'Image size must be less than 5MB. Please choose a smaller image.' 
      };
    }

    // Check image dimensions (optional, for performance)
    const maxDimension = 2048;
    if (imageFile.width > maxDimension || imageFile.height > maxDimension) {
      return { 
        isValid: false, 
        error: `Image dimensions must be less than ${maxDimension}x${maxDimension} pixels.` 
      };
    }

    // Check file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (imageFile.type && !allowedTypes.includes(imageFile.type.toLowerCase())) {
      return { 
        isValid: false, 
        error: 'Only JPEG and PNG images are supported.' 
      };
    }

    return { isValid: true };
  }

  /**
   * Get image file info for display
   * @param {Object} imageFile - Image file object
   * @returns {Object} Image info
   */
  static getImageInfo(imageFile) {
    if (!imageFile) return null;

    return {
      uri: imageFile.uri,
      fileName: imageFile.fileName || 'image.jpg',
      fileSize: imageFile.fileSize || 0,
      width: imageFile.width || 0,
      height: imageFile.height || 0,
      type: imageFile.type || 'image/jpeg',
      formattedSize: this.formatFileSize(imageFile.fileSize || 0)
    };
  }

  /**
   * Format file size for display
   * @param {number} bytes - File size in bytes
   * @returns {string} Formatted file size
   */
  static formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  /**
   * Show image preview with options
   * @param {Object} imageFile - Image file object
   * @param {Function} onConfirm - Callback when image is confirmed
   * @param {Function} onRetake - Callback when user wants to retake/reselect
   * @returns {void}
   */
  static showImagePreview(imageFile, onConfirm, onRetake) {
    if (!imageFile || !imageFile.uri) {
      Alert.alert('Error', 'No image to preview');
      return;
    }

    const imageInfo = this.getImageInfo(imageFile);
    const message = `File: ${imageInfo.fileName}\nSize: ${imageInfo.formattedSize}\nDimensions: ${imageInfo.width}x${imageInfo.height}`;

    Alert.alert(
      'Preview Image',
      message,
      [
        { text: 'Retake', onPress: onRetake },
        { text: 'Use This Image', onPress: () => onConfirm(imageFile) },
      ],
      { cancelable: false }
    );
  }

  /**
   * Compress image if needed (basic compression)
   * @param {Object} imageFile - Image file object
   * @returns {Object} Potentially compressed image file
   */
  static compressImageIfNeeded(imageFile) {
    // For now, return the original file
    // You can implement more sophisticated compression here if needed
    // using libraries like react-native-image-resizer
    return imageFile;
  }

  /**
   * Create image picker options based on use case
   * @param {string} useCase - Use case ('avatar', 'event', 'document')
   * @returns {Object} Optimized options for the use case
   */
  static getOptionsForUseCase(useCase) {
    const baseOptions = {
      mediaType: 'photo',
      includeBase64: false,
      saveToPhotos: false,
    };

    switch (useCase) {
      case 'avatar':
        return {
          ...baseOptions,
          quality: 0.7,
          maxWidth: 512,
          maxHeight: 512,
          allowsEditing: true,
        };
      
      case 'event':
        return {
          ...baseOptions,
          quality: 0.8,
          maxWidth: 1024,
          maxHeight: 1024,
          allowsEditing: false,
        };
      
      case 'document':
        return {
          ...baseOptions,
          quality: 0.9,
          maxWidth: 1920,
          maxHeight: 1920,
          allowsEditing: false,
        };
      
      default:
        return {
          ...baseOptions,
          quality: 0.8,
          maxWidth: 1024,
          maxHeight: 1024,
        };
    }
  }
}

export default ImageUploadService;
