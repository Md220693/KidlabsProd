import { ref, get, set, push, update, remove } from '@react-native-firebase/database';
import { database, getServerTimestamp, createRealTimeListener, getDBRef, storage, query, orderByChild, equalTo } from './firebase';
import { Event } from '../models/Event';
import OrganizationService from './OrganizationService';
import {
  canCreateEvent,
  canDeleteEvent,
  canEditEvent,
  canCancelEvent,
  canAccessOrganizerData,
  getRole,
  ROLES,
} from '../constants/accessControl';

const getEventsReference = actor => {
  const eventsRef = getDBRef('Events');
  if (!actor || getRole(actor) === ROLES.SUPER_ADMIN) return eventsRef;
  return query(eventsRef, orderByChild('organizerId'), equalTo(actor.organizerId || ''));
};

class EventService {
  /**
   * Create a new event with multiple image upload and validation
   * @param {Event} eventData - Event model instance
   * @param {Array|Object} imageFiles - Image file(s) from image picker (single or array)
   * @returns {Promise<Object>} Creation result with success flag and event ID
   */
  static async createEvent(eventData, imageFiles = null, actor = null) {
    try {
      if (!canCreateEvent(actor)) {
        return { success: false, message: 'You do not have permission to create events.' };
      }
      const access = await OrganizationService.assertEventCreationAllowed(actor);
      if (!access.allowed) {
        return { success: false, message: access.message };
      }

      const targetOrganizerId = actor?.organizerId || eventData.organizerId || '';
      if (actor && getRole(actor) !== ROLES.SUPER_ADMIN && !targetOrganizerId) {
        return {
          success: false,
          message: 'Organizer account not found for the current user.',
        };
      }

      // Validate event data
      const validation = eventData.validate();
      if (!validation.isValid) {
        return {
          success: false,
          message: 'Validation failed',
          errors: validation.errors
        };
      }

      // Handle image uploads (support both single image and multiple images)
      const imageUrls = await this.uploadEventImages(imageFiles);
      
      // Set image URLs to event (exact Firebase field mapping)
      if (imageUrls.length > 0) eventData.image_link1 = imageUrls[0];
      if (imageUrls.length > 1) eventData.image_link2 = imageUrls[1];
      if (imageUrls.length > 2) eventData.image_link3 = imageUrls[2];
      
      // Set legacy imageUrl for compatibility
      eventData.imageUrl = eventData.image_link1;

      // Create event in Firebase with exact field mapping
      const eventsRef = ref(database, 'Events');
      const newEventRef = push(eventsRef);
      
      const eventFirebaseData = {
        ...eventData.toFirebaseObject(),
        organizerId: targetOrganizerId,
        createdBy: actor?.id || '',
        createdAt: getServerTimestamp(),
        lastUpdated: getServerTimestamp(),
        status: eventData.status || 'published',
      };
      await set(newEventRef, eventFirebaseData);

      if (targetOrganizerId) {
        await set(ref(database, `Organizers/${targetOrganizerId}/events/${newEventRef.key}`), {
          eventId: newEventRef.key,
          createdAt: getServerTimestamp(),
        }).catch(() => {});
      }
      
      console.log('Event created successfully with ID:', newEventRef.key);
      console.log('Firebase data:', eventFirebaseData);
      
      return {
        success: true,
        message: 'Event created successfully',
        eventId: newEventRef.key,
        event: eventData
      };
    } catch (error) {
      console.error('Error creating event:', error);
      return {
        success: false,
        message: 'Failed to create event. Please try again.',
        error: error.message
      };
    }
  }

