/**
 * Image utility functions for handling Firebase images and real-time updates
 */

/**
 * Validate if a URL is a valid image URL
 * @param {string} url - The URL to validate
 * @returns {boolean} - Whether the URL is valid
 */
export const isValidImageUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  
  try {
    new URL(url);
    
    // Check for common image extensions or Firebase/Google URLs
    return (
      url.match(/\.(jpeg|jpg|gif|png|webp|bmp|svg)(\?.*)?$/i) || 
      url.includes('firebase') || 
      url.includes('googleapis') ||
      url.includes('firebasestorage') ||
      url.startsWith('data:image') ||
      url.includes('imgbb') ||
      url.includes('cloudinary')
    );
  } catch {
    return false;
  }
};

/**
 * Get image source object with cache busting for real-time updates
 * @param {string} imageUrl - The image URL
 * @param {boolean} forceReload - Whether to force reload the image
 * @returns {object} - Image source object for React Native Image component
 */
export const getImageSource = (imageUrl, forceReload = true) => {
  if (!isValidImageUrl(imageUrl)) {
    return null;
  }
  
  const source = {
    uri: imageUrl,
  };
  
  if (forceReload) {
    // Add cache busting for real-time updates
    source.cache = 'reload';
    
    // Add timestamp to URL if it doesn't have query parameters
    if (!imageUrl.includes('?')) {
      source.uri = `${imageUrl}?t=${Date.now()}`;
    }
  }
  
  return source;
};

/**
 * Test if an image URL is accessible
 * @param {string} imageUrl - The image URL to test
 * @returns {Promise<boolean>} - Whether the image is accessible
 */
export const testImageUrl = async (imageUrl) => {
  if (!isValidImageUrl(imageUrl)) {
    return false;
  }
  
  try {
    const response = await fetch(imageUrl, { method: 'HEAD' });
    return response.ok && response.headers.get('content-type')?.startsWith('image/');
  } catch (error) {
    console.warn('Image URL test failed:', imageUrl, error.message);
    return false;
  }
};

/**
 * Log image debugging information
 * @param {string} eventId - The event ID
 * @param {string} imageUrl - The image URL
 * @param {string} status - The status (loading, success, error)
 */
export const logImageDebug = (eventId, imageUrl, status) => {
  console.log(`[Image Debug] Event ${eventId}: ${status}`, {
    url: imageUrl,
    isValid: isValidImageUrl(imageUrl),
    timestamp: new Date().toISOString()
  });
};

