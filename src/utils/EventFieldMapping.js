/**
 * Event Field Mapping Utilities
 * Handles conversion between form data and Firebase Event model
 */

import { Event } from '../models/Event';

export class EventFieldMapping {
  /**
   * Convert form data to Event model with exact Firebase field mapping
   * @param {Object} formData - Form data from AddEventScreen
   * @returns {Event} - Event model instance
   */
  static formToEvent(formData) {
    return new Event({
      // Core identification
      id: formData.id || '',
      
      // Required fields (exact Firebase keys)
      name: formData.name || formData.eventName || '',
      address: formData.address || formData.eventAddress || '',
      
      // Event details (exact Firebase keys)
      date: formData.date || formData.eventDate || '',
      city: formData.city || formData.eventCity || '',
      price: formData.price?.toString() || formData.adultPrice?.toString() || '',
      kidprice: formData.kidprice?.toString() || formData.childPrice?.toString() || formData.kidPrice?.toString() || '',
      number: formData.number || formData.phoneNumber || formData.contactNumber || '',
      type: formData.type || formData.category || formData.eventType || 'Eventi',
      description: formData.description || formData.eventDescription || '',
      
      // Image fields (exact Firebase keys) - will be set by EventService
      image_link1: formData.image_link1 || '',
      image_link2: formData.image_link2 || '',
      image_link3: formData.image_link3 || '',
      
      // Age restrictions (exact Firebase keys)
      maxAge: formData.maxAge?.toString() || '',
      minAge: formData.minAge?.toString() || '',
      
      // Rating (exact Firebase key)
      rating: formData.rating || 5,
      
      // Legacy/compatibility fields
      ageGroup: formData.ageGroup || '',
      imageUrl: formData.imageUrl || '',
    });
  }

  /**
   * Convert Event model to form data for editing
   * @param {Event} event - Event model instance
   * @returns {Object} - Form data object
   */
  static eventToForm(event) {
    return {
      // Core identification
      id: event.id,
      
      // Required fields
      name: event.name,
      eventName: event.name, // Legacy compatibility
      address: event.address,
      eventAddress: event.address, // Legacy compatibility
      
      // Event details
      date: event.date,
      eventDate: event.date, // Legacy compatibility
      city: event.city,
      eventCity: event.city, // Legacy compatibility
      price: event.price,
      adultPrice: event.price, // Legacy compatibility
      kidprice: event.kidprice,
      childPrice: event.kidprice, // Legacy compatibility
      kidPrice: event.kidprice, // Alternative legacy compatibility
      number: event.number,
      phoneNumber: event.number, // Legacy compatibility
      type: event.type,
      category: event.type, // Legacy compatibility
      eventType: event.type, // Alternative legacy compatibility
      description: event.description,
      eventDescription: event.description, // Legacy compatibility
      
      // Age restrictions
      maxAge: event.maxAge,
      minAge: event.minAge,
      
      // Rating
      rating: event.rating,
      
      // Legacy fields
      ageGroup: event.ageGroup,
      imageUrl: event.getPrimaryImageUrl(),
      
      // Image URLs for display
      images: event.getImageUrls(),
      image_link1: event.image_link1,
      image_link2: event.image_link2,
      image_link3: event.image_link3,
    };
  }

  /**
   * Validate form data before conversion
   * @param {Object} formData - Form data to validate
   * @returns {Object} - Validation result
   */
  static validateFormData(formData) {
    const errors = {};

    // Required fields validation
    if (!formData.name && !formData.eventName) {
      errors.name = 'Event name is required';
    }

    if (!formData.address && !formData.eventAddress) {
      errors.address = 'Event address is required';
    }

    // Optional field validation
    if (formData.price || formData.adultPrice) {
      const price = parseFloat(formData.price || formData.adultPrice);
      if (isNaN(price) || price < 0) {
        errors.price = 'Price must be a valid positive number';
      }
    }

    if (formData.kidprice || formData.childPrice || formData.kidPrice) {
      const kidPrice = parseFloat(formData.kidprice || formData.childPrice || formData.kidPrice);
      if (isNaN(kidPrice) || kidPrice < 0) {
        errors.kidprice = 'Kid price must be a valid positive number';
      }
    }

    if (formData.minAge) {
      const minAge = parseInt(formData.minAge);
      if (isNaN(minAge) || minAge < 0 || minAge > 100) {
        errors.minAge = 'Minimum age must be between 0 and 100';
      }
    }

    if (formData.maxAge) {
      const maxAge = parseInt(formData.maxAge);
      if (isNaN(maxAge) || maxAge < 0 || maxAge > 100) {
        errors.maxAge = 'Maximum age must be between 0 and 100';
      }
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  }

  /**
   * Get field mapping documentation for debugging
   * @returns {Object} - Field mapping documentation
   */
  static getFieldMappingDoc() {
    return {
      firebase_to_form: {
        'name': ['name', 'eventName'],
        'address': ['address', 'eventAddress'],
        'date': ['date', 'eventDate'],
        'city': ['city', 'eventCity'],
        'price': ['price', 'adultPrice'],
        'kidprice': ['kidprice', 'childPrice', 'kidPrice'],
        'number': ['number', 'phoneNumber', 'contactNumber'],
        'type': ['type', 'category', 'eventType'],
        'description': ['description', 'eventDescription'],
        'image_link1': ['image_link1', 'imageUrl'],
        'image_link2': ['image_link2'],
        'image_link3': ['image_link3'],
        'maxAge': ['maxAge'],
        'minAge': ['minAge'],
        'rating': ['rating']
      },
      required_firebase_fields: [
        'name',
        'address'
      ],
      optional_firebase_fields: [
        'date',
        'city', 
        'price',
        'kidprice',
        'number',
        'type',
        'description',
        'image_link1',
        'image_link2', 
        'image_link3',
        'maxAge',
        'minAge',
        'rating'
      ]
    };
  }
}

export default EventFieldMapping;