  /**
   * Update an existing event with multiple image handling and validation
   * @param {string} eventId - Event ID to update
   * @param {Event} eventData - Updated event model instance
   * @param {Array|Object} newImageFiles - New image file(s) (optional)
   * @param {Array} existingImages - Array of existing image URLs to keep
   * @returns {Promise<Object>} Update result with success flag
   */
  static async updateEvent(eventId, eventData, newImageFiles = null, existingImages = [], actor = null) {
    try {
      if (!canEditEvent(actor)) {
        return { success: false, message: 'You do not have permission to edit events.' };
      }
      if (!eventId) {
        return {
          success: false,
          message: 'Event ID is required'
        };
      }

      // Validate event data
      const validation = eventData.validate();
      if (!validation.isValid) {
        return {
          success: false,
          message: 'Validation failed',
          errors: validation.errors
        };
      }

      // Get existing event to handle image updates
      const existingEvent = await this.getEvent(eventId);
      if (!existingEvent) {
        return {
          success: false,
          message: 'Event not found'
        };
      }
      if (!canAccessOrganizerData(actor, existingEvent.organizerId)) {
        return { success: false, message: "You cannot edit another organizer's event." };
      }

      // Handle multiple image updates
      const finalImageUrls = await this.updateEventImages(
        eventId,
        newImageFiles,
        existingImages,
        existingEvent
      );
      
      // Set image URLs to event (exact Firebase field mapping)
      eventData.image_link1 = finalImageUrls[0] || '';
      eventData.image_link2 = finalImageUrls[1] || '';
      eventData.image_link3 = finalImageUrls[2] || '';
      
      // Set legacy imageUrl for compatibility
      eventData.imageUrl = eventData.image_link1;

      // Update event in Firebase
      const eventRef = ref(database, `Events/${eventId}`);
      const eventFirebaseData = {
        ...eventData.toFirebaseObject(),
        organizerId: existingEvent.organizerId || actor?.organizerId || '',
        lastUpdated: getServerTimestamp(),
      };
      
      await update(eventRef, eventFirebaseData);
      
      console.log('Event updated successfully:', eventId);
      return {
        success: true,
        message: 'Event updated successfully',
        eventId,
        event: eventData
      };
    } catch (error) {
      console.error('Error updating event:', error);
      return {
        success: false,
        message: 'Failed to update event. Please try again.',
        error: error.message
      };
    }
  }

  /**
   * Delete an event and all associated bookings
   * @param {string} eventId - Event ID to delete
   * @returns {Promise<boolean>} Success status
   */
  static async deleteEvent(eventId, actor = null, knownEvent = null) {
    try {
      if (!canDeleteEvent(actor)) {
        return { success: false, message: 'You do not have permission to delete events.' };
      }
      // The caller already loaded this event. Avoid a second protected read
      // before the delete; Firebase rules still enforce the final write.
      const existingEvent = knownEvent || await this.getEvent(eventId);
      if (!canAccessOrganizerData(actor, existingEvent?.organizerId)) {
        return { success: false, message: "You cannot delete another organizer's event." };
      }
      // Delete event and all its bookings in a batch operation
      const updates = {};
      updates[`Events/${eventId}`] = null;
      updates[`BookedEvents/${eventId}`] = null;
      if (existingEvent?.organizerId) {
        updates[`Organizers/${existingEvent.organizerId}/events/${eventId}`] = null;
      }
      
      await update(getDBRef(), updates);
      console.log('Event deleted:', eventId);
      return { success: true, message: 'Event deleted successfully' };
    } catch (error) {
      console.error('Error deleting event:', error);
      return { success: false, message: 'Failed to delete event' };
    }
  }

  /**
   * Cancel an event according to permission rules
   * @param {string} eventId - Event ID
   * @param {Object} actor - Current user
   * @returns {Promise<Object>} Cancellation result
   */
  static async cancelEvent(eventId, actor = null) {
    try {
      const event = await this.getEvent(eventId);
      if (!event) {
        return { success: false, message: 'Event not found' };
      }

      if (!canCancelEvent(actor)) {
        return { success: false, message: 'You do not have permission to cancel events.' };
      }

      if (getRole(actor) === ROLES.TEAM_MEMBER && event.status === 'published') {
        return { success: false, message: 'Team members cannot cancel published events.' };
      }

      if (!canAccessOrganizerData(actor, event.organizerId)) {
        return { success: false, message: "You cannot cancel another organizer's event." };
      }

      await update(ref(database, `Events/${eventId}`), {
        status: 'cancelled',
        cancelledAt: getServerTimestamp(),
        lastUpdated: getServerTimestamp(),
      });

      return { success: true, message: 'Event cancelled successfully' };
    } catch (error) {
      console.error('Error cancelling event:', error);
      return { success: false, message: 'Failed to cancel event' };
    }
  }

