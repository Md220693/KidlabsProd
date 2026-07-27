import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  Dimensions,
  Platform,
  Animated,
  PanResponder,
  Modal,
  StatusBar,
  TouchableWithoutFeedback,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { images } from '../assets';
import { COLORS, FONTS, FONT_SIZES, SPACING, BORDER_RADIUS, SHADOWS } from '../constants/theme';
import { isValidImageUrl, getImageSource, logImageDebug } from '../utils/imageUtils';
import { htmlToText, stripHtml } from '../utils/textUtils';

const { width, height } = Dimensions.get('window');
const CARD_WIDTH = width - (SPACING.lg * 2);
const IMAGE_HEIGHT = 220;

// Dynamic card dimensions based on screen resolution
const isSmallScreen = height < 700;
const isMediumScreen = height >= 700 && height < 900;
const isLargeScreen = height >= 900;

// Dynamic card height calculation (slightly reduced and responsive)
const CARD_HEIGHT = isSmallScreen ? height * 0.16 : isMediumScreen ? height * 0.14 : height * 0.13;
const IMAGE_WIDTH = CARD_HEIGHT * 0.85; // Image width proportional to card height

const EventCard = ({ event, onPress, onEdit, onDelete, translate }) => {
  // Image slider state
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [imageLoadingStates, setImageLoadingStates] = useState({});
  const [imageErrorStates, setImageErrorStates] = useState({});
  
  // Image modal state
  const [isImageModalVisible, setIsImageModalVisible] = useState(false);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const swipeAnim = useRef(new Animated.Value(0)).current;

  // Real-time data state
  const [eventData, setEventData] = useState(event);
  const [lastUpdated, setLastUpdated] = useState(Date.now());

  // Optimized event data comparison to prevent expensive JSON.stringify
  const eventDataChanged = useMemo(() => {
    if (!event || !eventData) return false;

    // Compare only essential fields instead of full objects
    const essentialFields = ['id', 'name', 'title', 'imageUrl', 'image', 'lastUpdated', 'price'];
    return essentialFields.some(field => event[field] !== eventData[field]);
  }, [event, eventData]);

  // Update event data when prop changes (real-time updates)
  useEffect(() => {
    if (event && eventDataChanged) {
      setEventData(event);
      setLastUpdated(Date.now());

      // Animate card update
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 0.7,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [event, eventDataChanged]);

  // Initialize fade animation
  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, []);

  // Memoized function to get all available images from event
  const eventImages = useMemo(() => {
    const imagesList = [];

    // Check for different image properties with controlled cache busting
    const imageFields = ['imageUrl', 'image', 'image_link1', 'image_link2', 'image_link3'];

    imageFields.forEach(field => {
      if (eventData[field]) {
        let imageUrl = eventData[field];

        // Only add cache busting when actually needed (not on every render)
        if (isValidImageUrl(imageUrl)) {
          imagesList.push({
            url: imageUrl,
            original: eventData[field],
            field: field
          });
        }
      }
    });

    return imagesList;
  }, [eventData.imageUrl, eventData.image, eventData.image_link1, eventData.image_link2, eventData.image_link3]);

  const hasMultipleImages = eventImages.length > 1;
  const currentImage = eventImages[currentImageIndex];

  // Cleanup timeout reference
  const timeoutRef = useRef(null);

  // Handle image loading states with useCallback to prevent unnecessary re-renders
  const handleImageLoadStart = useCallback((imageUrl) => {
    setImageLoadingStates(prev => ({ ...prev, [imageUrl]: true }));
    logImageDebug(eventData.id, imageUrl, 'loading');
  }, [eventData.id]);

  const handleImageLoad = useCallback((imageUrl) => {
    setImageLoadingStates(prev => ({ ...prev, [imageUrl]: false }));
    setImageErrorStates(prev => ({ ...prev, [imageUrl]: false }));
    logImageDebug(eventData.id, imageUrl, 'success');
  }, [eventData.id]);

  const handleImageError = useCallback((imageUrl) => {
    setImageLoadingStates(prev => ({ ...prev, [imageUrl]: false }));
    setImageErrorStates(prev => ({ ...prev, [imageUrl]: true }));
    logImageDebug(eventData.id, imageUrl, 'error');

    // Auto-advance to next image if current one fails and there are multiple images
    if (hasMultipleImages && currentImageIndex < eventImages.length - 1) {
      // Clear any existing timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        setCurrentImageIndex(prev => prev + 1);
        timeoutRef.current = null;
      }, 1000);
    }
  }, [eventData.id, hasMultipleImages, currentImageIndex, eventImages.length]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  // Navigate to next image with useCallback optimization
  const nextImage = useCallback(() => {
    if (hasMultipleImages) {
      const nextIndex = (currentImageIndex + 1) % eventImages.length;
      setCurrentImageIndex(nextIndex);

      // Animate slide
      Animated.timing(slideAnim, {
        toValue: nextIndex * -CARD_WIDTH,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [hasMultipleImages, currentImageIndex, eventImages.length, slideAnim]);

  // Navigate to previous image with useCallback optimization
  const prevImage = useCallback(() => {
    if (hasMultipleImages) {
      const prevIndex = currentImageIndex === 0 ? eventImages.length - 1 : currentImageIndex - 1;
      setCurrentImageIndex(prevIndex);

      // Animate slide
      Animated.timing(slideAnim, {
        toValue: prevIndex * -CARD_WIDTH,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [hasMultipleImages, currentImageIndex, eventImages.length, slideAnim]);

  // Pan responder for swipe gestures
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        // Only respond to horizontal swipes and if there are multiple images
        return hasMultipleImages && Math.abs(gestureState.dx) > Math.abs(gestureState.dy) && Math.abs(gestureState.dx) > 10;
      },
      onPanResponderGrant: () => {
        // Set initial value for swipe animation
        swipeAnim.setOffset(swipeAnim._value);
        swipeAnim.setValue(0);
      },
      onPanResponderMove: (evt, gestureState) => {
        // Update swipe animation based on gesture with resistance
        const resistance = 0.6; // Add some resistance to make it feel more natural
        swipeAnim.setValue(gestureState.dx * resistance);
      },
      onPanResponderRelease: (evt, gestureState) => {
        swipeAnim.flattenOffset();

        const swipeThreshold = 50; // 50px threshold for better responsiveness
        const velocityThreshold = 0.5; // Consider velocity for quick swipes

        const shouldSwipeRight = gestureState.dx > swipeThreshold || gestureState.vx > velocityThreshold;
        const shouldSwipeLeft = gestureState.dx < -swipeThreshold || gestureState.vx < -velocityThreshold;

        if (shouldSwipeRight) {
          // Swipe right - go to previous image
          console.log('EventCard: Swiped right, going to previous image');
          prevImage();
        } else if (shouldSwipeLeft) {
          // Swipe left - go to next image
          console.log('EventCard: Swiped left, going to next image');
          nextImage();
        }

        // Reset swipe animation with spring for natural feel
        Animated.spring(swipeAnim, {
          toValue: 0,
          useNativeDriver: true,
          tension: 100,
          friction: 8,
        }).start();
      },
      onPanResponderTerminate: () => {
        // Reset animation if gesture is terminated
        Animated.spring(swipeAnim, {
          toValue: 0,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  // Memoized event display data to prevent unnecessary re-computations
  const eventTitle = useMemo(() => eventData.name || eventData.title || 'Untitled Event', [eventData.name, eventData.title]);
  const eventLocation = useMemo(() => eventData.city || eventData.location || 'Location TBD', [eventData.city, eventData.location]);
  
  // Format date with day of week (e.g., "Friday, 10 october")
  const eventDate = useMemo(() => {
    if (!eventData.date || eventData.date === 'Every Day') return 'Every Day';
    
    try {
      // Parse date from DD/MM/YYYY format
      const parts = eventData.date.split('/');
      if (parts.length === 3) {
        const day = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1;
        const year = parseInt(parts[2], 10);
        const dateObj = new Date(year, month, day);
        
        const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long' });
        const dayNum = dateObj.getDate();
        const monthName = dateObj.toLocaleDateString('en-US', { month: 'long' }).toLowerCase();
        
        return `${dayName}, ${dayNum} ${monthName}`;
      }
    } catch (e) {
      console.log('Date parse error:', e);
    }
    
    return eventData.date || 'Every Day';
  }, [eventData.date]);
  
  const eventPrice = useMemo(() => {
    const freeText = translate ? translate('common.free') : 'Free';
    if (eventData.isFree || eventData.price === 0 || eventData.price === '0' || eventData.price === '9999' || eventData.price === 'Gratuito') {
      return freeText;
    }
    if (eventData.price) {
      const priceNum = typeof eventData.price === 'string' ? eventData.price : eventData.price.toString();
      // Check if price already has € symbol
      if (priceNum.includes('€')) {
        return priceNum;
      }
      return `${priceNum}€`;
    }
    return freeText;
  }, [eventData.isFree, eventData.price, translate]);
  
  const eventCategory = useMemo(() => eventData.type || eventData.category || 'Event', [eventData.type, eventData.category]);
  
  const ageGroup = useMemo(() => {
    const yearsOldText = translate ? translate('ages.yearsOld') : 'YEARS OLD';
    const allAgesText = translate ? translate('ages.allAges') : 'ALL AGES';
    
    if (eventData.ageGroup) {
      // Format the age group text
      const age = eventData.ageGroup.toLowerCase();
      if (age.includes('year') || age.includes('anni')) {
        return eventData.ageGroup.toUpperCase();
      }
      return `${eventData.ageGroup} ${yearsOldText}`;
    }
    if (eventData.minAge && eventData.maxAge) {
      return `${eventData.minAge}-${eventData.maxAge} ${yearsOldText}`;
    }
    if (eventData.minAge) {
      return `${eventData.minAge}+ ${yearsOldText}`;
    }
    return allAgesText;
  }, [eventData.ageGroup, eventData.minAge, eventData.maxAge, translate]);

  // Memoized category color
  const categoryColor = useMemo(() => {
    const colors = {
      playgroup: '#FF6B6B',
      'open day': '#4ECDC4',
      workshop: '#45B7D1',
      party: '#96CEB4',
      educational: '#FFEAA7',
      default: '#DDA0DD'
    };
    return colors[eventCategory?.toLowerCase()] || colors.default;
  }, [eventCategory]);

  // Render image slider
  // const renderImageSlider = () => {
  //   if (eventImages.length === 0) {
  //     return (
  //       <View style={styles.imagePlaceholder}>
  //         <Icon name="image" size={48} color={COLORS.textSecondary} />
  //         <Text style={styles.noImageText}>No Image</Text>
  //       </View>
  //     );
  //   }

  //   return (
  //     <View style={styles.imageSliderContainer}>
  //       {/* Image Container - Only render current image */}
  //       <Animated.View
  //         style={[
  //           styles.imageContainer,
  //           {
  //             transform: [
  //               {
  //                 translateX: swipeAnim,
  //               },
  //             ],
  //           },
  //         ]}
  //         {...panResponder.panHandlers}
  //       >
  //         {currentImage && (
  //           <View style={styles.imageSlide}>
  //             <Image
  //               source={getImageSource(currentImage.url, false)}
  //               style={styles.eventImage}
  //               onLoadStart={() => handleImageLoadStart(currentImage.url)}
  //               onLoad={() => handleImageLoad(currentImage.url)}
  //               onError={() => handleImageError(currentImage.url)}
  //               resizeMode="cover"
  //             />
  //             {imageLoadingStates[currentImage.url] && (
  //               <View style={styles.imageLoadingOverlay}>
  //                 <ActivityIndicator size="small" color={COLORS.white} />
  //               </View>
  //             )}

  //             {imageErrorStates[currentImage.url] && (
  //               <View style={styles.imageErrorOverlay}>
  //                 <Icon name="broken-image" size={32} color={COLORS.white} />
  //                 <Text style={styles.imageErrorText}>Failed to load</Text>
  //               </View>
  //             )}
  //           </View>
  //         )}
  //       </Animated.View>

  //       {/* Swipe Hint for Multiple Images */}
  //       {hasMultipleImages && (
  //         <View style={styles.swipeHint}>
  //           <Text style={styles.swipeHintText}>← Swipe →</Text>
  //         </View>
  //       )}

  //       {/* Image Navigation (only show if multiple images) */}
  //       {hasMultipleImages && (
  //         <>
  //           {/* Navigation Arrows */}
  //           <TouchableOpacity style={styles.prevButton} onPress={prevImage}>
  //             {/* <Icon name="chevron-left" size={24} color={COLORS.white} /> */}
  //             <Image source={images.back} style={{
  //               width: 20,
  //               height: 20,
  //               marginRight: 12,
  //               tintColor: '#FFFFF',
  //               marginHorizontal: 10
  //               //  marginLeft:10
  //             }} />
  //           </TouchableOpacity>
  //           <TouchableOpacity style={styles.nextButton} onPress={nextImage}>
  //             {/* <Icon name="chevron-right" size={24} color={COLORS.white} /> */}
  //             <Image source={images.back} style={{
  //               width: 20,
  //               height: 20,
  //               marginRight: 12,
  //               tintColor: '#FFFFF',
  //               marginHorizontal: 10,
  //               transform: [{ rotate: '180deg' }]
  //               //  marginLeft:10
  //             }} />
  //           </TouchableOpacity>

  //           {/* Image Indicators */}
  //           <View style={styles.imageIndicators}>
  //             {eventImages.map((_, index) => (
  //               <TouchableOpacity
  //                 key={index}
  //                 style={[
  //                   styles.indicator,
  //                   index === currentImageIndex && styles.activeIndicator
  //                 ]}
  //                 onPress={() => setCurrentImageIndex(index)}
  //               />
  //             ))}
  //           </View>

  //           {/* Image Counter */}
  //           <View style={styles.imageCounter}>
  //             <Text style={styles.imageCounterText}>
  //               {currentImageIndex + 1}/{eventImages.length}
  //             </Text>
  //           </View>
  //         </>
  //       )}

  //       {/* Gradient Overlay for better text readability */}
  //       {/* <View style={styles.gradientOverlay} /> */}
  //     </View>
  //   );
  // };

  // Get first image (if multiple images, pick the first one)
  const firstImage = eventImages.length > 0 ? eventImages[0] : null;
  const isImageLoading = firstImage && imageLoadingStates[firstImage.url];
  const hasImageError = firstImage && imageErrorStates[firstImage.url];

  // Handle image modal
  const handleImagePress = useCallback((e) => {
    if (e) {
      e.stopPropagation(); // Prevent card press event
    }
    if (firstImage && !hasImageError) {
      setIsImageModalVisible(true);
    }
  }, [firstImage, hasImageError]);

  const handleCloseImageModal = useCallback(() => {
    setIsImageModalVisible(false);
  }, []);

  return (
    <Animated.View style={[styles.card, { opacity: fadeAnim }]}>
      <TouchableOpacity
        style={styles.cardContent}
        onPress={() => onPress && onPress(eventData)}
        activeOpacity={0.95}
      >
        {/* Horizontal Layout: Image on Left, Content on Right */}
        <View style={styles.horizontalLayout}>
          {/* Left: Event Image - Touchable to open full-screen modal */}
          <TouchableOpacity 
            style={styles.imageSection}
            onPress={handleImagePress}
            activeOpacity={0.9}
          >
            {firstImage ? (
              <>
                <Image
                  source={getImageSource(firstImage.url, false)}
                  style={styles.eventImageHorizontal}
                  onLoadStart={() => handleImageLoadStart(firstImage.url)}
                  onLoad={() => handleImageLoad(firstImage.url)}
                  onError={() => handleImageError(firstImage.url)}
                  resizeMode="cover"
                />
                {isImageLoading && (
                  <View style={styles.imageLoadingOverlay}>
                    <ActivityIndicator size="small" color={COLORS.white} />
                  </View>
                )}
                {hasImageError && (
                  <View style={styles.imageErrorOverlay}>
                    <Icon name="broken-image" size={24} color={COLORS.white} />
                  </View>
                )}
              </>
            ) : (
              <View style={styles.imagePlaceholderHorizontal}>
                <Icon name="image" size={32} color={COLORS.textSecondary} />
              </View>
            )}
          </TouchableOpacity>

          {/* Right: Event Content */}
          <View style={styles.contentSection}>
            {/* Top Row: Date and Age Group */}
            <View style={styles.topRow}>
              <Text style={styles.dateText} numberOfLines={1}>
                {eventDate}
              </Text>
              <Text style={styles.ageText} numberOfLines={1}>
                {ageGroup}
              </Text>
            </View>

            {/* Event Title */}
            <Text style={styles.titleText} numberOfLines={2}>
              {eventTitle}
            </Text>

            {/* Location */}
            <Text style={styles.locationText} numberOfLines={1}>
              {eventLocation}
            </Text>

            {/* Price */}
            <View style={styles.priceRow}>
              <Text style={[styles.priceTextNew, (eventPrice === (translate ? translate('common.free') : 'Free') || eventPrice === 'Gratuito' || eventPrice === 'Free') && styles.freePriceText]}>
                {eventPrice}
              </Text>
            </View>
          </View>
        </View>

        {/* Admin Actions */}
        {/* {(onEdit || onDelete) && (
          <View style={styles.adminActions}>
            {onDelete && (
              <TouchableOpacity
                style={[styles.actionButton, styles.deleteButton]}
                onPress={(e) => {
                  e.stopPropagation();
                  onDelete(eventData);
                }}
              >
                <Image source={images.remove} style={{
                  width: 30,
                  height: 30,
                  tintColor: '#ffffffff',
                }} />
              </TouchableOpacity>
            )}
          </View>
        )} */}

        {/* Real-time update indicator */}
        {/* {lastUpdated && (
          <View style={styles.updateIndicator}>
            <View style={{ height: 5, width: 5, backgroundColor: COLORS.success, borderRadius: 10 }} />
            <Text style={styles.updateText}>Latest</Text>
          </View>
        )} */}
      </TouchableOpacity>

      {/* Full-Screen Image Modal */}
      <Modal
        visible={isImageModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={handleCloseImageModal}
        statusBarTranslucent={true}
      >
        <TouchableWithoutFeedback onPress={handleCloseImageModal}>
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

            {/* Full-Screen Image */}
            {firstImage && (
              <View style={styles.imageModalContent}>
                <Image
                  source={getImageSource(firstImage.url, false)}
                  style={styles.imageModalImage}
                  resizeMode="contain"
                />
                
                {/* Image Info */}
                <View style={styles.imageModalInfo}>
                  <Text style={styles.imageModalTitle} numberOfLines={1}>
                    {eventTitle}
                  </Text>
                  {/* <Text style={styles.imageModalSubtitle} numberOfLines={1}>
                    Tap to close
                  </Text> */}
                </View>
              </View>
            )}
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  card: {
    marginVertical: isSmallScreen ? SPACING.xs : SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.white,
    overflow: 'hidden',
    width: '100%',
    height: CARD_HEIGHT,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardContent: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  // New Horizontal Layout Styles
  horizontalLayout: {
    flexDirection: 'row',
    flex: 1,
    height: '100%',
  },
  imageSection: {
    width: IMAGE_WIDTH,
    height: '100%',
    backgroundColor: COLORS.lightGray,
  },
  eventImageHorizontal: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholderHorizontal: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.lightGray,
  },
  contentSection: {
    flex: 1,
    padding: isSmallScreen ? SPACING.sm : SPACING.md,
    paddingVertical: isSmallScreen ? SPACING.xs : SPACING.sm,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: isSmallScreen ? 2 : SPACING.xs,
  },
  dateText: {
    flex: 1,
    fontSize: isSmallScreen ? FONT_SIZES.xxs : FONT_SIZES.xs,
    fontFamily: 'Poppins-Regular',
    color: COLORS.textSecondary,
    marginRight: SPACING.xs,
  },
  ageText: {
    fontSize: isSmallScreen ? 9 : FONT_SIZES.xxs,
    fontFamily: 'Poppins-Medium',
    color: COLORS.primary,
    textAlign: 'right',
  },
  titleText: {
    fontSize: isSmallScreen ? FONT_SIZES.md : FONT_SIZES.lg,
    fontFamily: 'Poppins-Bold',
    color: COLORS.text,
    marginBottom: isSmallScreen ? 2 : SPACING.xs,
    lineHeight: isSmallScreen ? 18 : 22,
  },
  locationText: {
    fontSize: isSmallScreen ? FONT_SIZES.xs : FONT_SIZES.sm,
    fontFamily: 'Poppins-Regular',
    color: COLORS.textSecondary,
    marginBottom: isSmallScreen ? 2 : SPACING.xs,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  priceTextNew: {
    fontSize: isSmallScreen ? FONT_SIZES.lg : FONT_SIZES.xl,
    fontFamily: 'Poppins-Bold',
    color: COLORS.primary,
  },
  freePriceText: {
    color: COLORS.primary,
  },

  // Image Slider Styles
  imageSliderContainer: {
    height: IMAGE_HEIGHT,
    position: 'relative',
    backgroundColor: COLORS.lightGray,
  },
  imageContainer: {
    flex: 1,
    position: 'relative',
  },
  imageSlide: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  eventImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.lightGray,
  },
  noImageText: {
    marginTop: SPACING.xs,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontFamily: FONTS.regular,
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
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageErrorText: {
    marginTop: SPACING.xs,
    fontSize: FONT_SIZES.sm,
    color: COLORS.white,
    fontFamily: FONTS.regular,
  },

  // Navigation Styles
  prevButton: {
    position: 'absolute',
    left: SPACING.sm,
    top: '50%',
    transform: [{ translateY: -20 }],
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  nextButton: {
    position: 'absolute',
    right: SPACING.sm,
    top: '50%',
    transform: [{ translateY: -20 }],
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  imageIndicators: {
    position: 'absolute',
    bottom: SPACING.md,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  swipeHint: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    zIndex: 3,
  },
  swipeHintText: {
    color: COLORS.white,
    fontSize: 10,
    fontFamily: FONTS.medium,
    opacity: 0.8,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.5)',
    marginHorizontal: 4,
  },
  activeIndicator: {
    backgroundColor: COLORS.white,
    width: 12,
    height: 8,
    borderRadius: 4,
  },
  imageCounter: {
    position: 'absolute',
    top: SPACING.sm,
    right: SPACING.sm,
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
    zIndex: 2,
  },
  imageCounterText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.white,
    fontFamily: FONTS.medium,
  },
  gradientOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 60,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },

  // Content Styles
  contentContainer: {
    padding: SPACING.lg,
  },
  // New layout styles matching reference
  topMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  eventDate: {
    fontSize: FONT_SIZES.sm,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
  },
  ageGroupBadge: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: BORDER_RADIUS.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  ageGroupText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: FONTS.medium,
    color: COLORS.primary,
  },
  eventTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: FONTS.bold,
    color: COLORS.text,
    lineHeight: 28,
    marginBottom: SPACING.xs,
  },
  eventLocation: {
    fontSize: FONT_SIZES.md,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  eventDescription: {
    fontSize: FONT_SIZES.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: SPACING.md,
  },
  bottomMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 'auto',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingStars: {
    fontSize: FONT_SIZES.md,
    color: '#FFD700',
    marginRight: SPACING.xs,
  },
  ratingText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
  },
  categoryBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
    minWidth: 60,
    alignItems: 'center',
  },
  categoryText: {
    fontSize: FONT_SIZES.xs,
    fontFamily: FONTS.bold,
    color: COLORS.white,
    textTransform: 'uppercase',
  },

  // Details Styles
  detailsContainer: {
    marginBottom: SPACING.md,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  detailText: {
    marginLeft: SPACING.sm,
    fontSize: FONT_SIZES.sm,
    fontFamily: FONTS.regular,
    color: COLORS.textSecondary,
    flex: 1,
  },

  // Footer Styles
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceContainer: {
    flex: 1,
  },
  priceText: {
    fontSize: FONT_SIZES.xl,
    fontFamily: FONTS.bold,
    color: COLORS.primary,
    textAlign: 'right',
  },
  freePrice: {
    color: COLORS.primary
  },

  // Admin Actions Styles
  adminActions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButton: {
    width: "96%",
    height: 50,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.small,
    marginBottom: SPACING.sm,
  },
  editButton: {
    backgroundColor: COLORS.primary,
  },
  deleteButton: {
    backgroundColor: COLORS.error,
  },

  // Update Indicator Styles
  updateIndicator: {
    position: 'absolute',
    top: SPACING.xs,
    right: SPACING.xs,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    paddingHorizontal: SPACING.xs,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
  },
  updateText: {
    marginLeft: 4,
    fontSize: 9,
    fontFamily: 'Poppins-Medium',
    color: COLORS.success,
  },

  // Image Zoom Indicator
  imageZoomIndicator: {
    position: 'absolute',
    top: SPACING.xs,
    right: SPACING.xs,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: BORDER_RADIUS.sm,
    padding: SPACING.xs,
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
    top: Platform.OS === 'ios' ? 50 : 40,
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
  imageModalImage: {
    width: width,
    height: height * 0.8,
  },
  imageModalInfo: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 50 : 30,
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
});

export default EventCard;