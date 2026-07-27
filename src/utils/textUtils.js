/**
 * Text utility functions for handling HTML content and text formatting
 */

/**
 * Remove HTML tags and decode HTML entities from text
 * @param {string} html - The HTML string to clean
 * @returns {string} - Clean text without HTML tags
 */
export const stripHtml = (html) => {
  if (!html || typeof html !== 'string') return '';
  
  // Remove HTML tags
  let text = html.replace(/<[^>]*>/g, '');
  
  // Decode common HTML entities
  const htmlEntities = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&apos;': "'",
    '&nbsp;': ' ',
    '&copy;': '©',
    '&reg;': '®',
    '&trade;': '™',
    '&euro;': '€',
    '&pound;': '£',
    '&yen;': '¥',
    '&cent;': '¢',
    '&sect;': '§',
    '&para;': '¶',
    '&middot;': '·',
    '&laquo;': '«',
    '&raquo;': '»',
    '&iquest;': '¿',
    '&iexcl;': '¡',
    '&deg;': '°',
    '&plusmn;': '±',
    '&sup1;': '¹',
    '&sup2;': '²',
    '&sup3;': '³',
    '&frac14;': '¼',
    '&frac12;': '½',
    '&frac34;': '¾',
    '&times;': '×',
    '&divide;': '÷',
    '&alpha;': 'α',
    '&beta;': 'β',
    '&gamma;': 'γ',
    '&delta;': 'δ',
    '&epsilon;': 'ε',
    '&zeta;': 'ζ',
    '&eta;': 'η',
    '&theta;': 'θ',
    '&iota;': 'ι',
    '&kappa;': 'κ',
    '&lambda;': 'λ',
    '&mu;': 'μ',
    '&nu;': 'ν',
    '&xi;': 'ξ',
    '&omicron;': 'ο',
    '&pi;': 'π',
    '&rho;': 'ρ',
    '&sigma;': 'σ',
    '&tau;': 'τ',
    '&upsilon;': 'υ',
    '&phi;': 'φ',
    '&chi;': 'χ',
    '&psi;': 'ψ',
    '&omega;': 'ω'
  };
  
  // Replace HTML entities
  Object.keys(htmlEntities).forEach(entity => {
    const regex = new RegExp(entity, 'g');
    text = text.replace(regex, htmlEntities[entity]);
  });
  
  // Clean up extra whitespace and line breaks
  text = text
    .replace(/\s+/g, ' ') // Replace multiple spaces with single space
    .replace(/\n\s*\n/g, '\n\n') // Replace multiple line breaks with double line break
    .trim(); // Remove leading/trailing whitespace
  
  return text;
};

/**
 * Convert HTML content to formatted text with proper line breaks
 * @param {string} html - The HTML string to convert
 * @returns {string} - Formatted text with line breaks
 */
export const htmlToText = (html) => {
  if (!html || typeof html !== 'string') return '';
  
  let text = html;
  
  // Convert div and p tags to line breaks
  text = text.replace(/<\/?(div|p)[^>]*>/gi, '\n');
  
  // Convert br tags to line breaks
  text = text.replace(/<br\s*\/?>/gi, '\n');
  
  // Convert list items to bullet points
  text = text.replace(/<li[^>]*>/gi, '• ');
  text = text.replace(/<\/li>/gi, '\n');
  
  // Remove other HTML tags
  text = text.replace(/<[^>]*>/g, '');
  
  // Decode HTML entities
  text = stripHtml(`<span>${text}</span>`);
  
  // Clean up extra line breaks and spaces
  text = text
    .replace(/\n\s*\n\s*\n/g, '\n\n') // Replace 3+ line breaks with 2
    .replace(/^\n+/, '') // Remove leading line breaks
    .replace(/\n+$/, '') // Remove trailing line breaks
    .replace(/[ \t]+/g, ' ') // Replace multiple spaces/tabs with single space
    .trim();
  
  return text;
};

/**
 * Truncate text to a specified length with ellipsis
 * @param {string} text - The text to truncate
 * @param {number} maxLength - Maximum length of text
 * @returns {string} - Truncated text with ellipsis if needed
 */
export const truncateText = (text, maxLength = 100) => {
  if (!text || typeof text !== 'string') return '';
  
  if (text.length <= maxLength) return text;
  
  // Find the last space before the max length to avoid cutting words
  const truncated = text.substring(0, maxLength);
  const lastSpace = truncated.lastIndexOf(' ');
  
  if (lastSpace > 0) {
    return truncated.substring(0, lastSpace) + '...';
  }
  
  return truncated + '...';
};

/**
 * Format text for display with proper capitalization
 * @param {string} text - The text to format
 * @returns {string} - Formatted text
 */
export const formatDisplayText = (text) => {
  if (!text || typeof text !== 'string') return '';
  
  return text
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};