  /**
   * Get a single event by ID with proper field mapping
   * @param {string} eventId - Event ID
   * @returns {Promise<Event|null>} Event instance or null
   */
  static async getEvent(eventId) {
    try {
      const eventRef = ref(database, `Events/${eventId}`);
      const snapshot = await get(eventRef);
      
      if (snapshot.exists()) {
        return Event.fromFirebase(eventId, snapshot.val());
      }
      return null;
    } catch (error) {
      console.error('Error getting event:', error);
      throw new Error('Failed to get event');
    }
  }

  /**
   * Get event by ID (alias for compatibility)
   * @param {string} eventId - Event ID
   * @returns {Promise<Object>} Event result object
   */
  static async getEventById(eventId) {
    try {
      const event = await this.getEvent(eventId);
      if (event) {
        return {
          success: true,
          event: event
        };
      } else {
        return {
          success: false,
          message: 'Event not found'
        };
      }
    } catch (error) {
      console.error('Error getting event by ID:', error);
      return {
        success: false,
        message: 'Failed to get event',
        error: error.message
      };
    }
  }

  /**
   * Get all events (one-time fetch) with proper field mapping
   * @returns {Promise<Array>} Array of Event instances
   */
  static async getAllEvents(actor = null) {
    try {
      const eventsRef = getEventsReference(actor);
      const snapshot = await get(eventsRef);
      
      if (snapshot.exists()) {
        const events = [];
        snapshot.forEach((childSnapshot) => {
          const eventData = childSnapshot.val();
          const event = Event.fromFirebase(childSnapshot.key, eventData);
          events.push(event);
        });
        
        // Sort by lastUpdated timestamp, then by creation order
        const scopedEvents = !actor || getRole(actor) === ROLES.SUPER_ADMIN
          ? events
          : events.filter(event => canAccessOrganizerData(actor, event.organizerId));
        return scopedEvents.sort((a, b) => {
          if (a.lastUpdated && b.lastUpdated) {
            return b.lastUpdated - a.lastUpdated;
          }
          if (a.createdAt && b.createdAt) {
            return b.createdAt - a.createdAt;
          }
          return 0;
        });
      }
      return [];
    } catch (error) {
      console.error('Error getting all events:', error);
      throw new Error('Failed to get events');
    }
  }

  /**
   * Listen to events changes with enhanced real-time updates
   * @param {Function} callback - Callback function to handle events data
   * @param {Function} errorCallback - Error callback function
   * @returns {Function} Unsubscribe function
   */
  static listenToEvents(callback, errorCallback = null, actor = null) {
    console.log('Setting up real-time events listener...');
    
    return createRealTimeListener(
      getEventsReference(actor),
      (snapshot) => {
        if (snapshot.exists()) {
          const events = [];
          snapshot.forEach((childSnapshot) => {
            const event = {
              id: childSnapshot.key,
              ...childSnapshot.val(),
              lastUpdated: childSnapshot.val().lastUpdated || null,
              createdAt: childSnapshot.val().createdAt || null,
            };
            events.push(event);
          });
          
          // Sort by lastUpdated timestamp, then by creation order
          const sortedEvents = events.sort((a, b) => {
            if (a.lastUpdated && b.lastUpdated) {
              return b.lastUpdated - a.lastUpdated;
            }
            if (a.createdAt && b.createdAt) {
              return b.createdAt - a.createdAt;
            }
            return 0;
          });
          
          console.log(`Real-time events update: ${sortedEvents.length} events`);
          callback(!actor || getRole(actor) === ROLES.SUPER_ADMIN ? sortedEvents : sortedEvents.filter(event => canAccessOrganizerData(actor, event.organizerId)));
        } else {
          console.log('No events found');
          callback([]);
        }
      },
      errorCallback
    );
  }

