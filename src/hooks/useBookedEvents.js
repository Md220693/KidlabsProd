import { useState, useEffect, useCallback, useMemo } from 'react';
import BookingService from '../services/BookingService';

export const useBookedEvents = (initialFilters = {}, userId = null) => {
  const [allBookings, setAllBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState(initialFilters);
  const [searchQuery, setSearchQuery] = useState('');
  const [statistics, setStatistics] = useState(null);
  const [sortBy, setSortBy] = useState('latest'); // Default to latest first

  // Filtered bookings based on current filters and search
  const filteredBookings = useMemo(() => {
    let filtered = [...allBookings];

    // Apply status filter
    if (filters.status && filters.status !== 'all') {
      filtered = filtered.filter(booking => booking.status === filters.status);
    }

    // Apply payment status filter
    if (filters.paymentStatus && filters.paymentStatus !== 'all') {
      filtered = filtered.filter(booking => booking.paymentStatus === filters.paymentStatus);
    }

    // Apply event type filter
    if (filters.eventType && filters.eventType !== 'all') {
      filtered = filtered.filter(booking => booking.eventType === filters.eventType);
    }

    // Apply date range filter
    if (filters.dateRange) {
      filtered = filtered.filter(booking => {
        const bookingDate = new Date(booking.bookedAt);
        return bookingDate >= filters.dateRange.start && 
               bookingDate <= filters.dateRange.end;
      });
    }

    // Apply search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(booking => 
        booking.name?.toLowerCase().includes(query) ||
        booking.email?.toLowerCase().includes(query) ||
        booking.eventTitle?.toLowerCase().includes(query) ||
        booking.eventLocation?.toLowerCase().includes(query) ||
        booking.phone?.includes(query) ||
        booking.eventCity?.toLowerCase().includes(query)
      );
    }

    // Apply sorting - simplified
    if (sortBy === 'latest') {
      filtered.sort((a, b) => new Date(b.bookedAt || b.createdAt || b.updatedAt) - new Date(a.bookedAt || a.createdAt || a.updatedAt));
    } else if (sortBy === 'oldest') {
      filtered.sort((a, b) => new Date(a.bookedAt || a.createdAt || a.updatedAt) - new Date(b.bookedAt || b.createdAt || b.updatedAt));
    }

    return filtered;
  }, [allBookings, filters, searchQuery, sortBy]);

  // Load bookings (either all bookings for admin or user-specific bookings)
  const loadAllBookings = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      let result;
      if (userId) {
        console.log(`useBookedEvents: Loading bookings for user: ${userId}`);
        result = await BookingService.getUserBookings(userId);
      } else {
        console.log('useBookedEvents: Loading all bookings (admin view)...');
        result = await BookingService.getAllBookings();
      }
      
      if (result.success) {
        console.log(`useBookedEvents: Loaded ${result.bookings.length} bookings`);
        setAllBookings(result.bookings);
        setError(null);
      } else {
        console.error('useBookedEvents: Failed to load bookings:', result.message);
        setError(result.message);
        setAllBookings([]);
      }
    } catch (error) {
      console.error('useBookedEvents: Load bookings error:', error);
      setError('Failed to load bookings');
      setAllBookings([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userId]);

  // Load statistics (either all stats for admin or user-specific stats)
  const loadStatistics = useCallback(async () => {
    try {
      let result;
      if (userId) {
        result = await BookingService.getUserBookingStatistics(userId);
      } else {
        result = await BookingService.getBookingStatistics();
      }
      
      if (result.success) {
        setStatistics(result.stats);
      } else {
        console.warn('useBookedEvents: Failed to load statistics:', result.message);
      }
    } catch (error) {
      console.error('useBookedEvents: Load statistics error:', error);
    }
  }, [userId]);

  // Initial load
  useEffect(() => {
    loadAllBookings();
    loadStatistics();
  }, [loadAllBookings, loadStatistics]);

  // Refresh data
  const refresh = useCallback(async () => {
    await loadAllBookings(true);
    await loadStatistics();
  }, [loadAllBookings, loadStatistics]);

  // Update filters
  const updateFilters = useCallback((newFilters) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  }, []);

  // Clear filters
  const clearFilters = useCallback(() => {
    setFilters({});
    setSearchQuery('');
    setSortBy('latest'); // Reset to default sort
  }, []);

  // Update sort order
  const updateSortBy = useCallback((newSortBy) => {
    setSortBy(newSortBy);
  }, []);

  // Update booking status
  const updateBookingStatus = useCallback(async (eventId, bookingId, status, reason = '') => {
    try {
      const result = await BookingService.updateBookingStatus(eventId, bookingId, status, reason);
      if (result.success) {
        // Update local state
        setAllBookings(prev => prev.map(booking => 
          booking.id === bookingId && booking.eventId === eventId
            ? { ...booking, status, updatedAt: new Date().toISOString() }
            : booking
        ));
        await loadStatistics();
      }
      return result;
    } catch (error) {
      console.error('useBookedEvents: Update booking status error:', error);
      return {
        success: false,
        message: 'Failed to update booking status'
      };
    }
  }, [loadStatistics]);

  // Update payment status
  const updatePaymentStatus = useCallback(async (eventId, bookingId, paymentStatus, paymentMethod = '') => {
    try {
      const result = await BookingService.updatePaymentStatus(eventId, bookingId, paymentStatus, paymentMethod);
      if (result.success) {
        // Update local state
        setAllBookings(prev => prev.map(booking => 
          booking.id === bookingId && booking.eventId === eventId
            ? { ...booking, paymentStatus, paymentMethod, updatedAt: new Date().toISOString() }
            : booking
        ));
        await loadStatistics();
      }
      return result;
    } catch (error) {
      console.error('useBookedEvents: Update payment status error:', error);
      return {
        success: false,
        message: 'Failed to update payment status'
      };
    }
  }, [loadStatistics]);

  // Cancel booking
  const cancelBooking = useCallback(async (eventId, bookingId, reason = '') => {
    try {
      const result = await BookingService.cancelBooking(eventId, bookingId, reason);
      if (result.success) {
        // Update local state
        setAllBookings(prev => prev.map(booking => 
          booking.id === bookingId && booking.eventId === eventId
            ? { 
                ...booking, 
                status: 'cancelled', 
                cancellationReason: reason,
                cancelledAt: new Date().toISOString(),
                updatedAt: new Date().toISOString() 
              }
            : booking
        ));
        await loadStatistics();
      }
      return result;
    } catch (error) {
      console.error('useBookedEvents: Cancel booking error:', error);
      return {
        success: false,
        message: 'Failed to cancel booking'
      };
    }
  }, [loadStatistics]);

  return {
    // Data
    bookings: filteredBookings,
    allBookings,
    statistics,
    
    // State
    loading,
    refreshing,
    error,
    filters,
    searchQuery,
    sortBy,
    
    // Actions
    refresh,
    updateFilters,
    clearFilters,
    setSearchQuery,
    updateSortBy,
    updateBookingStatus,
    updatePaymentStatus,
    cancelBooking,
    
    // Computed values
    totalBookings: filteredBookings.length,
    totalAllBookings: allBookings.length,
    hasBookings: filteredBookings.length > 0,
    isEmpty: !loading && filteredBookings.length === 0,
    hasFiltersApplied: Object.keys(filters).length > 0 || searchQuery.trim().length > 0
  };
};

export default useBookedEvents;
