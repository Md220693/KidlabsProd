import { ref, get, query, orderByChild, equalTo, push, set, update, remove, onValue, off } from '@react-native-firebase/database';
import { database, getServerTimestamp, createRealTimeListener } from './firebase';
import { Booking } from '../models/Booking';
import EventService from './EventService';
import OrganizationService from './OrganizationService';
import { canAccessOrganizerData, getRole, ROLES } from '../constants/accessControl';

class BookingService {
  /**
   * Get bookings for a specific user
   * @param {string} userId - User ID to filter bookings by
   * @param {Object} filters - Additional filter options
   * @returns {Promise<Object>} - User's bookings array or error
   */
  static async getUserBookings(userId, filters = {}, actor = null) {
    try {
      console.log(`BookingService: Getting bookings for user: ${userId}`);
      
      if (!userId || typeof userId !== 'string') {
        return {
          success: false,
          message: 'Valid user ID is required',
          bookings: []
        };
      }

      // Get all events first to collect user's bookings
      const eventsData = await EventService.getAllEvents(actor);
      if (!eventsData || eventsData.length === 0) {
        console.log('BookingService: No events found');
        return {
          success: true,
          bookings: [],
          total: 0
        };
      }

      console.log(`BookingService: Found ${eventsData.length} events, collecting user bookings...`);
      
      const userBookings = [];
      let processedEvents = 0;

      // Process events to find user's bookings
      for (const event of eventsData) {
        const eventId = event.eventId || event.id;
        
        // Skip events with invalid eventIds
        if (!eventId || typeof eventId !== 'string' || eventId.trim() === '') {
          processedEvents++;
          continue;
        }

        try {
          // Get bookings for this specific event from BookedEvents/{eventId}
          const bookingsRef = ref(database, `BookedEvents/${eventId}`);
          
          // Add timeout to prevent hanging requests
          const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => reject(new Error('Firebase request timeout')), 10000);
          });
          
          const snapshot = await Promise.race([
            get(bookingsRef),
            timeoutPromise
          ]);
          
          if (snapshot.exists()) {
            snapshot.forEach((childSnapshot) => {
              const bookingData = childSnapshot.val();
              
              // Check if this booking belongs to the specified user
              // Handle different field names: bookedby, bookedBy, userId
              if (bookingData && 
                  (bookingData.bookedby === userId || 
                   bookingData.bookedBy === userId || 
                   bookingData.userId === userId)) {
                
                // Create booking object with event details
                const booking = new Booking({
                  id: childSnapshot.key,
                  ...bookingData,
                  eventId: eventId,
                  eventTitle: event.title || event.name || 'Unknown Event',
                  eventDate: event.date || '',
                  eventTime: event.time || '',
                  eventLocation: event.location || event.address || '',
                  eventCity: event.city || '',
                  eventType: event.type || event.category || '',
                  eventImage: event.imageUrl || event.image || event.image_link1 || '',
                  eventPrice: event.price || '0',
                  eventKidPrice: event.kidprice || event.kidPrice || '0',
                });
                
                userBookings.push(booking);
              }
            });
          }
          
          processedEvents++;
          
        } catch (error) {
          console.error(`BookingService: Failed to load bookings for event "${eventId}":`, error.message);
          processedEvents++;
          // Continue processing other events even if one fails
        }
      }

      console.log(`BookingService: Found ${userBookings.length} bookings for user ${userId}`);

      // Sort bookings by booking date (newest first)
      userBookings.sort((a, b) => {
        if (a.bookedAt && b.bookedAt) {
          return new Date(b.bookedAt) - new Date(a.bookedAt);
        }
        return 0;
      });

      // Apply additional filters if provided
      let filteredBookings = userBookings;
      
      if (filters.status && filters.status !== 'all') {
        filteredBookings = filteredBookings.filter(booking => 
          booking.status === filters.status
        );
      }
      
      if (filters.paymentStatus && filters.paymentStatus !== 'all') {
        filteredBookings = filteredBookings.filter(booking => 
          booking.paymentStatus === filters.paymentStatus
        );
      }
      
      if (filters.eventType && filters.eventType !== 'all') {
        filteredBookings = filteredBookings.filter(booking => 
          booking.eventType === filters.eventType
        );
      }
      
      if (filters.dateRange) {
        filteredBookings = filteredBookings.filter(booking => {
          const bookingDate = new Date(booking.bookedAt);
          return bookingDate >= filters.dateRange.start && 
                 bookingDate <= filters.dateRange.end;
        });
      }
      
      if (filters.searchQuery) {
        const query = filters.searchQuery.toLowerCase();
        filteredBookings = filteredBookings.filter(booking => 
          booking.name?.toLowerCase().includes(query) ||
          booking.email?.toLowerCase().includes(query) ||
          booking.eventTitle?.toLowerCase().includes(query) ||
          booking.eventLocation?.toLowerCase().includes(query) ||
          booking.phone?.includes(query)
        );
      }
      
      return {
        success: true,
        bookings: filteredBookings,
        total: filteredBookings.length
      };
      
    } catch (error) {
      console.error('BookingService: Get user bookings error:', error);
      return {
        success: false,
        message: 'Failed to fetch user bookings',
        error: error.message,
        bookings: []
      };
    }
  }

  /**
   * Get all bookings from all events (admin view)
   * @param {Object} filters - Filter options
   * @returns {Promise<Object>} - Bookings array or error
   */
  static async getAllBookings(filters = {}, actor = null) {
    try {
      console.log('BookingService: Getting all bookings...');
      
      // Get all events first to collect their bookings
      const eventsData = await EventService.getAllEvents(actor);
      if (!eventsData || eventsData.length === 0) {
        console.log('BookingService: No events found');
        return {
          success: true,
          bookings: [],
          total: 0
        };
      }

      console.log(`BookingService: Found ${eventsData.length} events, collecting bookings...`);
      
      // Debug: Log sample of events to understand data structure
      if (eventsData.length > 0) {
        console.log('BookingService: Sample event data:', {
          firstEvent: {
            eventId: eventsData[0].eventId,
            id: eventsData[0].id,
            title: eventsData[0].title || eventsData[0].name,
            keys: Object.keys(eventsData[0])
          }
        });
      }
      
      const allBookings = [];
      let processedEvents = 0;

      // Process events in batches to avoid overwhelming the system
      for (const event of eventsData) {
        const eventId = event.eventId || event.id;
        
        // Skip events with invalid or empty eventIds
        if (!eventId || typeof eventId !== 'string' || eventId.trim() === '') {
          console.warn(`BookingService: Skipping event with invalid eventId. Event data:`, {
            eventId: eventId,
            id: event.id,
            title: event.title || event.name,
            eventKeys: Object.keys(event)
          });
          processedEvents++;
          continue;
        }

        // Additional validation for eventId format
        if (eventId.includes('undefined') || eventId.includes('null')) {
          console.warn(`BookingService: Skipping event with malformed eventId: "${eventId}"`);
          processedEvents++;
          continue;
        }
        
        try {
          // Log the eventId being processed for debugging (only every 50 events to reduce spam)
          if (processedEvents % 50 === 0 || processedEvents < 5) {
            console.log(`BookingService: Processing event ${processedEvents + 1}/${eventsData.length} - ID: "${eventId}"`);
          }
          
          // Get bookings for this specific event from BookedEvents/{eventId}
          const bookingsRef = ref(database, `BookedEvents/${eventId}`);
          
          // Add timeout to prevent hanging requests
          const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => reject(new Error('Firebase request timeout')), 10000);
          });
          
          const snapshot = await Promise.race([
            get(bookingsRef),
            timeoutPromise
          ]);
          
          if (snapshot.exists()) {
            snapshot.forEach((childSnapshot) => {
              const bookingData = childSnapshot.val();
              
              // Validate booking data
              if (!bookingData || typeof bookingData !== 'object') {
                console.warn(`BookingService: Invalid booking data for event ${eventId}:`, bookingData);
                return;
              }
              
              // Create booking object with event details
              const booking = new Booking({
                id: childSnapshot.key,
                ...bookingData,
                eventId: eventId,
                eventTitle: event.title || event.name || 'Unknown Event',
                eventDate: event.date || '',
                eventTime: event.time || '',
                eventLocation: event.location || event.address || '',
                eventCity: event.city || '',
                eventType: event.type || event.category || '',
                eventImage: event.imageUrl || event.image || event.image_link1 || '',
                eventPrice: event.price || '0',
                eventKidPrice: event.kidprice || event.kidPrice || '0',
              });
              
              allBookings.push(booking);
            });
          }
          
          processedEvents++;
          
          // Log progress every 10 events
          if (processedEvents % 10 === 0) {
            console.log(`BookingService: Processed ${processedEvents}/${eventsData.length} events`);
          }
          
        } catch (error) {
          console.error(`BookingService: Failed to load bookings for event "${eventId}":`, {
            error: error.message || error,
            eventId: eventId,
            eventTitle: event.title || event.name,
            errorCode: error.code,
            errorDetails: error
          });
          processedEvents++;
          // Continue processing other events even if one fails
        }
      }

      console.log(`BookingService: Total bookings collected: ${allBookings.length}`);

      // Sort bookings by booking date (newest first)
      allBookings.sort((a, b) => {
        if (a.bookedAt && b.bookedAt) {
          return new Date(b.bookedAt) - new Date(a.bookedAt);
        }
        return 0;
      });

      // Apply filters
      let filteredBookings = allBookings;
      
      if (filters.status && filters.status !== 'all') {
        filteredBookings = filteredBookings.filter(booking => 
          booking.status === filters.status
        );
      }
      
      if (filters.paymentStatus && filters.paymentStatus !== 'all') {
        filteredBookings = filteredBookings.filter(booking => 
          booking.paymentStatus === filters.paymentStatus
        );
      }
      
      if (filters.eventType && filters.eventType !== 'all') {
        filteredBookings = filteredBookings.filter(booking => 
          booking.eventType === filters.eventType
        );
      }
      
      if (filters.dateRange) {
        filteredBookings = filteredBookings.filter(booking => {
          const bookingDate = new Date(booking.bookedAt);
          return bookingDate >= filters.dateRange.start && 
                 bookingDate <= filters.dateRange.end;
        });
      }
      
      if (filters.searchQuery) {
        const query = filters.searchQuery.toLowerCase();
        filteredBookings = filteredBookings.filter(booking => 
          booking.name?.toLowerCase().includes(query) ||
          booking.email?.toLowerCase().includes(query) ||
          booking.eventTitle?.toLowerCase().includes(query) ||
          booking.eventLocation?.toLowerCase().includes(query) ||
          booking.phone?.includes(query)
        );
      }
      
      return {
        success: true,
        bookings: filteredBookings,
        total: filteredBookings.length
      };
      
    } catch (error) {
      console.error('BookingService: Get all bookings error:', error);
      return {
        success: false,
        message: 'Failed to fetch bookings',
        error: error.message
      };
    }
  }

  /**
   * Get bookings for a specific event
   * @param {string} eventId - Event ID
   * @returns {Promise<Object>} - Event bookings or error
   */
  static async getEventBookings(eventId, actor = null) {
    try {
      const event = await EventService.getEvent(eventId);
      if (event && getRole(actor) !== ROLES.SUPER_ADMIN && !canAccessOrganizerData(actor, event.organizerId)) {
        return { success: false, message: 'Access denied', bookings: [] };
      }
      const bookingsRef = ref(database, `BookedEvents/${eventId}`);
      const snapshot = await get(bookingsRef);
      
      if (snapshot.exists()) {
        const bookings = [];
        snapshot.forEach((childSnapshot) => {
          const bookingData = childSnapshot.val();
          bookings.push(new Booking({ 
            id: childSnapshot.key, 
            ...bookingData,
            eventId: eventId
          }));
        });
        
        // Sort by booking date (newest first)
        bookings.sort((a, b) => {
          if (a.bookedAt && b.bookedAt) {
            return new Date(b.bookedAt) - new Date(a.bookedAt);
          }
          return 0;
        });
        
        return {
          success: true,
          bookings
        };
      } else {
        return {
          success: true,
          bookings: []
        };
      }
    } catch (error) {
      console.error('BookingService: Get event bookings error:', error);
      return {
        success: false,
        message: 'Failed to fetch event bookings',
        error: error.message
      };
    }
  }

  /**
   * Get booking by ID
   * @param {string} eventId - Event ID
   * @param {string} bookingId - Booking ID
   * @returns {Promise<Object>} - Booking data or error
   */
  static async getBookingById(eventId, bookingId, actor = null) {
    try {
      const event = await EventService.getEvent(eventId);
      if (event && getRole(actor) !== ROLES.SUPER_ADMIN && !canAccessOrganizerData(actor, event.organizerId)) {
        return { success: false, message: 'Access denied' };
      }
      const bookingRef = ref(database, `BookedEvents/${eventId}/${bookingId}`);
      const snapshot = await get(bookingRef);
      
      if (snapshot.exists()) {
        const bookingData = snapshot.val();
        return {
          success: true,
          booking: new Booking({ id: bookingId, ...bookingData, eventId })
        };
      } else {
        return {
          success: false,
          message: 'Booking not found'
        };
      }
    } catch (error) {
      console.error('BookingService: Get booking error:', error);
      return {
        success: false,
        message: 'Failed to fetch booking',
        error: error.message
      };
    }
  }

  /**
   * Update booking status
   * @param {string} eventId - Event ID
   * @param {string} bookingId - Booking ID
   * @param {string} status - New status
   * @param {string} reason - Reason for status change
   * @returns {Promise<Object>} - Update result
   */
  static async updateBookingStatus(eventId, bookingId, status, reason = '', actor = null) {
    try {
      const event = await EventService.getEvent(eventId);
      if (event && getRole(actor) !== ROLES.SUPER_ADMIN && !canAccessOrganizerData(actor, event.organizerId)) {
        return { success: false, message: 'Access denied' };
      }
      const updates = {
        status,
        updatedAt: getServerTimestamp()
      };

      if (reason) {
        updates.statusReason = reason;
      }

      const bookingRef = ref(database, `BookedEvents/${eventId}/${bookingId}`);
      await update(bookingRef, updates);

      return {
        success: true,
        message: 'Booking status updated successfully'
      };

    } catch (error) {
      console.error('BookingService: Update booking status error:', error);
      return {
        success: false,
        message: 'Failed to update booking status',
        error: error.message
      };
    }
  }

  /**
   * Update payment status
   * @param {string} eventId - Event ID
   * @param {string} bookingId - Booking ID
   * @param {string} paymentStatus - New payment status
   * @param {string} paymentMethod - Payment method
   * @returns {Promise<Object>} - Update result
   */
  static async updatePaymentStatus(eventId, bookingId, paymentStatus, paymentMethod = '', actor = null) {
    try {
      const event = await EventService.getEvent(eventId);
      if (event && getRole(actor) !== ROLES.SUPER_ADMIN && !canAccessOrganizerData(actor, event.organizerId)) {
        return { success: false, message: 'Access denied' };
      }
      const updates = {
        paymentStatus,
        updatedAt: getServerTimestamp()
      };

      if (paymentMethod) {
        updates.paymentMethod = paymentMethod;
      }

      const bookingRef = ref(database, `BookedEvents/${eventId}/${bookingId}`);
      await update(bookingRef, updates);

      return {
        success: true,
        message: 'Payment status updated successfully'
      };

    } catch (error) {
      console.error('BookingService: Update payment status error:', error);
      return {
        success: false,
        message: 'Failed to update payment status',
        error: error.message
      };
    }
  }

  /**
   * Cancel booking
   * @param {string} eventId - Event ID
   * @param {string} bookingId - Booking ID
   * @param {string} reason - Cancellation reason
   * @returns {Promise<Object>} - Cancellation result
   */
  static async cancelBooking(eventId, bookingId, reason = '', actor = null) {
    try {
      const bookingResult = await this.getBookingById(eventId, bookingId, actor);
      if (!bookingResult.success) {
        return bookingResult;
      }

      const booking = bookingResult.booking;
      if (!booking.canBeCancelled()) {
        return {
          success: false,
          message: 'This booking cannot be cancelled'
        };
      }

      const updates = {
        status: 'cancelled',
        cancellationReason: reason,
        cancelledAt: getServerTimestamp(),
        updatedAt: getServerTimestamp()
      };

      const bookingRef = ref(database, `BookedEvents/${eventId}/${bookingId}`);
      await update(bookingRef, updates);

      return {
        success: true,
        message: 'Booking cancelled successfully'
      };

    } catch (error) {
      console.error('BookingService: Cancel booking error:', error);
      return {
        success: false,
        message: 'Failed to cancel booking',
        error: error.message
      };
    }
  }

  /**
   * Get booking statistics
   * @returns {Promise<Object>} - Statistics data
   */
  static async getBookingStatistics(actor = null) {
    try {
      const result = await this.getAllBookings({}, actor);
      
      if (!result.success) {
        return result;
      }

      const bookings = result.bookings;
      
      const stats = {
        total: bookings.length,
        confirmed: 0,
        cancelled: 0,
        pending: 0,
        totalRevenue: 0,
        paidBookings: 0,
        pendingPayments: 0,
        failedPayments: 0
      };

      bookings.forEach((booking) => {
        // Status counts
        if (booking.status === 'confirmed') stats.confirmed++;
        else if (booking.status === 'cancelled') stats.cancelled++;
        else if (booking.status === 'pending') stats.pending++;
        
        // Payment counts and revenue
        if (booking.paymentStatus === 'paid') {
          stats.paidBookings++;
          stats.totalRevenue += booking.totalAmount || 0;
        } else if (booking.paymentStatus === 'pending') {
          stats.pendingPayments++;
        } else if (booking.paymentStatus === 'failed') {
          stats.failedPayments++;
        }
      });

      return {
        success: true,
        stats
      };

    } catch (error) {
      console.error('BookingService: Get booking statistics error:', error);
      return {
        success: false,
        message: 'Failed to fetch statistics',
        error: error.message
      };
    }
  }

  /**
   * Listen to user-specific bookings changes (real-time updates)
   * @param {string} userId - User ID to filter bookings by
   * @param {Function} callback - Callback function
   * @param {Object} filters - Filter options
   * @returns {Function} - Unsubscribe function
   */
  static listenToUserBookings(userId, callback, filters = {}) {
    try {
      console.log(`BookingService: Setting up real-time listener for user bookings: ${userId}`);
      
      if (!userId || typeof userId !== 'string') {
        callback({
          success: false,
          message: 'Valid user ID is required',
          bookings: []
        });
        return () => {};
      }

      // We'll listen to the BookedEvents node for changes
      const bookedEventsRef = ref(database, 'BookedEvents');
      
      const listener = onValue(bookedEventsRef, async (snapshot) => {
        try {
          console.log('BookingService: User bookings real-time update received');
          
          // When BookedEvents changes, reload user's bookings
          const result = await this.getUserBookings(userId, filters);
          callback(result);
          
        } catch (error) {
          console.error('BookingService: User bookings real-time listener error:', error);
          callback({
            success: false,
            message: 'Failed to process real-time updates',
            error: error.message,
            bookings: []
          });
        }
      }, (error) => {
        console.error('BookingService: User bookings real-time listener setup error:', error);
        callback({
          success: false,
          message: 'Failed to setup real-time updates',
          error: error.message,
          bookings: []
        });
      });

      // Return unsubscribe function
      return () => {
        console.log('BookingService: Unsubscribing from user bookings real-time updates');
        listener(); // onValue returns an unsubscribe function
      };

    } catch (error) {
      console.error('BookingService: Listen to user bookings error:', error);
      callback({
        success: false,
        message: 'Failed to listen to user bookings',
        error: error.message,
        bookings: []
      });
      return () => {}; // Return empty unsubscribe function
    }
  }

  /**
   * Get user-specific booking statistics
   * @param {string} userId - User ID
   * @returns {Promise<Object>} - Statistics data
   */
  static async getUserBookingStatistics(userId) {
    try {
      if (!userId || typeof userId !== 'string') {
        return {
          success: false,
          message: 'Valid user ID is required'
        };
      }

      const result = await this.getUserBookings(userId);
      
      if (!result.success) {
        return result;
      }

      const bookings = result.bookings;
      
      const stats = {
        total: bookings.length,
        confirmed: 0,
        cancelled: 0,
        pending: 0,
        totalRevenue: 0,
        paidBookings: 0,
        pendingPayments: 0,
        failedPayments: 0
      };

      bookings.forEach((booking) => {
        // Status counts
        if (booking.status === 'confirmed') stats.confirmed++;
        else if (booking.status === 'cancelled') stats.cancelled++;
        else if (booking.status === 'pending') stats.pending++;
        
        // Payment counts and revenue
        if (booking.paymentStatus === 'paid') {
          stats.paidBookings++;
          stats.totalRevenue += booking.totalAmount || 0;
        } else if (booking.paymentStatus === 'pending') {
          stats.pendingPayments++;
        } else if (booking.paymentStatus === 'failed') {
          stats.failedPayments++;
        }
      });

      return {
        success: true,
        stats
      };

    } catch (error) {
      console.error('BookingService: Get user booking statistics error:', error);
      return {
        success: false,
        message: 'Failed to fetch user statistics',
        error: error.message
      };
    }
  }

  /**
   * Listen to all bookings changes (real-time updates)
   * @param {Function} callback - Callback function
   * @param {Object} filters - Filter options
   * @returns {Function} - Unsubscribe function
   */
  static listenToAllBookings(callback, filters = {}) {
    try {
      console.log('BookingService: Setting up real-time listener for all bookings...');
      
      // We'll listen to the BookedEvents node for changes
      const bookedEventsRef = ref(database, 'BookedEvents');
      
      const listener = onValue(bookedEventsRef, async (snapshot) => {
        try {
          console.log('BookingService: Real-time update received');
          
          // When BookedEvents changes, reload all bookings
          const result = await this.getAllBookings(filters);
          callback(result);
          
        } catch (error) {
          console.error('BookingService: Real-time listener error:', error);
          callback({
            success: false,
            message: 'Failed to process real-time updates',
            error: error.message
          });
        }
      }, (error) => {
        console.error('BookingService: Real-time listener setup error:', error);
        callback({
          success: false,
          message: 'Failed to setup real-time updates',
          error: error.message
        });
      });

      // Return unsubscribe function
      return () => {
        console.log('BookingService: Unsubscribing from real-time updates');
        listener(); // onValue returns an unsubscribe function
      };

    } catch (error) {
      console.error('BookingService: Listen to all bookings error:', error);
      callback({
        success: false,
        message: 'Failed to listen to bookings',
        error: error.message
      });
      return () => {}; // Return empty unsubscribe function
    }
  }

  /**
   * Test a specific event ID for debugging
   * @param {string} eventId - Event ID to test
   * @returns {Promise<Object>} - Test result
   */
  static async testEventId(eventId) {
    try {
      console.log(`BookingService: Testing eventId: "${eventId}"`);
      
      if (!eventId || typeof eventId !== 'string' || eventId.trim() === '') {
        return {
          success: false,
          message: 'Invalid eventId',
          eventId: eventId
        };
      }

      const bookingsRef = ref(database, `BookedEvents/${eventId}`);
      const snapshot = await get(bookingsRef);
      
      return {
        success: true,
        exists: snapshot.exists(),
        bookingCount: snapshot.exists() ? snapshot.numChildren() : 0,
        eventId: eventId
      };
      
    } catch (error) {
      return {
        success: false,
        message: error.message || 'Unknown error',
        error: error,
        eventId: eventId
      };
    }
  }

  /**
   * Create new booking (for completeness)
   * @param {string} eventId - Event ID
   * @param {Object} bookingData - Booking data
   * @returns {Promise<Object>} - Creation result
   */
  static async createBooking(eventId, bookingData, actor = null) {
    try {
      // Get event details
      const event = await EventService.getEvent(eventId);
      if (!event) return { success: false, message: 'Event not found' };
      if (getRole(actor) !== ROLES.SUPER_ADMIN && !canAccessOrganizerData(actor, event.organizerId)) {
        return { success: false, message: 'Access denied' };
      }

      // Calculate total amount using exact field names
      const adultPrice = parseFloat(event.price) || 0;
      const kidPrice = parseFloat(event.kidprice) || 0;
      const totalAmount = ((bookingData.numberOfAdults || 0) * adultPrice) + 
                         ((bookingData.numberOfKids || 0) * kidPrice);
      const subscription = await OrganizationService.getSubscription(event.organizerId);
      const commissionRate = subscription.commission ?? 0.1;
      const commissionAmount = totalAmount * commissionRate;

      // Create booking object with exact field mapping
      const booking = new Booking({
        ...bookingData,
        eventId,
        totalAmount,
        commissionRate,
        commissionAmount,
        netAmount: totalAmount - commissionAmount,
        eventTitle: event.name, // Use exact field name
        eventLocation: event.address, // Use exact field name
        eventCity: event.city,
        eventType: event.type,
        eventImage: event.image_link1 || event.getPrimaryImageUrl(), // Use exact field name
        eventPrice: event.price,
        eventKidPrice: event.kidprice, // Use exact field name
        eventDate: event.date,
        eventTime: event.time || '',
        bookedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });

      // Save to Firebase
      const bookingsRef = ref(database, `BookedEvents/${eventId}`);
      const newBookingRef = bookingsRef.push();
      await newBookingRef.set(booking.toFirebaseObject());

      return {
        success: true,
        message: 'Booking created successfully',
        bookingId: newBookingRef.key,
        booking: new Booking({ id: newBookingRef.key, ...booking })
      };

    } catch (error) {
      console.error('BookingService: Create booking error:', error);
      return {
        success: false,
        message: 'Failed to create booking',
        error: error.message
      };
    }
  }
}

export default BookingService;
