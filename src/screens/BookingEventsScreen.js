import React, { useState, useEffect, useCallback, useMemo, memo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  TextInput,
  Image,
  ImageBackground,
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  Platform,
  StatusBar,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useFocusEffect } from '@react-navigation/native';

import { useBookedEvents } from '../hooks/useBookedEvents';
import BookingCard from '../components/BookingCard';
import LoadingOverlay from '../components/LoadingOverlay';
import { COLORS, FONTS, FONT_SIZES, SPACING, BORDER_RADIUS, SHADOWS } from '../constants/theme';
import { images } from '../assets';
import { useAuth } from '../contexts/AuthContext';
import { FloatingLanguageSwitcher } from '../components';

// Statistics Card Component
const StatisticsCard = memo(({ statistics, t, onFilterByStatus, onShowAll }) => {
  if (!statistics) return null;

  return (
    <View style={styles.statisticsCard}>
      <Text style={styles.statisticsTitle}>{t('bookings.overview')}</Text>
      <View style={styles.statisticsGrid}>
        <TouchableOpacity
          style={styles.statItem}
          onPress={() => onShowAll()}
          activeOpacity={0.7}
        >
          <Text style={styles.statNumber}>{statistics.total}</Text>
          <Text style={styles.statLabel}>{t('bookings.totalBookings')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.statItem}
          onPress={() => onFilterByStatus('confirmed')}
          activeOpacity={0.7}
        >
          <Text style={[styles.statNumber, { color: COLORS.success || '#4CAF50' }]}>
            {statistics.confirmed}
          </Text>
          <Text style={styles.statLabel}>{t('bookings.confirmedBookings')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.statItem}
          onPress={() => onFilterByStatus('pending')}
          activeOpacity={0.7}
        >
          <Text style={[styles.statNumber, { color: COLORS.warning || '#FF9800' }]}>
            {statistics.pending}
          </Text>
          <Text style={styles.statLabel}>{t('bookings.pendingBookings')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.statItem}
          onPress={() => onFilterByStatus('cancelled')}
          activeOpacity={0.7}
        >
          <Text style={[styles.statNumber, { color: COLORS.error || '#F44336' }]}>
            {statistics.cancelled}
          </Text>
          <Text style={styles.statLabel}>{t('bookings.cancelledBookings')}</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.revenueContainer}>
        <Text style={styles.revenueText}>
          {t('bookings.totalRevenue')}: <Text style={styles.revenueAmount}>€{statistics.totalRevenue.toFixed(2)}</Text>
        </Text>
      </View>
    </View>
  );
});

const BookingEventsScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const { user } = useAuth();

  // State for UI
  const [expandedCardId, setExpandedCardId] = useState(null); // Track which card is expanded
  const [isUpdating, setIsUpdating] = useState(false); // Track update operations
  const [updateMessage, setUpdateMessage] = useState(''); // Update message
  const [isFiltering, setIsFiltering] = useState(false); // Track filtering operations
  const [filterMessage, setFilterMessage] = useState(''); // Filter message

  // Determine the user ID for filtering bookings
  // For admin users, pass null to get all bookings
  // For regular users, pass their user ID to get only their bookings
  const userId = user?.isAdmin ? null : user?.id;

  // Use the comprehensive booking hook
  const {
    bookings,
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
    totalBookings,
    totalAllBookings,
    hasBookings,
    isEmpty,
    hasFiltersApplied
  } = useBookedEvents({}, userId);

  // Event handlers
  const handleBookingPress = useCallback((booking) => {
    // Navigate to booking details or event details
    navigation.navigate('EventDetails', {
      event: {
        eventId: booking.eventId,
        title: booking.eventTitle,
        date: booking.eventDate,
        time: booking.eventTime,
        location: booking.eventLocation,
        imageUrl: booking.eventImage
      }
    });
  }, [navigation]);

  const handleStatusUpdate = useCallback(async (booking, newStatus) => {
    try {
      setIsUpdating(true);
      setUpdateMessage('Please wait while updating booking status...');

      const result = await updateBookingStatus(booking.eventId, booking.id, newStatus);

      if (result.success) {
        setUpdateMessage('Status updated successfully!');
        // Brief delay to show success message
        setTimeout(() => {
          setIsUpdating(false);
          setUpdateMessage('');
          Alert.alert(t('common.success'), t('bookings.messages.statusUpdated'));
        }, 1000);
      } else {
        setIsUpdating(false);
        setUpdateMessage('');
        Alert.alert(t('common.error'), result.message || t('bookings.messages.updateFailed'));
      }
    } catch (error) {
      setIsUpdating(false);
      setUpdateMessage('');
      Alert.alert(t('common.error'), t('bookings.messages.updateFailed'));
    }
  }, [updateBookingStatus, t]);

  const handlePaymentUpdate = useCallback(async (booking, paymentStatus) => {
    try {
      setIsUpdating(true);
      setUpdateMessage('Please wait while updating payment status...');

      const result = await updatePaymentStatus(booking.eventId, booking.id, paymentStatus);

      if (result.success) {
        setUpdateMessage('Payment status updated successfully!');
        // Brief delay to show success message
        setTimeout(() => {
          setIsUpdating(false);
          setUpdateMessage('');
          Alert.alert(t('common.success'), t('bookings.messages.paymentUpdated'));
        }, 1000);
      } else {
        setIsUpdating(false);
        setUpdateMessage('');
        Alert.alert(t('common.error'), result.message || t('bookings.messages.updateFailed'));
      }
    } catch (error) {
      setIsUpdating(false);
      setUpdateMessage('');
      Alert.alert(t('common.error'), t('bookings.messages.updateFailed'));
    }
  }, [updatePaymentStatus, t]);

  const handleCancelBooking = useCallback(async (booking, reason) => {
    try {
      setIsUpdating(true);
      setUpdateMessage('Please wait while cancelling booking...');

      const result = await cancelBooking(booking.eventId, booking.id, reason);

      if (result.success) {
        setUpdateMessage('Booking cancelled successfully!');
        // Brief delay to show success message
        setTimeout(() => {
          setIsUpdating(false);
          setUpdateMessage('');
          Alert.alert(t('common.success'), t('bookings.messages.bookingCancelled'));
        }, 1000);
      } else {
        setIsUpdating(false);
        setUpdateMessage('');
        Alert.alert(t('common.error'), result.message || t('bookings.messages.cancelFailed'));
      }
    } catch (error) {
      setIsUpdating(false);
      setUpdateMessage('');
      Alert.alert(t('common.error'), t('bookings.messages.cancelFailed'));
    }
  }, [cancelBooking, t]);

  // View details handler
  const handleViewDetails = useCallback((booking) => {
    navigation.navigate('EventDetails', {
      event: {
        eventId: booking.eventId,
        title: booking.eventName || booking.eventTitle,
        date: booking.eventDate,
        time: booking.eventTime,
        location: booking.eventAddress || booking.eventLocation,
        imageUrl: booking.eventImage
      }
    });
  }, [navigation]);

  // Handle expand/collapse toggle
  const handleToggleExpand = useCallback((bookingId) => {
    setExpandedCardId(prev => prev === bookingId ? null : bookingId);
  }, []);

  // Handle filtering by status
  const handleFilterByStatus = useCallback(async (status) => {
    try {
      setIsFiltering(true);
      setFilterMessage(t(`common.filtering${status.charAt(0).toUpperCase() + status.slice(1)}Bookings`));

      // Update filters in the hook
      updateFilters({ status });

      // Set sort to latest when filtering
      updateSortBy('latest');

      // Simulate a brief delay for better UX
      setTimeout(() => {
        setIsFiltering(false);
        setFilterMessage('');
      }, 800);
    } catch (error) {
      setIsFiltering(false);
      setFilterMessage('');
      console.error('Filter error:', error);
    }
  }, [updateFilters, updateSortBy]);

  // Handle showing all bookings
  const handleShowAll = useCallback(async () => {
    try {
      setIsFiltering(true);
      setFilterMessage(t('common.loadingAllBookings'));

      // Clear filters to show all bookings
      clearFilters();

      // Set sort to latest when showing all
      updateSortBy('latest');

      // Simulate a brief delay for better UX
      setTimeout(() => {
        setIsFiltering(false);
        setFilterMessage('');
      }, 800);
    } catch (error) {
      setIsFiltering(false);
      setFilterMessage('');
      console.error('Show all error:', error);
    }
  }, [clearFilters, updateSortBy]);

  // Render functions
  const renderBookingItem = useCallback(({ item }) => (
    <BookingCard
      booking={item}
      onPress={() => handleBookingPress(item)}
      onStatusUpdate={(status) => handleStatusUpdate(item, status)}
      onPaymentUpdate={(status) => handlePaymentUpdate(item, status)}
      onCancel={(reason) => handleCancelBooking(item, reason)}
      onViewDetails={handleViewDetails}
      isUserView={!user?.isAdmin}
      isExpanded={expandedCardId === item.id}
      onToggleExpand={handleToggleExpand}
    />
  ), [handleBookingPress, handleStatusUpdate, handlePaymentUpdate, handleCancelBooking, handleViewDetails, user?.isAdmin, expandedCardId, handleToggleExpand]);

  const keyExtractor = useCallback((item, index) =>
    `${item.eventId}-${item.id || index}`, []);

  const renderHeader = useCallback(() => (
    <View>
      {/* Empty header - statistics moved outside */}
    </View>
  ), []);

  // Render empty state
  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Image source={images.noEvents} style={styles.emptyStateImage} />
      <Text style={styles.emptyStateTitle}>No Bookings Found</Text>
      <Text style={styles.emptyStateText}>
        There are no event bookings to display at the moment.
      </Text>
    </View>
  );

  // Loading state with full-length image background
  if (loading && !refreshing) {
    return (
      <View style={styles.loadingScreenContainer}>
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
        <ImageBackground
          source={images.kidsplay}
          style={styles.loadingImageBackground}
          resizeMode="cover"
        >
          <View style={styles.loadingOverlay} />
          <View style={styles.loadingContent}>
            <ActivityIndicator size="large" color={COLORS.white} />
            <Text style={styles.loadingText}>{t('common.fetchingBookedEvents')}</Text>
          </View>
        </ImageBackground>
      </View>
    );
  }

  // Filtering state with full-length image background
  if (isFiltering) {
    return (
      <View style={styles.loadingScreenContainer}>
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
        <ImageBackground
          source={images.kidsplay}
          style={styles.loadingImageBackground}
          resizeMode="cover"
        >
          <View style={styles.loadingOverlay} />
          <View style={styles.loadingContent}>
            <ActivityIndicator size="large" color={COLORS.white} />
            <Text style={styles.loadingText}>{filterMessage}</Text>
          </View>
        </ImageBackground>
      </View>
    );
  }

  // Error state
  if (error && !refreshing) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={refresh}>
            <Text style={styles.retryButtonText}>{t('bookings.retry')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const sortEvent = async (type) => {
    setIsFiltering(true);
    await updateSortBy(type)
    setIsFiltering(false);
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      {/* Floating Language Switcher */}
      <FloatingLanguageSwitcher />

      {/* Loading Overlay */}
      <LoadingOverlay
        visible={isUpdating}
        message={updateMessage || t('common.pleaseWait')}
        subMessage={t('common.operationInProgress')}
      />

      {/* Modern Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'column' }}>
              <Text style={styles.headerTitle}>
                {user?.isAdmin ? t('bookings.title') : t('bookings.myBookings')}
              </Text>
              <Text style={styles.headerSubtitle}>
                {user?.isAdmin ? t('bookings.subtitle') : t('bookings.myBookingsSubtitle')}
              </Text>
            </View>
            {/* <View style={[{ marginLeft: 'auto' }]}>
              <Text style={{
                fontSize: FONT_SIZES.lg,
                color: COLORS.white,
              }}>
                {totalBookings}
                {hasFiltersApplied ? 
              t('bookings.filters.showingResults', { count: totalBookings, total: totalAllBookings }) :
              t('bookings.filters.showingAll', { count: totalBookings })
            }
              </Text>
            </View> */}

          </View>
        </View>
        {/* <TouchableOpacity
          style={styles.refreshButton}
          onPress={refresh}
          disabled={refreshing}
          activeOpacity={0.7}
        >
          <View style={styles.refreshButtonInner}>
            <Image 
              source={images.refresh || images.search} 
              style={[styles.refreshIcon, refreshing && styles.refreshIconRotating]} 
            />
          </View>
        </TouchableOpacity> */}
      </View>

      {/* Sort Filter Section - Above Overview */}
      <View style={styles.sortFilterContainer}>
        <View style={styles.sortFilterRow}>
          <Text style={styles.sortFilterLabel}>Sort by :</Text>
          <View style={styles.sortFilterButtons}>
            <TouchableOpacity
              style={[styles.sortFilterButton, sortBy === 'latest' && styles.sortFilterButtonActive]}
              onPress={() => sortEvent('latest')}
            >
              <Text style={[styles.sortFilterButtonText, sortBy === 'latest' && styles.sortFilterButtonTextActive]}>
                {t('common.latest')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.sortFilterButton, sortBy === 'oldest' && styles.sortFilterButtonActive]}
              onPress={() => sortEvent('oldest')}
            >
              <Text style={[styles.sortFilterButtonText, sortBy === 'oldest' && styles.sortFilterButtonTextActive]}>
                {t('common.oldest')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Statistics Card - Below Sort */}
      {statistics && (
        <StatisticsCard
          statistics={statistics}
          t={t}
          onFilterByStatus={handleFilterByStatus}
          onShowAll={handleShowAll}
        />
      )}

      {/* Content - Only the list scrolls */}
      <FlatList
        data={bookings}
        renderItem={renderBookingItem}
        keyExtractor={keyExtractor}
        ListEmptyComponent={isEmpty ? (
          <View style={styles.emptyState}>
            <Image source={images.noEvents} style={styles.emptyStateImage} />
            <Text style={styles.emptyStateTitle}>{t('bookings.noBookingsTitle')}</Text>
            <Text style={styles.emptyStateText}>
              {hasFiltersApplied
                ? t('bookings.noBookingsFiltered')
                : t('bookings.noBookingsMessage')
              }
            </Text>
            {hasFiltersApplied && (
              <TouchableOpacity style={styles.emptyStateButton} onPress={clearFilters}>
                <Text style={styles.emptyStateButtonText}>{t('bookings.clearFilters')}</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : null}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContainer}
        style={styles.flatListContainer}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: Platform.OS === 'ios' ? 60 : (StatusBar.currentHeight || 24) + 20,
    paddingBottom: SPACING.lg,
    backgroundColor: COLORS.primary,
    borderBottomLeftRadius: BORDER_RADIUS.xl || 24,
    borderBottomRightRadius: BORDER_RADIUS.xl || 24,
    ...SHADOWS.large,
    elevation: 8,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Poppins-Bold',
    color: COLORS.white,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.white,
    fontFamily: 'Poppins-Medium',
  },
  refreshButton: {
    padding: 0,
  },
  refreshButtonInner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.small,
  },
  refreshIcon: {
    width: 24,
    height: 24,
    tintColor: COLORS.primary,
  },
  refreshIconRotating: {
    opacity: 0.6,
  },
  searchContainer: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background || '#F8F9FA',
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.md,
    height: 48,
  },
  searchIcon: {
    width: 20,
    height: 20,
    tintColor: COLORS.textSecondary,
    marginRight: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    paddingVertical: 0,
  },
  clearButton: {
    padding: SPACING.xs,
  },
  clearIcon: {
    width: 16,
    height: 16,
    tintColor: COLORS.textSecondary,
  },
  // Statistics Card Styles
  statisticsCard: {
    backgroundColor: COLORS.white,
    marginHorizontal: SPACING.lg,
    marginVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    ...SHADOWS.medium,
  },
  // FlatList Container
  flatListContainer: {
    flex: 1,
  },
  statisticsTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Poppins-Bold',
    color: COLORS.text,
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  statisticsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: SPACING.md,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Poppins-Bold',
    color: COLORS.text,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontFamily: 'Poppins-Medium',
  },
  revenueContainer: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.md,
    alignItems: 'center',
  },
  revenueText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    fontFamily: 'Poppins-Medium',
  },
  revenueAmount: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Poppins-Bold',
    color: COLORS.success || '#4CAF50',
  },
  // Filter Row Styles
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  resultInfo: {
    flex: 1,
  },
  resultCount: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.white,
    fontFamily: 'Poppins-Medium',
  },
  clearFiltersButton: {
    backgroundColor: COLORS.error || '#F44336',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.sm,
  },
  clearFiltersText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Poppins-SemiBold',
  },
  // Sort Filter Styles
  sortFilterContainer: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border || '#E5E5EA',
  },
  sortFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sortFilterLabel: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-Medium',
    color: COLORS.text,
    marginRight: SPACING.md,
  },
  sortFilterButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    flex: 1,
  },
  sortFilterButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginRight: SPACING.sm,
    marginBottom: SPACING.xs,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.lightGray || '#F2F2F7',
    borderWidth: 1,
    borderColor: COLORS.border || '#E5E5EA',
  },
  sortFilterButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  sortFilterButtonText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Poppins-Regular',
    color: COLORS.textSecondary,
  },
  sortFilterButtonTextActive: {
    color: COLORS.white,
    fontFamily: 'Poppins-Medium',
  },
  // Error State Styles
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  errorText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.error || '#F44336',
    textAlign: 'center',
    marginBottom: SPACING.lg,
    lineHeight: 22,
  },
  retryButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
  },
  retryButtonText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-SemiBold',
  },
  // Empty State Styles
  emptyStateButton: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginTop: SPACING.lg,
  },
  emptyStateButtonText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-SemiBold',
  },
  // Loading Screen with Image Background
  loadingScreenContainer: {
    flex: 1,
  },
  loadingImageBackground: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  loadingContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  loadingText: {
    marginTop: SPACING.lg,
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Poppins-Medium',
    color: COLORS.white,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  listContainer: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xl,
  },
  bookingCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    padding: SPACING.lg,
    ...SHADOWS.medium,
  },
  bookingHeader: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
  },
  eventInfo: {
    flex: 1,
    marginRight: SPACING.md,
  },
  eventTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Poppins-Bold',
    color: COLORS.text,
    marginBottom: 4,
  },
  eventDate: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontFamily: 'Poppins-SemiBold',
    marginBottom: SPACING.xs,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationIcon: {
    width: 14,
    height: 14,
    tintColor: COLORS.textSecondary,
    marginRight: 4,
  },
  locationText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    flex: 1,
  },
  eventImage: {
    width: 60,
    height: 60,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.background || '#F8F9FA',
  },
  bookingDetails: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.md,
  },
  userInfo: {
    marginBottom: SPACING.md,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  userIcon: {
    width: 16,
    height: 16,
    tintColor: COLORS.textSecondary,
    marginRight: SPACING.sm,
  },
  userName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-SemiBold',
    color: COLORS.text,
    flex: 1,
  },
  userEmail: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    flex: 1,
  },
  userPhone: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    flex: 1,
  },
  bookingMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  statusText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Poppins-Bold',
    color: COLORS.white,
  },
  bookingDate: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    fontFamily: 'Poppins-Medium',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.xxl,
  },
  emptyStateImage: {
    width: 120,
    height: 120,
    tintColor: COLORS.textSecondary,
    opacity: 0.5,
    marginBottom: SPACING.lg,
  },
  emptyStateTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Poppins-Bold',
    color: COLORS.text,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  emptyStateText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
});

export default BookingEventsScreen;
