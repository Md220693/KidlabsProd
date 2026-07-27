import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Image,
  Dimensions,
  StatusBar,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { COLORS, SPACING, FONT_SIZES, BORDER_RADIUS } from '../constants/theme';
import { images } from '../assets';

const { width, height } = Dimensions.get('window');

// Responsive calculations
const isTablet = width >= 768;
const isSmallScreen = height < 700;
const isLargeScreen = height > 900;

const EventDetailModal = ({ 
  visible, 
  event, 
  onClose, 
  translate 
}) => {
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState(false);

  // Memoized event data
  const eventData = useMemo(() => {
    if (!event) return null;
    
    return {
      title: event.name || event.title || 'Untitled Event',
      date: event.date || 'Date TBD',
      time: event.time || 'Time TBD',
      location: event.location || event.city || 'Location TBD',
      description: event.description || '',
      price: event.price === 0 || event.price === '0' || event.price === 'Gratuito' ? 'Free' : event.price,
      ageGroup: event.ageGroup || (event.minAge && event.maxAge ? `${event.minAge}-${event.maxAge} years` : 'All ages'),
      category: event.type || event.category || 'Event',
      images: event.images || event.imageUrls || [],
      contact: event.contact || event.phone || '',
    };
  }, [event]);

  // Handle image loading
  const handleImageLoadStart = useCallback(() => {
    setImageLoading(true);
    setImageError(false);
  }, []);

  const handleImageLoad = useCallback(() => {
    setImageLoading(false);
    setImageError(false);
  }, []);

  const handleImageError = useCallback(() => {
    setImageLoading(false);
    setImageError(true);
  }, []);

  // Get image source
  const getImageSource = useCallback((imageUrl, isLocal = false) => {
    if (isLocal) {
      return imageUrl;
    }
    return { uri: imageUrl };
  }, []);

  // Format event date
  const formatEventDate = useCallback((dateString) => {
    if (!dateString) return 'Date TBD';
    
    try {
      const date = new Date(dateString);
      const options = { 
        weekday: 'long', 
        day: 'numeric', 
        month: 'long' 
      };
      return date.toLocaleDateString('en-US', options);
    } catch (error) {
      return dateString;
    }
  }, []);

  if (!visible || !eventData) return null;

  const mainImage = eventData.images.length > 0 ? eventData.images[0] : null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      <SafeAreaView style={styles.container}>
        {/* Header with close button */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView 
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Main Image */}
          {mainImage && (
            <View style={styles.imageContainer}>
              <Image
                source={getImageSource(mainImage.url, false)}
                style={styles.mainImage}
                onLoadStart={handleImageLoadStart}
                onLoad={handleImageLoad}
                onError={handleImageError}
                resizeMode="cover"
              />
              
              {imageLoading && (
                <View style={styles.imageLoadingOverlay}>
                  <ActivityIndicator size="large" color={COLORS.white} />
                </View>
              )}
              
              {imageError && (
                <View style={styles.imageErrorOverlay}>
                  <Text style={styles.imageErrorText}>Failed to load image</Text>
                </View>
              )}
            </View>
          )}

          {/* Event Content */}
          <View style={styles.contentContainer}>
            {/* Event Title */}
            <Text style={styles.eventTitle}>
              {eventData.title}
            </Text>

            {/* Date and Time */}
            <View style={styles.dateTimeContainer}>
              <Text style={styles.dateText}>
                {formatEventDate(eventData.date)}
              </Text>
              <Text style={styles.timeText}>
                {eventData.time}
              </Text>
            </View>

            {/* Location */}
            <View style={styles.locationContainer}>
              <Text style={styles.locationLabel}>📍 Location:</Text>
              <Text style={styles.locationText}>{eventData.location}</Text>
            </View>

            {/* Age Group and Price */}
            <View style={styles.metaContainer}>
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>Age Group:</Text>
                <Text style={styles.metaValue}>{eventData.ageGroup}</Text>
              </View>
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>Price:</Text>
                <Text style={[styles.metaValue, eventData.price === 'Free' && styles.freePrice]}>
                  {eventData.price === 'Free' ? 'Free' : `€${eventData.price}`}
                </Text>
              </View>
            </View>

            {/* Description */}
            {eventData.description && (
              <View style={styles.descriptionContainer}>
                <Text style={styles.descriptionTitle}>About this event:</Text>
                <Text style={styles.descriptionText}>
                  {eventData.description}
                </Text>
              </View>
            )}

            {/* Contact Information */}
            {eventData.contact && (
              <View style={styles.contactContainer}>
                <Text style={styles.contactTitle}>Contact Information:</Text>
                <Text style={styles.contactText}>
                  📞 {eventData.contact}
                </Text>
              </View>
            )}

            {/* Additional Images */}
            {eventData.images.length > 1 && (
              <View style={styles.additionalImagesContainer}>
                <Text style={styles.additionalImagesTitle}>More Images:</Text>
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false}
                  style={styles.additionalImagesScroll}
                >
                  {eventData.images.slice(1).map((image, index) => (
                    <Image
                      key={index}
                      source={getImageSource(image.url, false)}
                      style={styles.additionalImage}
                      resizeMode="cover"
                    />
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.lightGray,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.lightGray,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 18,
    color: COLORS.textPrimary,
    fontWeight: 'bold',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: SPACING.xl,
  },
  imageContainer: {
    width: '100%',
    height: isSmallScreen ? height * 0.3 : isTablet ? height * 0.4 : height * 0.35,
    position: 'relative',
  },
  mainImage: {
    width: '100%',
    height: '100%',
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
  imageErrorOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.lightGray,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageErrorText: {
    color: COLORS.textSecondary,
    fontSize: FONT_SIZES.md,
  },
  contentContainer: {
    padding: SPACING.lg,
  },
  eventTitle: {
    fontSize: isSmallScreen ? 24 : isTablet ? 32 : 28,
    fontFamily: 'Poppins-Bold',
    color: COLORS.textPrimary,
    lineHeight: isSmallScreen ? 30 : isTablet ? 40 : 35,
    marginBottom: SPACING.md,
  },
  dateTimeContainer: {
    marginBottom: SPACING.md,
  },
  dateText: {
    fontSize: isSmallScreen ? 18 : isTablet ? 22 : 20,
    fontFamily: 'Poppins-Medium',
    color: COLORS.primary,
    marginBottom: SPACING.xs,
  },
  timeText: {
    fontSize: isSmallScreen ? 16 : isTablet ? 18 : 17,
    fontFamily: 'Poppins-Regular',
    color: COLORS.textSecondary,
  },
  locationContainer: {
    marginBottom: SPACING.md,
  },
  locationLabel: {
    fontSize: isSmallScreen ? 14 : 16,
    fontFamily: 'Poppins-Medium',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  locationText: {
    fontSize: isSmallScreen ? 16 : isTablet ? 18 : 17,
    fontFamily: 'Poppins-Regular',
    color: COLORS.textSecondary,
  },
  metaContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.lightGray,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
  },
  metaItem: {
    flex: 1,
    alignItems: 'center',
  },
  metaLabel: {
    fontSize: isSmallScreen ? 12 : 14,
    fontFamily: 'Poppins-Medium',
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  metaValue: {
    fontSize: isSmallScreen ? 16 : isTablet ? 18 : 17,
    fontFamily: 'Poppins-Bold',
    color: COLORS.textPrimary,
  },
  freePrice: {
    color: COLORS.success,
  },
  descriptionContainer: {
    marginBottom: SPACING.lg,
  },
  descriptionTitle: {
    fontSize: isSmallScreen ? 16 : isTablet ? 18 : 17,
    fontFamily: 'Poppins-Bold',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  descriptionText: {
    fontSize: isSmallScreen ? 14 : isTablet ? 16 : 15,
    fontFamily: 'Poppins-Regular',
    color: COLORS.textSecondary,
    lineHeight: isSmallScreen ? 20 : isTablet ? 24 : 22,
  },
  contactContainer: {
    marginBottom: SPACING.lg,
    padding: SPACING.md,
    backgroundColor: COLORS.lightGray,
    borderRadius: BORDER_RADIUS.md,
  },
  contactTitle: {
    fontSize: isSmallScreen ? 14 : 16,
    fontFamily: 'Poppins-Bold',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  contactText: {
    fontSize: isSmallScreen ? 14 : isTablet ? 16 : 15,
    fontFamily: 'Poppins-Regular',
    color: COLORS.textSecondary,
  },
  additionalImagesContainer: {
    marginTop: SPACING.md,
  },
  additionalImagesTitle: {
    fontSize: isSmallScreen ? 16 : isTablet ? 18 : 17,
    fontFamily: 'Poppins-Bold',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  additionalImagesScroll: {
    marginTop: SPACING.sm,
  },
  additionalImage: {
    width: 120,
    height: 120,
    borderRadius: BORDER_RADIUS.md,
    marginRight: SPACING.sm,
  },
});

export default EventDetailModal;
