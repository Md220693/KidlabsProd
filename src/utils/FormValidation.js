/**
 * Form validation utilities for event management
 */

class FormValidation {
  /**
   * Validate event form data
   * @param {Object} eventData - Event data object
   * @returns {Object} - Validation result with isValid flag and errors
   */
  static validateEvent(eventData) {
    const errors = {};

    // Required fields validation
    if (!eventData.name?.trim()) {
      errors.name = 'Event name is required';
    } else if (eventData.name.length < 3) {
      errors.name = 'Event name must be at least 3 characters';
    } else if (eventData.name.length > 100) {
      errors.name = 'Event name must be less than 100 characters';
    }

    if (!eventData.description?.trim()) {
      errors.description = 'Event description is required';
    } else if (eventData.description.length < 10) {
      errors.description = 'Description must be at least 10 characters';
    } else if (eventData.description.length > 500) {
      errors.description = 'Description must be less than 500 characters';
    }

    if (!eventData.city?.trim()) {
      errors.city = 'City is required';
    } else if (eventData.city.length > 50) {
      errors.city = 'City name is too long';
    }

    if (!eventData.date?.trim()) {
      errors.date = 'Event date is required';
    } else {
      // Validate date format and ensure it's not in the past
      const dateRegex = /^\d{1,2}\/\d{1,2}\/\d{4}$/;
      if (!dateRegex.test(eventData.date)) {
        errors.date = 'Please enter date in DD/MM/YYYY format';
      } else {
        const [day, month, year] = eventData.date.split('/');
        const eventDate = new Date(year, month - 1, day);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        if (eventDate < today) {
          errors.date = 'Event date cannot be in the past';
        }
      }
    }

    // Optional price validation
    if (eventData.price && eventData.price !== '') {
      const price = parseFloat(eventData.price);
      if (isNaN(price)) {
        errors.price = 'Price must be a valid number';
      } else if (price < 0) {
        errors.price = 'Price cannot be negative';
      } else if (price > 10000) {
        errors.price = 'Price seems unreasonably high';
      }
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  }

  /**
   * Validate image file
   * @param {Object} imageFile - Image file object
   * @returns {Object} - Validation result
   */
  static validateImage(imageFile) {
    if (!imageFile) {
      return { isValid: false, error: 'No image selected' };
    }

    const maxSize = 5 * 1024 * 1024; // 5MB
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];

    if (imageFile.fileSize > maxSize) {
      return { 
        isValid: false, 
        error: 'Image size must be less than 5MB' 
      };
    }

    if (imageFile.type && !allowedTypes.includes(imageFile.type.toLowerCase())) {
      return { 
        isValid: false, 
        error: 'Only JPEG and PNG images are allowed' 
      };
    }

    return { isValid: true };
  }

  /**
   * Sanitize text input by removing dangerous characters
   * @param {string} text - Input text
   * @returns {string} - Sanitized text
   */
  static sanitizeText(text) {
    if (!text) return '';
    
    // Remove any potentially dangerous characters
    return text
      .replace(/[<>]/g, '') // Remove HTML brackets
      .replace(/javascript:/gi, '') // Remove javascript: protocol
      .trim();
  }

  /**
   * Validate and format date input
   * @param {string} dateString - Date string in DD/MM/YYYY format
   * @returns {Object} - Validation result with formatted date
   */
  static validateAndFormatDate(dateString) {
    if (!dateString) {
      return { isValid: false, error: 'Date is required' };
    }

    const dateRegex = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
    const match = dateString.match(dateRegex);

    if (!match) {
      return { isValid: false, error: 'Please use DD/MM/YYYY format' };
    }

    const [, day, month, year] = match;
    const dayNum = parseInt(day, 10);
    const monthNum = parseInt(month, 10);
    const yearNum = parseInt(year, 10);

    // Validate ranges
    if (dayNum < 1 || dayNum > 31) {
      return { isValid: false, error: 'Day must be between 1 and 31' };
    }

    if (monthNum < 1 || monthNum > 12) {
      return { isValid: false, error: 'Month must be between 1 and 12' };
    }

    if (yearNum < new Date().getFullYear()) {
      return { isValid: false, error: 'Year cannot be in the past' };
    }

    // Check if date is valid
    const date = new Date(yearNum, monthNum - 1, dayNum);
    if (date.getDate() !== dayNum || date.getMonth() !== monthNum - 1 || date.getFullYear() !== yearNum) {
      return { isValid: false, error: 'Invalid date' };
    }

    // Format consistently
    const formattedDate = `${dayNum.toString().padStart(2, '0')}/${monthNum.toString().padStart(2, '0')}/${yearNum}`;

    return {
      isValid: true,
      formattedDate,
      dateObject: date
    };
  }

  /**
   * Validate price input
   * @param {string} priceString - Price as string
   * @returns {Object} - Validation result
   */
  static validatePrice(priceString) {
    if (!priceString || priceString.trim() === '') {
      return { isValid: true, price: 0 }; // Free event
    }

    const price = parseFloat(priceString);

    if (isNaN(price)) {
      return { isValid: false, error: 'Price must be a valid number' };
    }

    if (price < 0) {
      return { isValid: false, error: 'Price cannot be negative' };
    }

    if (price > 10000) {
      return { isValid: false, error: 'Price seems too high' };
    }

    // Round to 2 decimal places
    const roundedPrice = Math.round(price * 100) / 100;

    return {
      isValid: true,
      price: roundedPrice
    };
  }
}

export default FormValidation;
