/**
 * Date utility functions for consistent date handling across the app
 */

/**
 * Parse date string in DD/MM/YYYY format to Date object
 * @param {string} dateString - Date in DD/MM/YYYY format
 * @returns {Date|null} - Date object or null if invalid
 */
export const parseDateString = (dateString) => {
  if (!dateString) return null;
  
  const parts = dateString.split('/');
  if (parts.length !== 3) return null;
  
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1; // Month is 0-indexed in Date
  const year = parseInt(parts[2], 10);
  
  if (isNaN(day) || isNaN(month) || isNaN(year)) return null;
  
  const date = new Date(year, month, day);
  
  // Validate that the date components match (handles invalid dates like 31/02/2024)
  if (date.getDate() === day && 
      date.getMonth() === month && 
      date.getFullYear() === year) {
    return date;
  }
  
  return null;
};

/**
 * Format Date object to DD/MM/YYYY string for API
 * @param {Date} date - Date object
 * @returns {string} - Formatted date string in DD/MM/YYYY format
 */
export const formatDateForAPI = (date) => {
  if (!date || !(date instanceof Date)) return '';
  
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  
  return `${day}/${month}/${year}`;
};

/**
 * Format Date object for display (more readable)
 * @param {Date} date - Date object
 * @param {string} locale - Locale for formatting (default: 'en-GB')
 * @returns {string} - Formatted date string for display
 */
export const formatDateForDisplay = (date, locale = 'en-GB') => {
  if (!date || !(date instanceof Date)) return '';
  
  return date.toLocaleDateString(locale, {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

/**
 * Format Date object for display in compact format
 * @param {Date} date - Date object
 * @returns {string} - Formatted date string in compact format
 */
export const formatDateCompact = (date) => {
  if (!date || !(date instanceof Date)) return '';
  
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

/**
 * Get relative date string (e.g., "Today", "Tomorrow", "Next Week")
 * @param {Date} date - Date object
 * @returns {string} - Relative date string
 */
export const getRelativeDateString = (date) => {
  if (!date || !(date instanceof Date)) return '';
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const targetDate = new Date(date);
  targetDate.setHours(0, 0, 0, 0);
  
  const diffTime = targetDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays === -1) return 'Yesterday';
  if (diffDays > 1 && diffDays <= 7) return `In ${diffDays} days`;
  if (diffDays < -1 && diffDays >= -7) return `${Math.abs(diffDays)} days ago`;
  
  return formatDateCompact(date);
};

/**
 * Check if a date is in the past
 * @param {Date} date - Date object
 * @returns {boolean} - True if date is in the past
 */
export const isDateInPast = (date) => {
  if (!date || !(date instanceof Date)) return false;
  
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const checkDate = new Date(date);
  checkDate.setHours(0, 0, 0, 0);
  
  return checkDate < today;
};

/**
 * Check if a date is today
 * @param {Date} date - Date object
 * @returns {boolean} - True if date is today
 */
export const isToday = (date) => {
  if (!date || !(date instanceof Date)) return false;
  
  const today = new Date();
  const checkDate = new Date(date);
  
  return (
    today.getDate() === checkDate.getDate() &&
    today.getMonth() === checkDate.getMonth() &&
    today.getFullYear() === checkDate.getFullYear()
  );
};

/**
 * Get the next valid date (tomorrow or later)
 * @returns {Date} - Next valid date for event scheduling
 */
export const getNextValidDate = () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 0, 0, 0);
  return tomorrow;
};

/**
 * Validate date string format DD/MM/YYYY
 * @param {string} dateString - Date string to validate
 * @returns {Object} - Validation result with isValid flag and date object
 */
export const validateDateString = (dateString) => {
  if (!dateString) {
    return { 
      isValid: false, 
      error: 'Date is required' 
    };
  }
  
  const dateRegex = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
  const match = dateString.match(dateRegex);
  
  if (!match) {
    return { 
      isValid: false, 
      error: 'Invalid date format. Use DD/MM/YYYY' 
    };
  }
  
  const [, day, month, year] = match;
  const dayNum = parseInt(day, 10);
  const monthNum = parseInt(month, 10);
  const yearNum = parseInt(year, 10);
  
  // Validate ranges
  if (dayNum < 1 || dayNum > 31) {
    return { 
      isValid: false, 
      error: 'Day must be between 1 and 31' 
    };
  }
  
  if (monthNum < 1 || monthNum > 12) {
    return { 
      isValid: false, 
      error: 'Month must be between 1 and 12' 
    };
  }
  
  if (yearNum < new Date().getFullYear()) {
    return { 
      isValid: false, 
      error: 'Event year cannot be in the past' 
    };
  }
  
  // Create and validate the date
  const date = new Date(yearNum, monthNum - 1, dayNum);
  
  if (date.getDate() !== dayNum || 
      date.getMonth() !== monthNum - 1 || 
      date.getFullYear() !== yearNum) {
    return { 
      isValid: false, 
      error: 'Invalid date' 
    };
  }
  
  // Check if date is in the past
  if (isDateInPast(date)) {
    return { 
      isValid: false, 
      error: 'Event date cannot be in the past' 
    };
  }
  
  return { 
    isValid: true, 
    date,
    formattedDate: formatDateForAPI(date)
  };
};

export default {
  parseDateString,
  formatDateForAPI,
  formatDateForDisplay,
  formatDateCompact,
  getRelativeDateString,
  isDateInPast,
  isToday,
  getNextValidDate,
  validateDateString
};
