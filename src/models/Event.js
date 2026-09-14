/**
 * Event model class for data management and validation
 * Matches the exact Firebase database structure from Android app
 */
import {parseCapacity} from '../utils/eventPlaces';

export class Event {
  constructor(data = {}) {
    // Core identification
    this.id = data.id || '';
    
    // Required fields (exact Firebase keys)
    this.name = data.name || '';
    this.address = data.address || '';
    
    // Event details (exact Firebase keys)
    this.date = data.date || ''; // DD/MM/YYYY format
    this.city = data.city || '';
    this.price = data.price || ''; // String format
    this.kidprice = data.kidprice || ''; // String format (exact key)
    this.number = data.number || ''; // Phone number
    this.type = data.type || 'Eventi';
    this.description = data.description || '';
    this.capacity = data.capacity ?? '';
    
    // Image fields (exact Firebase keys)
    this.image_link1 = data.image_link1 || '';
    this.image_link2 = data.image_link2 || '';
    this.image_link3 = data.image_link3 || '';
    
    // Age restrictions (exact Firebase keys)
    this.maxAge = data.maxAge || '';
    this.minAge = data.minAge || '';
    
    // Rating (exact Firebase key)
    this.rating = data.rating || 5;
    
    // Legacy/compatibility fields
    this.ageGroup = data.ageGroup || '';
    this.imageUrl = data.imageUrl || data.image_link1 || '';
    this.createdAt = data.createdAt || null;
    this.lastUpdated = data.lastUpdated || null;
    this.organizerId = data.organizerId || '';
    this.createdBy = data.createdBy || '';
  }

