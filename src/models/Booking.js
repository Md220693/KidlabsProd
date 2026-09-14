// Firebase bookings use tickets/kidtickets; newer bookings use numberOfAdults/numberOfKids.
const parseParticipantCount = value => {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  const count = Number(value);
  return Number.isSafeInteger(count) && count >= 0 ? count : null;
};

const getParticipantCount = (current, legacy) =>
  parseParticipantCount(current) ?? parseParticipantCount(legacy) ?? 0;

export class Booking {
  constructor(data = {}) {
    this.id = data.id || '';
    
    // === CUSTOMER/USER DETAILS === (Based on API documentation)
    this.userId = data.userId || data.bookedby || data.bookedBy || '';
    this.userName = data.userName || data.username || data.name || '';
    this.userEmail = data.userEmail || data.email || '';
    this.userPhone = data.userPhone || data.phone || '';
    
    // Legacy fields for backward compatibility
    this.name = data.userName || data.username || data.name || '';
    this.email = data.userEmail || data.email || '';
    this.phone = data.userPhone || data.phone || '';
    
    // === BOOKING DETAILS === (Based on API documentation)
    this.bookingDate = data.bookingDate || data.bookedAt || '';
    this.bookedAt = data.bookedAt || data.bookingDate || '';
    this.status = data.status || 'confirmed'; // confirmed, cancelled, pending
    this.numberOfAdults = getParticipantCount(data.numberOfAdults, data.tickets);
    this.numberOfKids = getParticipantCount(data.numberOfKids, data.kidtickets);
    this.totalAmount = data.totalAmount || 0;
    this.paymentStatus = data.paymentStatus || 'pending'; // pending, paid, failed
    this.paymentMethod = data.paymentMethod || '';
    this.specialRequests = data.specialRequests || '';
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || new Date().toISOString();
    
    // === EVENT DETAILS === (Populated from Events table - Based on API documentation)
    this.eventId = data.eventId || '';
    this.eventName = data.eventName || data.eventTitle || data.title || '';
    this.eventAddress = data.eventAddress || data.eventLocation || data.location || data.address || '';
    this.eventCity = data.eventCity || data.city || '';
    this.eventDate = data.eventDate || data.date || '';
    this.eventTime = data.eventTime || data.time || '';
    this.eventType = data.eventType || data.type || data.category || '';
    this.eventImage = data.eventImage || data.image_link1 || data.imageUrl || data.image || '';
    this.eventPrice = data.eventPrice || data.price || '';
    this.eventKidPrice = data.eventKidPrice || data.kidprice || data.kidPrice || '';
    
    // Legacy fields for backward compatibility
    this.eventTitle = data.eventName || data.eventTitle || data.title || '';
    this.eventLocation = data.eventAddress || data.eventLocation || data.location || data.address || '';
  }

  /**
   * Get formatted booking date
   * @returns {string} - Formatted date
   */
  getFormattedBookingDate() {
    if (!this.bookedAt) return '';
    const date = new Date(this.bookedAt);
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  }

  /**
   * Get formatted event date
   * @returns {string} - Formatted date
   */
  getFormattedEventDate() {
    if (!this.eventDate) return '';
    // Handle DD/MM/YYYY format from events
    if (this.eventDate.includes('/')) {
      const [day, month, year] = this.eventDate.split('/');
      if (day && month && year) {
        const date = new Date(year, month - 1, day);
        return date.toLocaleDateString('en-GB', {
          weekday: 'short',
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        });
      }
    }
    return this.eventDate;
  }

  /**
   * Get total participants
   * @returns {number} - Total number of participants
   */
  getTotalParticipants() {
    return this.numberOfAdults + this.numberOfKids;
  }

  /**
   * Get formatted total amount
   * @returns {string} - Formatted amount
   */
  getFormattedAmount() {
    return `€${this.totalAmount.toFixed(2)}`;
  }

  /**
   * Get status color
   * @returns {string} - Status color
   */
  getStatusColor() {
    switch (this.status?.toLowerCase()) {
      case 'confirmed':
        return '#4CAF50';
      case 'cancelled':
        return '#F44336';
      case 'pending':
        return '#FF9800';
      default:
        return '#757575';
    }
  }

  /**
   * Get payment status color
   * @returns {string} - Payment status color
   */
  getPaymentStatusColor() {
    switch (this.paymentStatus?.toLowerCase()) {
      case 'paid':
        return '#4CAF50';
      case 'failed':
        return '#F44336';
      case 'pending':
        return '#FF9800';
      default:
        return '#757575';
    }
  }

  /**
   * Check if booking can be cancelled
   * @returns {boolean} - Can be cancelled
   */
  canBeCancelled() {
    if (this.status === 'cancelled') return false;
    
    // Check if event date is in the future
    if (this.eventDate && this.eventDate.includes('/')) {
      const [day, month, year] = this.eventDate.split('/');
      if (day && month && year) {
        const eventDate = new Date(year, month - 1, day);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return eventDate > today;
      }
    }
    
    return false;
  }

  /**
   * Convert to Firebase-ready object
   * @returns {Object} - Firebase data object
   */
  toFirebaseObject() {
    return {
      // === CUSTOMER/USER DETAILS === (Based on API documentation)
      userId: this.userId,
      userName: this.userName,
      userEmail: this.userEmail,
      userPhone: this.userPhone,
      
      // Legacy fields for compatibility
      bookedby: this.userId,
      name: this.userName,
      username: this.userName,
      email: this.userEmail,
      phone: this.userPhone,
      
      // === BOOKING DETAILS === (Based on API documentation)
      bookingDate: this.bookingDate,
      bookedAt: this.bookedAt,
      status: this.status,
      numberOfAdults: this.numberOfAdults,
      numberOfKids: this.numberOfKids,
      totalAmount: this.totalAmount,
      paymentStatus: this.paymentStatus,
      paymentMethod: this.paymentMethod,
      specialRequests: this.specialRequests,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      
      // === EVENT DETAILS === (Populated from Events table - Based on API documentation)
      eventId: this.eventId,
      eventName: this.eventName,
      eventAddress: this.eventAddress,
      eventCity: this.eventCity,
      eventDate: this.eventDate,
      eventTime: this.eventTime,
      eventType: this.eventType,
      eventImage: this.eventImage,
      eventPrice: this.eventPrice,
      eventKidPrice: this.eventKidPrice,
      
      // Legacy fields for compatibility
      eventTitle: this.eventTitle,
      eventLocation: this.eventLocation
    };
  }
}

export default Booking;