  /**
   * Create a booking for an event
   * @param {string} eventId - Event ID
   * @param {Object} bookingData - Booking data
   * @returns {Promise<string>} Booking ID
   */
  static async createBooking(eventId, bookingData, actor = null) {
    try {
      const event = await this.getEvent(eventId);
      if (!event) {
        throw new Error('Event not found');
      }

      if (getRole(actor) !== ROLES.SUPER_ADMIN && !canAccessOrganizerData(actor, event.organizerId)) {
        throw new Error('You cannot create bookings for another organizer.');
      }

      const bookingRef = push(ref(database, `BookedEvents/${eventId}`));
      const adultPrice = (parseFloat(bookingData.numberOfAdults || 0) || 0) * (parseFloat(event.price) || 0);
      const kidPrice = (parseFloat(bookingData.numberOfKids || 0) || 0) * (parseFloat(event.kidprice) || 0);
      const totalAmount = adultPrice + kidPrice;
      const subscription = await OrganizationService.getSubscription(event.organizerId);
      const commissionRate = subscription.commission ?? 0.1;
      const commissionAmount = totalAmount * commissionRate;
      
      const bookingWithTimestamp = {
        ...bookingData,
        bookedAt: getServerTimestamp(),
        status: 'confirmed',
        statusUpdatedAt: getServerTimestamp(),
        eventId,
        organizerId: event.organizerId || '',
        totalAmount,
        commissionRate,
        commissionAmount,
        netAmount: totalAmount - commissionAmount,
      };
      
      await set(bookingRef, bookingWithTimestamp);
      console.log('Booking created:', bookingRef.key);
      return bookingRef.key;
    } catch (error) {
      console.error('Error creating booking:', error);
      throw new Error('Failed to create booking');
    }
  }

  /**
   * Get bookings for an event
   * @param {string} eventId - Event ID
   * @returns {Promise<Array>} Array of bookings
   */
  static async getEventBookings(eventId, actor = null, knownEvent = null) {
    try {
      const event = knownEvent || await this.getEvent(eventId);
      if (event && getRole(actor) !== ROLES.SUPER_ADMIN && !canAccessOrganizerData(actor, event.organizerId)) {
        return [];
      }
      const bookingsRef = ref(database, `BookedEvents/${eventId}`);
      const snapshot = await get(bookingsRef);
      
      if (snapshot.exists()) {
        const bookings = [];
        snapshot.forEach((childSnapshot) => {
          bookings.push({
            id: childSnapshot.key,
            ...childSnapshot.val()
          });
        });
        
        // Sort by booking date (newest first)
        return bookings.sort((a, b) => {
          if (a.bookedAt && b.bookedAt) {
            return b.bookedAt - a.bookedAt;
          }
          return 0;
        });
      }
      return [];
    } catch (error) {
      console.error('Error getting event bookings:', error);
      throw new Error('Failed to get bookings');
    }
  }

  /**
   * Listen to event bookings changes with enhanced real-time updates
   * @param {string} eventId - Event ID
   * @param {Function} callback - Callback function to handle bookings data
   * @param {Function} errorCallback - Error callback function
   * @returns {Function} Unsubscribe function
   */
  static listenToEventBookings(eventId, callback, errorCallback = null, actor = null, knownEvent = null) {
    return createRealTimeListener(
      `BookedEvents/${eventId}`,
      (snapshot) => {
        if (eventId && getRole(actor) !== ROLES.SUPER_ADMIN) {
          const eventPromise = knownEvent ? Promise.resolve(knownEvent) : this.getEvent(eventId);
          eventPromise.then(event => {
            if (event && !canAccessOrganizerData(actor, event.organizerId)) {
              callback([]);
            }
          }).catch(() => callback([]));
        }
        if (snapshot.exists()) {
          const bookings = [];
          snapshot.forEach((childSnapshot) => {
            const booking = {
              id: childSnapshot.key,
              ...childSnapshot.val(),
              bookedAt: childSnapshot.val().bookedAt || childSnapshot.val().createdAt || null,
              statusUpdatedAt: childSnapshot.val().statusUpdatedAt || null,
            };
            bookings.push(booking);
          });
          
          // Sort by booking date (newest first)
          const sortedBookings = bookings.sort((a, b) => {
            if (a.bookedAt && b.bookedAt) {
              return b.bookedAt - a.bookedAt;
            }
            return 0;
          });
          
          callback(sortedBookings);
        } else {
          callback([]);
        }
      },
      errorCallback
    );
  }