  /**
   * Validate required fields and data integrity
   * @returns {Object} - Validation result with isValid flag and errors
   */
  validate() {
    const errors = {};
    if (String(this.capacity).trim() !== '' && parseCapacity(this.capacity) === null) {
      errors.capacity = 'Capacity must be a non-negative whole number';
    }

    // Required fields validation
    if (!this.name?.trim()) {
      errors.name = 'Event name is required';
    } else if (this.name.length < 3) {
      errors.name = 'Event name must be at least 3 characters';
    } else if (this.name.length > 100) {
      errors.name = 'Event name must be less than 100 characters';
    }

    if (!this.description?.trim()) {
      errors.description = 'Event description is required';
    } else if (this.description.length < 10) {
      errors.description = 'Description must be at least 10 characters';
    }

    if (!this.address?.trim()) {
      errors.address = 'Event address is required';
    }

    // City is optional but validate if provided
    // if (!this.city?.trim()) {
    //   errors.city = 'City is required';
    // }

    if (!this.date?.trim()) {
      errors.date = 'Event date is required';
    } else {
      // Validate date format DD/MM/YYYY
      const dateRegex = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
      const match = this.date.match(dateRegex);
      
      if (!match) {
        errors.date = 'Invalid date format. Use DD/MM/YYYY';
      } else {
        const [, day, month, year] = match;
        const dayNum = parseInt(day, 10);
        const monthNum = parseInt(month, 10);
        const yearNum = parseInt(year, 10);
        
        // Validate ranges
        if (dayNum < 1 || dayNum > 31) {
          errors.date = 'Day must be between 1 and 31';
        } else if (monthNum < 1 || monthNum > 12) {
          errors.date = 'Month must be between 1 and 12';
        } else if (yearNum < new Date().getFullYear()) {
          errors.date = 'Event year cannot be in the past';
        } else {
          // Check if the date is actually valid
          const eventDate = new Date(yearNum, monthNum - 1, dayNum);
          if (eventDate.getDate() !== dayNum || 
              eventDate.getMonth() !== monthNum - 1 || 
              eventDate.getFullYear() !== yearNum) {
            errors.date = 'Invalid date';
          } else {
            // Check if date is not in the past
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            
            if (eventDate < today) {
              errors.date = 'Event date cannot be in the past';
            }
          }
        }
      }
    }

    // Price validation (optional but if provided must be valid)
    if (this.price && this.price !== '') {
      const price = parseFloat(this.price);
      if (isNaN(price)) {
        errors.price = 'Price must be a valid number';
      } else if (price < 0) {
        errors.price = 'Price cannot be negative';
      } else if (price > 10000) {
        errors.price = 'Price seems unreasonably high';
      }
    }

    // Kid price validation (optional but if provided must be valid)
    if (this.kidprice && this.kidprice !== '') {
      const kidPrice = parseFloat(this.kidprice);
      if (isNaN(kidPrice)) {
        errors.kidprice = 'Kid price must be a valid number';
      } else if (kidPrice < 0) {
        errors.kidprice = 'Kid price cannot be negative';
      } else if (kidPrice > 10000) {
        errors.kidprice = 'Kid price seems unreasonably high';
      }
    }

    // Age validation (optional but if provided must be valid)
    if (this.minAge && this.minAge !== '') {
      const minAge = parseInt(this.minAge);
      if (isNaN(minAge) || minAge < 0 || minAge > 100) {
        errors.minAge = 'Minimum age must be a valid number between 0 and 100';
      }
    }

    if (this.maxAge && this.maxAge !== '') {
      const maxAge = parseInt(this.maxAge);
      if (isNaN(maxAge) || maxAge < 0 || maxAge > 100) {
        errors.maxAge = 'Maximum age must be a valid number between 0 and 100';
      }
    }

    // Age range validation
    if (this.minAge && this.maxAge && this.minAge !== '' && this.maxAge !== '') {
      const minAge = parseInt(this.minAge);
      const maxAge = parseInt(this.maxAge);
      if (!isNaN(minAge) && !isNaN(maxAge) && minAge > maxAge) {
        errors.ageRange = 'Minimum age cannot be greater than maximum age';
      }
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  }

  /**
   * Convert to Firebase-ready object with EXACT field mapping
   * @returns {Object} - Clean object for Firebase storage with exact keys
   */
  toFirebaseObject() {
    return {
      // Required fields
      name: this.name.trim(),
      address: this.address.trim(),
      
      // Event details (exact Firebase keys)
      date: this.date.trim(),
      city: this.city.trim(),
      price: this.price || '',
      kidprice: this.kidprice || '',
      number: this.number || '',
      type: this.type || 'Eventi',
      description: this.description.trim(),
      // Empty capacity removes an existing limit when an organizer clears it.
      capacity: parseCapacity(this.capacity),
      
      // Image fields (exact Firebase keys)
      image_link1: this.image_link1 || '',
      image_link2: this.image_link2 || '',
      image_link3: this.image_link3 || '',
      
      // Age restrictions (exact Firebase keys)
      maxAge: this.maxAge || '',
      minAge: this.minAge || '',
      
      // Rating (exact Firebase key)
      rating: this.rating || 5
    };
  }

  /**
   * Get formatted price display
   * @returns {string} - Formatted price string
   */
  getFormattedPrice() {
    if (!this.price || this.price === '0' || this.price === '') {
      return 'Free';
    }
    return `€${this.price}`;
  }

  /**
   * Get formatted kid price display
   * @returns {string} - Formatted kid price string
   */
  getFormattedKidPrice() {
    if (!this.kidprice || this.kidprice === '0' || this.kidprice === '') {
      return 'Free';
    }
    return `€${this.kidprice}`;
  }

  /**
   * Get age range display
   * @returns {string} - Age range text
   */
  getAgeRange() {
    if (this.minAge && this.maxAge) {
      return `${this.minAge}-${this.maxAge} years`;
    } else if (this.minAge) {
      return `${this.minAge}+ years`;
    } else if (this.maxAge) {
      return `Up to ${this.maxAge} years`;
    }
    return this.ageGroup || 'All ages';
  }

  /**
   * Get all image URLs
   * @returns {Array} - Array of valid image URLs
   */
  getImageUrls() {
    return [this.image_link1, this.image_link2, this.image_link3]
      .filter(url => url && url.trim() !== '');
  }

  /**
   * Get primary image URL (first available image)
   * @returns {string} - Primary image URL or empty string
   */
  getPrimaryImageUrl() {
    return this.image_link1 || this.imageUrl || '';
  }

  /**
   * Check if event is free
   * @returns {boolean} - True if event is free
   */
  isFree() {
    return !this.price || this.price === '0' || this.price === '';
  }

  /**
   * Get short description for display
   * @param {number} maxLength - Maximum length for description
   * @returns {string} - Truncated description
   */
  getShortDescription(maxLength = 100) {
    if (!this.description) return '';
    
    // Remove HTML tags if present
    const plainText = this.description.replace(/<[^>]*>/g, '');
    
    if (plainText.length <= maxLength) {
      return plainText;
    }
    
    return plainText.substring(0, maxLength).trim() + '...';
  }

  /**
   * Check if event has a valid image
   * @returns {boolean} - True if has valid image URL
   */
  hasImage() {
    return !!(this.imageUrl && this.imageUrl.trim());
  }

  /**
   * Get event category color based on type
   * @returns {string} - Hex color code
   */
  getCategoryColor() {
    const colors = {
      'Eventi': '#FF5722',
      'Laboratori creativi': '#9C27B0',
      'Corsi': '#2196F3',
      'Attività all\'aperto': '#4CAF50',
      'Libri': '#795548',
      'Homemade': '#FF9800',
      'Attività sportiva': '#F44336',
      'Lezioni Private': '#607D8B',
      'Kit per feste ed eventi': '#E91E63'
    };
    
    return colors[this.type] || '#4A9B8E';
  }

  /**
   * Create Event instance from Firebase data with proper field mapping
   * @param {string} id - Firebase event ID
   * @param {Object} firebaseData - Data from Firebase
   * @returns {Event} - Event instance
   */
  static fromFirebase(id, firebaseData) {
    return new Event({
      id,
      ...firebaseData,
      // Ensure compatibility with legacy fields
      imageUrl: firebaseData.image_link1 || firebaseData.imageUrl || '',
    });
  }

  /**
   * Create empty Event for forms with proper defaults
   * @returns {Event} - Empty Event instance
   */
  static createEmpty() {
    return new Event({
      type: 'Eventi',
      rating: 5,
      ageGroup: 'All Ages'
    });
  }

  /**
   * Get event categories (exact match with Android app)
   * @returns {Array} - Array of event categories
   */
  static getEventCategories() {
    return [
      'Eventi',
      'Laboratori creativi',
      'Corsi',
      'Attività all\'aperto',
      'Libri',
      'Homemade',
      'Attività sportiva',
      'Lezioni Private',
      'Kit per feste ed eventi'
    ];
  }
}

export default Event;
