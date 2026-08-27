import { useState, useEffect, useCallback, useMemo } from 'react';
import BookingService from '../services/BookingService';

export const useBookedEvents = (initialFilters = {}, actor = null) => {
  const [allBookings, setAllBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState(initialFilters);
  const [searchQuery, setSearchQuery] = useState('');
  const [statistics, setStatistics] = useState(null);
  const [sortBy, setSortBy] = useState('latest');

  const filteredBookings = useMemo(() => {
    let filtered = [...allBookings];

    if (filters.status && filters.status !== 'all') {
      filtered = filtered.filter(booking => booking.status === filters.status);
    }

    if (filters.paymentStatus && filters.paymentStatus !== 'all') {
      filtered = filtered.filter(booking => booking.paymentStatus === filters.paymentStatus);
    }

    if (filters.eventType && filters.eventType !== 'all') {
      filtered = filtered.filter(booking => booking.eventType === filters.eventType);
    }

    if (filters.dateRange) {
      filtered = filtered.filter(booking => {
        const bookingDate = new Date(booking.bookedAt);
        return bookingDate >= filters.dateRange.start && bookingDate <= filters.dateRange.end;
      });
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(booking =>
        booking.name?.toLowerCase().includes(query) ||
        booking.email?.toLowerCase().includes(query) ||
        booking.eventTitle?.toLowerCase().includes(query) ||
        booking.eventLocation?.toLowerCase().includes(query) ||
        booking.phone?.includes(query) ||
        booking.eventCity?.toLowerCase().includes(query),
      );
    }

    if (sortBy === 'latest') {
      filtered.sort((a, b) => new Date(b.bookedAt || b.createdAt || b.updatedAt) - new Date(a.bookedAt || a.createdAt || a.updatedAt));
    } else if (sortBy === 'oldest') {
      filtered.sort((a, b) => new Date(a.bookedAt || a.createdAt || a.updatedAt) - new Date(b.bookedAt || b.createdAt || b.updatedAt));
    }

    return filtered;
  }, [allBookings, filters, searchQuery, sortBy]);

  const loadAllBookings = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      setError(null);

      const result =
        actor?.organizerId || actor?.role === 'super_admin'
          ? await BookingService.getAllBookings({}, actor)
          : await BookingService.getUserBookings(actor?.id, {}, actor);

      if (result.success) {
        setAllBookings(result.bookings);
        setError(null);
      } else {
        setError(result.message);
        setAllBookings([]);
      }
    } catch (err) {
      console.error('useBookedEvents: Load bookings error:', err);
      setError('Failed to load bookings');
      setAllBookings([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [actor]);

  const loadStatistics = useCallback(async () => {
    try {
      const result =
        actor?.organizerId || actor?.role === 'super_admin'
          ? await BookingService.getBookingStatistics(actor)
          : await BookingService.getUserBookingStatistics(actor?.id);

      if (result.success) {
        setStatistics(result.stats);
      }
    } catch (err) {
      console.error('useBookedEvents: Load statistics error:', err);
    }
  }, [actor]);

  useEffect(() => {
    loadAllBookings();
    loadStatistics();
  }, [loadAllBookings, loadStatistics]);

  const refresh = useCallback(async () => {
    await loadAllBookings(true);
    await loadStatistics();
  }, [loadAllBookings, loadStatistics]);

  const updateFilters = useCallback(newFilters => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters({});
    setSearchQuery('');
    setSortBy('latest');
  }, []);

  const updateSortBy = useCallback(newSortBy => {
    setSortBy(newSortBy);
  }, []);

  const updateBookingStatus = useCallback(async (eventId, bookingId, status, reason = '') => {
    try {
      const result = await BookingService.updateBookingStatus(eventId, bookingId, status, reason, actor);
      if (result.success) {
        setAllBookings(prev => prev.map(booking =>
          booking.id === bookingId && booking.eventId === eventId
            ? { ...booking, status, updatedAt: new Date().toISOString() }
            : booking,
        ));
        await loadStatistics();
      }
      return result;
    } catch (error) {
      console.error('useBookedEvents: Update booking status error:', error);
      return { success: false, message: 'Failed to update booking status' };
    }
  }, [actor, loadStatistics]);

  const updatePaymentStatus = useCallback(async (eventId, bookingId, paymentStatus, paymentMethod = '') => {
    try {
      const result = await BookingService.updatePaymentStatus(eventId, bookingId, paymentStatus, paymentMethod, actor);
      if (result.success) {
        setAllBookings(prev => prev.map(booking =>
          booking.id === bookingId && booking.eventId === eventId
            ? { ...booking, paymentStatus, paymentMethod, updatedAt: new Date().toISOString() }
            : booking,
        ));
        await loadStatistics();
      }
      return result;
    } catch (error) {
      console.error('useBookedEvents: Update payment status error:', error);
      return { success: false, message: 'Failed to update payment status' };
    }
  }, [actor, loadStatistics]);

  const cancelBooking = useCallback(async (eventId, bookingId, reason = '') => {
    try {
      const result = await BookingService.cancelBooking(eventId, bookingId, reason, actor);
      if (result.success) {
        setAllBookings(prev => prev.map(booking =>
          booking.id === bookingId && booking.eventId === eventId
            ? {
                ...booking,
                status: 'cancelled',
                cancellationReason: reason,
                cancelledAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              }
            : booking,
        ));
        await loadStatistics();
      }
      return result;
    } catch (error) {
      console.error('useBookedEvents: Cancel booking error:', error);
      return { success: false, message: 'Failed to cancel booking' };
    }
  }, [actor, loadStatistics]);

  return {
    bookings: filteredBookings,
    allBookings,
    statistics,
    loading,
    refreshing,
    error,
    filters,
    searchQuery,
    sortBy,
    refresh,
    updateFilters,
    clearFilters,
    setSearchQuery,
    updateSortBy,
    updateBookingStatus,
    updatePaymentStatus,
    cancelBooking,
    totalBookings: filteredBookings.length,
    totalAllBookings: allBookings.length,
    hasBookings: filteredBookings.length > 0,
    isEmpty: !loading && filteredBookings.length === 0,
    hasFiltersApplied: Object.keys(filters).length > 0 || searchQuery.trim().length > 0,
  };
};

export default useBookedEvents;