  /**
   * Listen to all events with bookings count for dashboard
   * @param {Function} callback - Callback function
   * @param {Function} errorCallback - Error callback function
   * @returns {Function} Unsubscribe function
   */
  static listenToEventsWithBookings(callback, errorCallback = null, actor = null) {
    return createRealTimeListener(
      'BookedEvents',
      async (snapshot) => {
        try {
          const bookingCounts = {};
          
          if (snapshot.exists()) {
            snapshot.forEach((eventSnapshot) => {
              const eventId = eventSnapshot.key;
              let count = 0;
              
              eventSnapshot.forEach(() => {
                count++;
              });
              
              bookingCounts[eventId] = count;
            });
          }
          
          // Get all events and add booking counts
          const eventsSnapshot = await get(ref(database, 'Events'));
          const eventsWithBookings = [];
          
          if (eventsSnapshot.exists()) {
            eventsSnapshot.forEach((childSnapshot) => {
              const eventId = childSnapshot.key;
              const eventData = childSnapshot.val() || {};
              if (getRole(actor) !== ROLES.SUPER_ADMIN && !canAccessOrganizerData(actor, eventData.organizerId)) {
                return;
              }
              const bookingCount = bookingCounts[eventId] || 0;
              
              if (bookingCount > 0) {
                eventsWithBookings.push({
                  id: eventId,
                  ...childSnapshot.val(),
                  bookingCount,
                  lastUpdated: childSnapshot.val().lastUpdated || null,
                  createdAt: childSnapshot.val().createdAt || null,
                });
              }
            });
          }
          
          // Sort by booking count and last updated
          const sortedEvents = eventsWithBookings.sort((a, b) => {
            if (a.bookingCount !== b.bookingCount) {
              return b.bookingCount - a.bookingCount;
            }
            if (a.lastUpdated && b.lastUpdated) {
              return b.lastUpdated - a.lastUpdated;
            }
            return 0;
          });
          
          callback(sortedEvents, bookingCounts);
        } catch (error) {
          console.error('Error processing events with bookings:', error);
          if (errorCallback) errorCallback(error);
        }
      },
      errorCallback
    );
  }

  /**
   * Update booking status
   * @param {string} eventId - Event ID
   * @param {string} bookingId - Booking ID
   * @param {string} status - New status
   * @returns {Promise<boolean>} Success status
   */
  static async updateBookingStatus(eventId, bookingId, status, actor = null) {
    try {
      const event = await this.getEvent(eventId);
      if (event && getRole(actor) !== ROLES.SUPER_ADMIN && !canAccessOrganizerData(actor, event.organizerId)) {
        return false;
      }
      const bookingRef = ref(database, `BookedEvents/${eventId}/${bookingId}`);
      await update(bookingRef, {
        status: status,
        statusUpdatedAt: getServerTimestamp(),
      });
      console.log('Booking status updated:', bookingId, status);
      return true;
    } catch (error) {
      console.error('Error updating booking status:', error);
      throw new Error('Failed to update booking status');
    }
  }

  /**
   * Delete a booking
   * @param {string} eventId - Event ID
   * @param {string} bookingId - Booking ID
   * @returns {Promise<boolean>} Success status
   */
  static async deleteBooking(eventId, bookingId, actor = null) {
    try {
      const event = await this.getEvent(eventId);
      if (event && getRole(actor) !== ROLES.SUPER_ADMIN && !canAccessOrganizerData(actor, event.organizerId)) {
        throw new Error('You cannot delete another organizer\'s booking.');
      }
      const bookingRef = ref(database, `BookedEvents/${eventId}/${bookingId}`);
      await remove(bookingRef);
      console.log('Booking deleted:', bookingId);
      return true;
    } catch (error) {
      console.error('Error deleting booking:', error);
      throw new Error('Failed to delete booking');
    }
  }

  /**
   * Upload multiple event images to Firebase Storage
   * @param {Array|Object} imageFiles - Image file(s) from image picker
   * @returns {Promise<Array>} Array of download URLs
   */
  static async uploadEventImages(imageFiles) {
    try {
      if (!imageFiles) return [];
      
      // Handle single image file
      if (!Array.isArray(imageFiles)) {
        if (imageFiles.uri) {
          const url = await this.uploadSingleEventImage(imageFiles);
          return [url];
        }
        return [];
      }
      
      // Handle multiple image files
      const uploadPromises = imageFiles
        .filter(file => file && file.uri)
        .slice(0, 3) // Maximum 3 images
        .map(file => this.uploadSingleEventImage(file));
      
      const urls = await Promise.all(uploadPromises);
      return urls.filter(url => url); // Remove any failed uploads
    } catch (error) {
      console.error('Error uploading event images:', error);
      throw new Error('Failed to upload images: ' + error.message);
    }
  }

