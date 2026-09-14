import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
  FlatList,
  Dimensions,
  Modal,
  StatusBar,
  TouchableWithoutFeedback,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/MaterialIcons';
import EventService from '../services/EventService';
import {getEventPlaces} from '../utils/eventPlaces';
import { useAuth } from '../contexts/AuthContext';
import { canDeleteEvent } from '../constants/accessControl';

import { COLORS, FONTS, FONT_SIZES, SPACING, BORDER_RADIUS, SHADOWS } from '../constants/theme';
import { images } from '../assets';
import { isValidImageUrl, getImageSource } from '../utils/imageUtils';
import { htmlToText, stripHtml } from '../utils/textUtils';
const EventDetailsScreen = ({ navigation, route }) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { event } = route.params;
  console.log("event details", event)

  // State for bookings
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [bookingsError, setBookingsError] = useState(false);
  const [bookingCount, setBookingCount] = useState(0);

  // State for image loading
  const [imageLoading, setImageLoading] = useState(true);
  const [imageError, setImageError] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // State for full-screen image modal
  const [isImageModalVisible, setIsImageModalVisible] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  // Ref for modal image FlatList
  const modalImageListRef = useRef(null);

  // Get event ID from the event object
  const eventId = event.eventId || event.id;
  const places = getEventPlaces(bookings, event.capacity);

  // Get all available images from the event
  const getAllEventImages = () => {
    const imageFields = ['imageUrl', 'image', 'image_link1', 'image_link2', 'image_link3'];
    const validImages = [];

    for (const field of imageFields) {
      if (event[field] && isValidImageUrl(event[field])) {
        validImages.push(event[field]);
      }
    }
    return validImages;
  };

  const eventImages = getAllEventImages();
  const hasMultipleImages = eventImages.length > 1;

  // Debug logging
  console.log('Event image fields:', {
    imageUrl: event.imageUrl,
    image: event.image,
    image_link1: event.image_link1,
    image_link2: event.image_link2,
    image_link3: event.image_link3,
    allImages: eventImages,
    imageCount: eventImages.length
  });

  const handleBack = () => {
    navigation.goBack();
  };

  const handleShare = () => {
    // Share functionality would be implemented here
    console.log('Share event:', event.title);
  };

  const handleImagePress = (index) => {
    setSelectedImageIndex(index);
    setIsImageModalVisible(true);
  };

  const handleCloseImageModal = () => {
    setIsImageModalVisible(false);
  };

  const handleModalImageScroll = (event) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / Dimensions.get('window').width);
    setSelectedImageIndex(index);
  };

  // Scroll to selected image when modal opens
  useEffect(() => {
    if (isImageModalVisible && modalImageListRef.current && selectedImageIndex > 0) {
      setTimeout(() => {
        modalImageListRef.current?.scrollToIndex({
          index: selectedImageIndex,
          animated: false,
        });
      }, 100);
    }
  }, [isImageModalVisible, selectedImageIndex]);

  // Set up real-time listener for bookings
  useEffect(() => {
    if (!eventId) {
      console.warn('No event ID provided');
      setBookingsError(true);
      setLoadingBookings(false);
      return;
    }

    console.log('Setting up real-time bookings listener for event:', eventId);
    setLoadingBookings(true);
    setBookingsError(false);

    // Set up real-time listener for event bookings
    const unsubscribe = EventService.listenToEventBookings(
      eventId,
      (bookingsData) => {
        console.log(`Real-time bookings update: ${bookingsData.length} bookings`);
        setBookings(bookingsData);
        setBookingsError(false);
        setBookingCount(bookingsData.length);
        setLoadingBookings(false);
      },
      (error) => {
        console.error('Real-time bookings listener error:', error);
        setBookingsError(true);
        setLoadingBookings(false);
        setBookings([]);
        setBookingCount(0);
      },
      user,
      event,
    );

    // Cleanup listener on component unmount
    return unsubscribe;
  }, [eventId, user?.id, user?.organizerId, user?.role]);

  const handleModifyEvent = () => {
    // Navigate to edit event screen with complete field mapping
    console.log("event-->", JSON.stringify(event));

    // Create proper event data mapping using exact Firebase fields
    const eventForEdit = {
      id: eventId,
      // Required fields
      name: event.name || event.title || '',
      address: event.address || event.location || '',

      // Event details
      description: event.description || '',
      date: event.date || '',
      city: event.city || '',
      price: event.price ? event.price.toString().replace('€', '') : '',
      kidprice: event.kidprice || event.kidPrice || '',
      capacity: event.capacity ?? '',
      number: event.number || event.phone || '',
      type: event.type || event.category || 'Eventi',

      // Image fields (exact Firebase keys)
      image_link1: event.image_link1 || event.image || event.imageUrl || '',
      image_link2: event.image_link2 || '',
      image_link3: event.image_link3 || '',

      // Age restrictions
      maxAge: event.maxAge || '',
      minAge: event.minAge || '',

      // Rating and legacy fields
      rating: event.rating || 5,
      ageGroup: event.ageGroup || '',

      // Legacy compatibility
      imageUrl: event.image_link1 || event.image || event.imageUrl || '',
    };

    console.log("eventForEdit-->", JSON.stringify(eventForEdit));

    navigation.navigate('AddEvent', {
      event: eventForEdit,
      isEditing: true
    });
  };

  const handleDeleteEvent = () => {
    Alert.alert(
      'Delete Event',
      'Are you sure you want to delete this event?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const result = await EventService.deleteEvent(eventId, user, event);
              if (result.success) {
                Alert.alert('Success', 'Event deleted successfully', [
                  { text: 'OK', onPress: () => navigation.goBack() },
                ]);
              } else {
                Alert.alert('Error', result.message);
              }
            } catch (error) {
              console.error('Error deleting event:', error);
              Alert.alert('Error', 'Failed to delete event');
            }
          },
        },
      ]
    );
  };

  const handleDeleteBooking = (booking) => {
    Alert.alert(
      'Delete Booking',
      `Are you sure you want to delete the booking by ${booking.bookedBy}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await EventService.deleteBooking(eventId, booking.id, user);
              Alert.alert('Success', 'Booking deleted successfully');
            } catch (error) {
              console.error('Error deleting booking:', error);
              Alert.alert('Error', 'Failed to delete booking');
            }
          },
        },
      ]
    );
  };

  const handleUpdateBookingStatus = (booking, newStatus) => {
    Alert.alert(
      'Update Status',
      `Change booking status to ${newStatus}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Update',
          onPress: async () => {
            try {
              await EventService.updateBookingStatus(eventId, booking.id, newStatus, user);
              Alert.alert('Success', 'Booking status updated');
            } catch (error) {
              console.error('Error updating booking status:', error);
              Alert.alert('Error', 'Failed to update booking status');
            }
          },
        },
      ]
    );
  };

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'playgroup':
        return 'child-care';
      case 'workshop':
        return 'palette';
      case 'educational':
        return 'school';
      case 'party':
        return 'cake';
      default:
        return 'event';
    }
  };

  const getCategoryColor = (category) => {
    switch (category) {
      case 'playgroup':
        return COLORS.red;
      case 'workshop':
        return COLORS.orange;
      case 'educational':
        return COLORS.blue;
      case 'party':
        return COLORS.green;
      default:
        return COLORS.primary;
    }
  };

  const formatBookingDate = (timestamp) => {
    if (!timestamp) return 'Unknown date';

    try {
      const date = new Date(timestamp);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return 'Invalid date';
    }
  };

  const BookingCard = ({ booking }) => (
    <View style={styles.bookingCard}>
      <View style={styles.bookingHeader}>
        <View style={styles.bookingInfo}>
          <Text style={styles.bookingName}>{booking.bookedBy || 'Anonymous'}</Text>
          <Text style={styles.bookingDate}>
            Booked: {formatBookingDate(booking.bookedAt)}
          </Text>
        </View>
        <View style={styles.bookingActions}>
          <TouchableOpacity
            style={[styles.statusButton, styles.confirmButton]}
            onPress={() => handleUpdateBookingStatus(booking, 'confirmed')}
          >
            <Text style={styles.statusButtonText}>✓</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.statusButton, styles.cancelButton]}
            onPress={() => handleUpdateBookingStatus(booking, 'cancelled')}
          >
            <Text style={styles.statusButtonText}>✗</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.statusButton, styles.deleteButton]}
            onPress={() => handleDeleteBooking(booking)}
          >
            <Icon name="delete" size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>
      <View style={styles.bookingStatus}>
        <Text style={[
          styles.statusText,
          booking.status === 'confirmed' && styles.confirmedStatus,
          booking.status === 'cancelled' && styles.cancelledStatus,
          booking.status === 'pending' && styles.pendingStatus
        ]}>
          Status: {booking.status || 'pending'}
        </Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header Image Gallery */}
        <View style={styles.headerImageContainer}>
          {eventImages.length > 0 ? (
            <>
              <FlatList
                data={eventImages}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(event) => {
                  const index = Math.round(event.nativeEvent.contentOffset.x / Dimensions.get('window').width);
                  setCurrentImageIndex(index);
                }}
                renderItem={({ item, index }) => (
                  <TouchableOpacity
                    style={styles.imageSlide}
                    activeOpacity={0.9}
                    onPress={() => handleImagePress(index)}
                  >
                    <Image
                      source={getImageSource(item, false)}
                      style={styles.headerImage}
                      onLoadStart={() => {
                        if (index === 0) {
                          setImageLoading(true);
                          setImageError(false);
                        }
                      }}
                      onError={(error) => {
                        console.log('Image load error:', error.nativeEvent.error);
                        if (index === 0) {
                          setImageLoading(false);
                          setImageError(true);
                        }
                      }}
                      onLoad={() => {
                        console.log('Image loaded successfully');
                        if (index === 0) {
                          setImageLoading(false);
                          setImageError(false);
                        }
                      }}
                    />
                    {/* Zoom indicator */}
                    <View style={styles.imageZoomIndicator}>
                      <Icon name="zoom-in" size={24} color={COLORS.white} />
                    </View>
                  </TouchableOpacity>
                )}
                keyExtractor={(item, index) => `image-${index}`}
              />

              {/* Image Loading Overlay */}
              {imageLoading && currentImageIndex === 0 && (
                <View style={styles.imageLoadingOverlay}>
                  <ActivityIndicator size="large" color={COLORS.primary} />
                </View>
              )}

              {/* Image Error Overlay */}
              {imageError && currentImageIndex === 0 && (
                <View style={[styles.headerImagePlaceholder, { backgroundColor: getCategoryColor(event.category) }]}>
                  <Image source={images.event} style={{
                    width: 60,
                    height: 60,
                    tintColor: COLORS.white
                  }} />
                  <Text style={styles.imageErrorText}>Image failed to load</Text>
                </View>
              )}

              {/* Image Counter */}
              {hasMultipleImages && (
                <View style={styles.imageCounter}>
                  <Text style={styles.imageCounterText}>
                    {currentImageIndex + 1} / {eventImages.length}
                  </Text>
                </View>
              )}

              {/* Image Dots Indicator */}
              {hasMultipleImages && (
                <View style={styles.dotsContainer}>
                  {eventImages.map((_, index) => (
                    <View
                      key={index}
                      style={[
                        styles.dot,
                        index === currentImageIndex ? styles.activeDot : styles.inactiveDot
                      ]}
                    />
                  ))}
                </View>
              )}
            </>
          ) : (
            <View style={[styles.headerImagePlaceholder, { backgroundColor: getCategoryColor(event.category) }]}>
              <Image source={images.event} style={{
                width: 60,
                height: 60,
                tintColor: COLORS.white
              }} />
              <View style={styles.playgroundBadge}>
                <Text style={styles.playgroundYear}>{event.date}</Text>
              </View>
              {event.category === 'playgroup' && (
                <View style={styles.flagIcon}>
                  <Icon name="flag" size={30} color={COLORS.white} />
                </View>
              )}
            </View>
          )}

          {/* Header Buttons */}
          <View style={styles.headerButtons}>
            <TouchableOpacity style={styles.headerButton} onPress={handleBack}>
              <Image source={images.back} style={styles.headerButtonIcon} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerButton} onPress={handleShare}>
              <Image source={images.share} style={{
                width: 30,
                height: 30,
                tintColor: COLORS.primary,
                resizeMode: 'center',
                alignItems: 'center'
              }} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Content */}
        <View style={styles.content}>
          {/* Title */}
          <Text style={styles.eventTitle}>{event?.name?.toUpperCase()}</Text>

          {/* Event Details */}
          <View style={styles.detailsContainer}>
            {/* Date */}
            <View style={styles.detailRow}>
              <View style={styles.detailIcon}>
                {/* <Icon name="event" size={24} color={COLORS.primary} /> */}
                <Image source={images.bookedEvents} style={{
                  width: 30,
                  height: 30,
                  tintColor: COLORS.primary,
                }} />
              </View>
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>{t('eventDetails.date')}</Text>
                <Text style={styles.detailValue}>{event.date ? event.date : 'Every Day'}</Text>
              </View>
            </View>

            {/* Location */}
            <View style={styles.detailRow}>
              <View style={styles.detailIcon}>
                <Image source={images.location} style={styles.detailIconImage} />
              </View>
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>{t('eventDetails.location')}</Text>
                <Text style={styles.detailValue}>{event.address && `${event.address}, `}{event.city}</Text>
              </View>
            </View>

            {/* Age */}
            <View style={styles.detailRow}>
              <View style={styles.detailIcon}>
                <Image source={images.people} style={styles.detailIconImage} />
              </View>
              <View style={styles.detailContent}>
                {/* <Text style={styles.detailValue}>{event.ageGroup}</Text> */}
                <Text style={styles.detailLabel}>{t('eventDetails.age')}</Text>
                <Text style={styles.detailValue}>
                  {event?.minAge && event?.maxAge
                    ? `${event.minAge}-${event.maxAge} years`
                    : event?.minAge
                      ? `${event.minAge}+ years`
                      : event?.maxAge
                        ? `Up to ${event.maxAge} years`
                        : event?.ageGroup || 'All ages'
                  }
                </Text>
              </View>
            </View>
            {/* Type */}
            <View style={styles.detailRow}>
              <View style={styles.detailIcon}>
                <Image source={images.category} style={styles.detailIconImage} />
              </View>
              <View style={styles.detailContent}>
                {/* <Text style={styles.detailValue}>{event.ageGroup}</Text> */}
                <Text style={styles.detailLabel}>{t('eventDetails.type')}</Text>
                <Text style={styles.detailValue}>{`${event?.type}`}</Text>
              </View>
            </View>
          </View>

          {/* Cost */}
          <View style={styles.costContainer}>
            <Text style={[styles.costText, event.isFree && styles.freeText]}>
              {event.isFree ? t('eventDetails.free') : event.price === '9999' ? 'Free' : "€" + event.price}
            </Text>
            <Text style={styles.costLabel}>{t('eventDetails.cost')}</Text>
          </View>

          <View style={styles.detailsContainer}>
            {loadingBookings ? (
              <ActivityIndicator accessibilityLabel={t('eventDetails.loadingPlaces')} color={COLORS.primary} />
            ) : bookingsError ? (
              <Text style={styles.detailValue}>{t('eventDetails.placesUnavailable')}</Text>
            ) : (
              <>
                <Text style={styles.detailLabel}>{t('eventDetails.bookedPlaces')}</Text>
                <Text style={styles.detailValue}>{places.booked}</Text>
                <Text style={styles.detailLabel}>{t('eventDetails.availablePlaces')}</Text>
                <Text style={styles.detailValue}>
                  {places.available === null ? t('eventDetails.capacityNotSet') : places.available}
                </Text>
                <Text style={styles.detailLabel}>{t('eventDetails.placesHelp')}</Text>
              </>
            )}
          </View>

          {/* Description */}
          {event.description && (
            <View style={styles.descriptionContainer}>
              <Text style={styles.descriptionText}>{htmlToText(event.description)
                .trim()}</Text>
            </View>
          )}

          {/* Bookings Section */}
          {/* <View style={styles.bookingsSection}>
            <View style={styles.bookingsHeader}>
              <Text style={styles.bookingsTitle}>
                Bookings ({bookingCount})
              </Text>
              {loadingBookings && (
                <ActivityIndicator size="small" color={COLORS.primary} />
              )}
            </View>

            {loadingBookings ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>Loading bookings...</Text>
              </View>
            ) : bookings.length > 0 ? (
              <FlatList
                data={bookings}
                renderItem={({ item }) => <BookingCard booking={item} />}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                scrollEnabled={false}
                ItemSeparatorComponent={() => <View style={styles.bookingSeparator} />}
              />
            ) : (
              <View style={styles.noBookingsContainer}>
                <Image source={images.noEvents} style={{
                  width: 60,
                  height: 60,
                  tintColor: COLORS.primary,
                  resizeMode: 'center',
                  alignItems: 'center'
                }} />
                <Text style={styles.noBookingsText}>No bookings yet</Text>
                <Text style={styles.noBookingsSubtext}>
                  Bookings will appear here when people register for this event
                </Text>
              </View>
            )}
          </View> */}
        </View>
      </ScrollView>

      {/* Bottom Button */}
      <View style={styles.bottomContainer}>
        <View style={styles.bottomActions}>
          <TouchableOpacity style={[styles.actionButton, styles.modifyButton]} onPress={handleModifyEvent}>
            <Text style={styles.modifyButtonText}>{t('eventDetails.modify')}</Text>
          </TouchableOpacity>
          {canDeleteEvent(user) && (
            <TouchableOpacity style={[styles.actionButton, styles.deleteEventButton]} onPress={handleDeleteEvent}>
              <Text style={styles.deleteEventButtonText}>{t('eventDetails.delete')}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Full-Screen Image Modal */}
      <Modal
        visible={isImageModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={handleCloseImageModal}
        statusBarTranslucent={true}
      >
        <View style={styles.imageModalContainer}>
          <StatusBar barStyle="light-content" backgroundColor="rgba(0,0,0,0.95)" />

          {/* Close Button */}
          <TouchableOpacity
            style={styles.imageModalCloseButton}
            onPress={handleCloseImageModal}
            activeOpacity={0.8}
          >
            <Icon name="close" size={32} color={COLORS.white} />
          </TouchableOpacity>

          {/* Swipeable Full-Screen Images */}
          {eventImages.length > 0 && (
            <View style={styles.imageModalContent}>
              <FlatList
                ref={modalImageListRef}
                data={eventImages}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={handleModalImageScroll}
                initialScrollIndex={selectedImageIndex}
                getItemLayout={(data, index) => ({
                  length: Dimensions.get('window').width,
                  offset: Dimensions.get('window').width * index,
                  index,
                })}
                renderItem={({ item }) => (
                  <TouchableWithoutFeedback>
                    <View style={styles.modalImageSlide}>
                      <Image
                        source={getImageSource(item, false)}
                        style={styles.imageModalImage}
                        resizeMode="contain"
                      />
                    </View>
                  </TouchableWithoutFeedback>
                )}
                keyExtractor={(item, index) => `modal-image-${index}`}
              />

              {/* Image Info Overlay */}
              <View style={styles.imageModalInfo}>
                <Text style={styles.imageModalTitle} numberOfLines={1}>
                  {event?.name?.toUpperCase()}
                </Text>
                {!hasMultipleImages &&
                  <TouchableOpacity onPress={handleCloseImageModal}>
                    <Image source={images.remove} style={{
                      width: 30,
                      height: 30,
                      tintColor: COLORS.white
                    }} />
                  </TouchableOpacity>
                }
                {hasMultipleImages && (
                  <>
                    <Text style={styles.imageModalCounter}>
                      {selectedImageIndex + 1} / {eventImages.length}
                    </Text>
                    <TouchableOpacity onPress={handleCloseImageModal}>
                      <Image source={images.remove} style={{
                        width: 30,
                        height: 30,
                        tintColor: COLORS.white
                      }} />
                    </TouchableOpacity>
                  </>
                )}
              </View>
            </View>
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  scrollView: {
    flex: 1,
  },
  headerImageContainer: {
    height: 350,
    position: 'relative',
  },
  imageSlide: {
    width: Dimensions.get('window').width,
    height: 350,
  },
  headerImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  imageCounter: {
    position: 'absolute',
    top: 20,
    right: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.md,
  },
  imageCounterText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Poppins-SemiBold',
  },
  dotsContainer: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  activeDot: {
    backgroundColor: COLORS.white,
  },
  inactiveDot: {
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  imageLoadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageErrorText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.sm,
    fontFamily: "Poppins-Regular",
    marginTop: SPACING.sm,
    textAlign: 'center',
  },
  headerImagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  categoryIconContainer: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -30 }, { translateY: -30 }],
  },
  playgroundBadge: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    elevation: 10
  },
  playgroundBadgeText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-Bold',
    color: COLORS.text,
  },
  playgroundYear: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "Poppins-Regular",
    color: COLORS.gray,
  },
  flagIcon: {
    position: 'absolute',
    top: 20,
    right: 20,
  },
  headerButtons: {
    position: 'absolute',
    top: 50,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.small,
  },
  headerButtonIcon: {
    width: 30,
    height: 30,
    tintColor: COLORS.primary,
  },
  content: {
    padding: SPACING.lg,
  },
  eventTitle: {
    fontSize: FONT_SIZES.xxl,
    fontFamily: 'Poppins-Bold',
    color: COLORS.text,
    marginBottom: SPACING.xl,
    textAlign: 'left',
  },
  detailsContainer: {
    marginBottom: SPACING.xl,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.lg,
  },
  detailIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
    elevation: 10
  },
  detailIconImage: {
    width: 24,
    height: 24,
    tintColor: COLORS.primary,
  },
  detailContent: {
    flex: 1,
    justifyContent: 'center',
  },
  detailLabel: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.primary,
    fontFamily: 'Poppins-SemiBold',
    marginBottom: SPACING.xs,
  },
  detailValue: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontFamily: 'Poppins-SemiBold',
  },
  detailSubValue: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray,
    marginTop: SPACING.xs,
  },
  costContainer: {
    alignItems: 'flex-start',
    marginBottom: SPACING.xl,
  },
  costText: {
    fontSize: FONT_SIZES.xxxl,
    fontFamily: 'Poppins-Bold',
    color: COLORS.text,
  },
  freeText: {
    color: COLORS.primary,
  },
  costLabel: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.gray,
    marginTop: SPACING.xs,
  },
  descriptionContainer: {
    marginBottom: SPACING.xl,
  },
  descriptionText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    lineHeight: 24,
  },
  bookingsSection: {
    marginTop: SPACING.xl,
  },
  bookingsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  bookingsTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Poppins-Bold',
    color: COLORS.text,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
  },
  loadingText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.gray,
    marginTop: SPACING.sm,
  },
  bookingCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.small,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  bookingInfo: {
    flex: 1,
  },
  bookingName: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-SemiBold',
    color: COLORS.text,
  },
  bookingDate: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray,
    marginTop: SPACING.xs,
  },
  bookingActions: {
    flexDirection: 'row',
    gap: SPACING.xs,
  },
  statusButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmButton: {
    backgroundColor: '#27AE60',
  },
  cancelButton: {
    backgroundColor: '#E74C3C',
  },
  deleteButton: {
    backgroundColor: '#95A5A6',
  },
  statusButtonText: {
    color: '#FFFFFF',
    fontFamily: 'Poppins-Bold',
    fontSize: FONT_SIZES.md,
  },
  bookingStatus: {
    marginTop: SPACING.xs,
  },
  statusText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Poppins-Medium',
  },
  confirmedStatus: {
    color: '#27AE60',
  },
  cancelledStatus: {
    color: '#E74C3C',
  },
  pendingStatus: {
    color: '#F39C12',
  },
  bookingSeparator: {
    height: SPACING.sm,
  },
  noBookingsContainer: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
  },
  noBookingsText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Poppins-SemiBold',
    color: COLORS.gray,
    marginTop: SPACING.md,
  },
  noBookingsSubtext: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.gray,
    textAlign: 'center',
    marginTop: SPACING.xs,
    paddingHorizontal: SPACING.lg,
  },
  bottomContainer: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  bottomActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    flex: 1,
  },
  modifyButton: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.xl,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    ...SHADOWS.medium,
  },
  modifyButtonText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Poppins-Bold',
    color: COLORS.white,
  },
  deleteEventButton: {
    marginLeft: SPACING.md,
    backgroundColor: '#E74C3C',
    borderRadius: BORDER_RADIUS.xl,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    ...SHADOWS.medium,
  },
  deleteEventButtonText: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Poppins-Bold',
    color: COLORS.white,
  },
  navArrow: {
    position: 'absolute',
    top: '50%',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    transform: [{ translateY: -20 }],
  },
  leftArrow: {
    left: 20,
  },
  rightArrow: {
    right: 20,
    transform: [{ translateY: -20 }, { scaleX: -1 }],
  },
  arrowIcon: {
    width: 20,
    height: 20,
    tintColor: COLORS.white,
  },

  // Image Zoom Indicator
  imageZoomIndicator: {
    position: 'absolute',
    top: SPACING.md,
    right: SPACING.md,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: BORDER_RADIUS.sm,
    padding: SPACING.sm,
    zIndex: 1,
  },

  // Full-Screen Image Modal Styles
  imageModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageModalCloseButton: {
    position: 'absolute',
    top: 50,
    right: SPACING.lg,
    zIndex: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 20,
    padding: SPACING.xs,
  },
  imageModalContent: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalImageSlide: {
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageModalImage: {
    width: Dimensions.get('window').width,
    height: Dimensions.get('window').height * 0.8,
  },
  imageModalInfo: {
    position: 'absolute',
    bottom: 60,
    left: SPACING.xl,
    right: SPACING.xl,
    alignItems: 'center',
  },
  imageModalTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Poppins-Bold',
    color: COLORS.white,
    textAlign: 'center',
    marginBottom: SPACING.xs,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  imageModalCounter: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-SemiBold',
    color: COLORS.white,
    textAlign: 'center',
    marginBottom: SPACING.xs,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  imageModalSubtitle: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Poppins-Regular',
    color: COLORS.white,
    textAlign: 'center',
    opacity: 0.7,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  imageModalSwipeHint: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Poppins-Regular',
    color: COLORS.white,
    textAlign: 'center',
    opacity: 0.6,
    marginTop: SPACING.xs,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
});

export default EventDetailsScreen;