  /**
   * Upload single event image to Firebase Storage
   * @param {Object} imageFile - Image file object from image picker
   * @returns {Promise<string>} Download URL
   */
  static async uploadSingleEventImage(imageFile) {
    try {
      if (!imageFile || !imageFile.uri) {
        throw new Error('Invalid image file');
      }

      // Validate image
      const validation = this.validateImageFile(imageFile);
      if (!validation.isValid) {
        throw new Error(validation.error);
      }

      // Generate unique filename
      const timestamp = Date.now();
      const random = Math.random().toString(36).substring(7);
      const extension = imageFile.uri.split('.').pop() || 'jpg';
      const filename = `events/${timestamp}_${random}.${extension}`;

      // Upload to Firebase Storage
      const reference = storage().ref(filename);
      await reference.putFile(imageFile.uri);
      
      // Get download URL
      const downloadURL = await reference.getDownloadURL();
      console.log('Image uploaded to:', downloadURL);
      
      return downloadURL;
    } catch (error) {
      console.error('Error uploading single event image:', error);
      throw new Error('Failed to upload image: ' + error.message);
    }
  }

  /**
   * Update event images (handle new uploads and existing images)
   * @param {string} eventId - Event ID
   * @param {Array|Object} newImageFiles - New image files to upload
   * @param {Array} existingImages - Existing image URLs to keep
   * @param {Object} existingEvent - Existing event data
   * @returns {Promise<Array>} Final array of image URLs
   */
  static async updateEventImages(eventId, newImageFiles = null, existingImages = [], existingEvent = null) {
    try {
      const finalImages = [];
      
      // Add existing images that should be kept
      if (existingImages && existingImages.length > 0) {
        finalImages.push(...existingImages.slice(0, 3));
      } else if (existingEvent) {
        // Fallback to existing event images if no explicit existing images provided
        const currentImages = [
          existingEvent.image_link1,
          existingEvent.image_link2,
          existingEvent.image_link3
        ].filter(url => url && url.trim() !== '');
        finalImages.push(...currentImages);
      }
      
      // Upload new images if provided
      if (newImageFiles) {
        const newImageUrls = await this.uploadEventImages(newImageFiles);
        
        // Add new images, ensuring we don't exceed 3 total images
        newImageUrls.forEach(url => {
          if (finalImages.length < 3) {
            finalImages.push(url);
          }
        });
      }

      // Ensure we have exactly 3 slots (empty strings for unused slots)
      while (finalImages.length < 3) {
        finalImages.push('');
      }

      return finalImages.slice(0, 3);
    } catch (error) {
      console.error('Update event images error:', error);
      throw error;
    }
  }

  /**
   * Delete event image from Firebase Storage
   * @param {string} imageUrl - Image URL to delete
   * @returns {Promise<boolean>} Success status
   */
  static async deleteEventImage(imageUrl) {
    try {
      if (!imageUrl || !imageUrl.includes('firebase')) {
        return true; // Not a Firebase image, skip deletion
      }

      const imageRef = storage().refFromURL(imageUrl);
      await imageRef.delete();
      console.log('Image deleted:', imageUrl);
      return true;
    } catch (error) {
      console.error('Error deleting image:', error);
      // Don't throw error, as this is cleanup operation
      return false;
    }
  }

  /**
   * Validate image file before upload
   * @param {Object} imageFile - Image file object
   * @returns {Object} Validation result
   */
  static validateImageFile(imageFile) {
    if (!imageFile) {
      return { isValid: false, error: 'No image selected' };
    }

    // Check file size (max 5MB)
    const maxSize = 5 * 1024 * 1024;
    if (imageFile.fileSize && imageFile.fileSize > maxSize) {
      return { 
        isValid: false, 
        error: 'Image size must be less than 5MB' 
      };
    }

    // Check file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (imageFile.type && !allowedTypes.includes(imageFile.type.toLowerCase())) {
      return { 
        isValid: false, 
        error: 'Only JPEG and PNG images are allowed' 
      };
    }

    return { isValid: true };
  }

  /**
   * Get event category options
   * @returns {Array} Array of category options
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

  /**
   * Get age group options
   * @returns {Array} Array of age group options
   */
  static getAgeGroups() {
    return [
      'All Ages',
      '0-3 years',
      '3-6 years',
      '6-12 years',
      '12+ years',
      'Adults only'
    ];
  }
}

export default EventService;
