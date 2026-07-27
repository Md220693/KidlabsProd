import React, { memo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Alert,
  Animated,
  Linking,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { COLORS, FONTS, FONT_SIZES, SPACING, BORDER_RADIUS, SHADOWS } from '../constants/theme';
import { images } from '../assets';
import Icon from 'react-native-vector-icons/MaterialIcons';

// Customer Details Component
const CustomerDetails = memo(({ booking }) => {
  return (
    <View style={styles.customerSection}>
      {/* Primary Customer Name */}
      <View style={styles.customerHeader}>
        {/* <Icon name="person" size={20} color={COLORS.primary || "#6200EA"} /> */}
        <Image source={images.profile} style={{
          width: 20,
          height: 20,
          tintColor: COLORS.primary || "#6200EA",
          marginHorizontal: 10
          //  marginLeft:10
        }} />
        <Text style={[styles.customerName, { width: '100%' }]}>{booking.userName || booking.username || booking.name || 'N/A'}</Text>
      </View>

      {/* Contact Information */}
      <View style={styles.contactInfo}>
        <View style={styles.contactItem}>
          {/* <Icon name="email" size={16} color="#666" /> */}
          <Image source={images.mail} style={{
            width: 15,
            height: 15,
            tintColor: COLORS.primary || "#6200EA",
            marginHorizontal: 10
            //  marginLeft:10
          }} />
          <Text style={[styles.contactText, { width: '100%' }]}>{booking.userEmail || booking.email || 'N/A'}</Text>
        </View>

        {(booking.userPhone || booking.phone) && (
          <View style={styles.contactItem}>
            {/* <Icon name="phone" size={16} color="#666" /> */}
            <Image source={images.phone} style={{
              width: 15,
              height: 15,
              tintColor: COLORS.primary || "#6200EA",
              marginHorizontal: 10
              //  marginLeft:10
            }} />
            <Text style={styles.contactText}>{booking.userPhone || booking.phone}</Text>
          </View>
        )}
      </View>

      {/* Booking Reference */}
      <Text style={styles.bookingId}>
        Booking ID: {booking.id ? booking.id.substring(0, 8).toUpperCase() : 'N/A'}
      </Text>
    </View>
  );
});

// Booking Summary Component
const BookingSummary = memo(({ booking }) => {
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'confirmed': return '#4CAF50';
      case 'cancelled': return '#F44336';
      case 'pending': return '#FF9800';
      default: return '#757575';
    }
  };

  const getPaymentStatusColor = (paymentStatus) => {
    switch (paymentStatus?.toLowerCase()) {
      case 'paid': return '#4CAF50';
      case 'failed': return '#F44336';
      case 'pending': return '#FF9800';
      default: return '#757575';
    }
  };

  return (
    <View style={styles.summarySection}>
      {/* Status Badges */}
      <View style={[styles.statusRow]}>
        <View style={{
          flexDirection: 'row', alignItems: 'center',
        }}>
          <Image source={images.verify} style={{
            width: 15,
            height: 15,
            tintColor: getStatusColor(booking.status),
            marginHorizontal: 10
            //  marginLeft:10
          }} />
          <Text style={[styles.statusText]}>{(`Booking : ` || 'Unknown').toUpperCase()}</Text>
          <Text style={[styles.statusText, { color: getStatusColor(booking.status) }]}>{(`${booking.status}` || 'Unknown').toUpperCase()}</Text>
        </View>

        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
        }}>
          <Image source={images.verify} style={{
            width: 15,
            height: 15,
            tintColor: getPaymentStatusColor(booking.paymentStatus),
            marginHorizontal: 10
            //  marginLeft:10
          }} />
          <Text style={[styles.statusText]}>{(`Payment : ` || 'Unknown').toUpperCase()}</Text>
          <Text style={[styles.statusText, { color: getPaymentStatusColor(booking.paymentStatus) }]}>{(`${booking.paymentStatus}` || 'Unknown').toUpperCase()}</Text>
        </View>
      </View>

      {/* Participants */}
      <View style={styles.participantsRow}>
        {/* <Icon name="group" size={16} color="#666" /> */}
        <Image source={images.people} style={{
          width: 15,
          height: 15,
          tintColor: "#666",
          marginHorizontal: 10
          //  marginLeft:10
        }} />
        <Text style={styles.participantsText}>
          {booking.numberOfAdults || 0} Adults, {booking.numberOfKids || 0} Kids
        </Text>
        <Text style={styles.totalParticipants}>
          ({(booking.numberOfAdults || 0) + (booking.numberOfKids || 0)} Total)
        </Text>
      </View>

      {/* Booking Date */}
      <View style={styles.dateRow}>
        {/* <Icon name="calendar-today" size={16} color="#666" /> */}
        <Image source={images.bookedEvents} style={{
          width: 20,
          height: 20,
          tintColor: "#666",
          marginHorizontal: 10
          //  marginLeft:10
        }} />
        <Text style={styles.dateText}>
          Booked on: {formatDate(booking.bookingDate || booking.bookedAt)}
        </Text>
      </View>

      {/* Total Amount */}
      <View style={styles.amountRow}>
        <Text style={styles.amountLabel}>Total Paid:</Text>
        <Text style={styles.amountValue}>€{(booking.totalAmount || 0).toFixed(2)}</Text>
      </View>

      {/* Payment Method */}
      {booking.paymentMethod && (
        <View style={styles.paymentRow}>
          <Image source={images.bookedEvents} style={{
            width: 20,
            height: 20,
            tintColor: "#666",
            marginHorizontal: 10
            //  marginLeft:10
          }} />
          <Text style={styles.paymentText}>
            {booking.paymentMethod.replace('_', ' ').toUpperCase()}
          </Text>
        </View>
      )}
    </View>
  );
});

// Event Information Component
const EventInformation = memo(({ booking }) => {
  const formatEventDate = (dateString) => {
    if (!dateString) return 'N/A';
    // Handle DD/MM/YYYY format
    if (dateString.includes('/')) {
      const [day, month, year] = dateString.split('/');
      if (day && month && year) {
        const date = new Date(year, month - 1, day);
        return date.toLocaleDateString('en-GB', {
          weekday: 'long',
          day: '2-digit',
          month: 'long',
          year: 'numeric'
        });
      }
    }
    return dateString;
  };

  return (
    <View style={styles.eventSection}>
      {/* Event Header with Image */}
      <View style={styles.eventHeader}>
        {(booking.eventImage || booking.image_link1) ? (
          <Image
            source={{ uri: booking.eventImage || booking.image_link1 }}
            style={styles.eventImage}
            defaultSource={images.noEvents}
          />
        ) : (
          <View style={styles.imagePlaceholder}>
            {/* <Icon name="event" size={30} color="#ccc" /> */}
            <Image source={images.event} style={{
                       width: 20,
                       height: 20,
                       tintColor: "#666",
                       marginHorizontal:10
                      //  marginLeft:10
                     }} />
          </View>
        )}

        <View style={styles.eventInfo}>
          <Text style={styles.eventName}>{booking.eventName || booking.eventTitle || booking.title || 'Unknown Event'}</Text>
          <View style={styles.eventTypeContainer}>
            <Text style={styles.eventType}>{booking.eventType || booking.type || booking.category || 'N/A'}</Text>
          </View>
        </View>
      </View>

      {/* Event Details */}
      <View style={styles.eventDetails}>
        {/* Event Date */}
        <View style={styles.eventDetailRow}>
          {/* <Icon name="schedule" size={18} color={COLORS.primary || "#6200EA"} /> */}
          <Image source={images.bookedEvents} style={{
                       width: 20,
                       height: 20,
                       tintColor: "#666",
                       marginHorizontal:10
                      //  marginLeft:10
                     }} />
          <Text style={styles.eventDate}>{formatEventDate(booking.eventDate || booking.date)}</Text>
        </View>

        {/* Event Location */}
        <View style={styles.eventDetailRow}>
          {/* <Icon name="location-on" size={18} color={COLORS.primary || "#6200EA"} /> */}
          <Image source={images.location} style={{
                       width: 20,
                       height: 20,
                       tintColor: "#666",
                       marginHorizontal:10
                      //  marginLeft:10
                     }} />
          <View style={styles.locationInfo}>
            <Text style={styles.eventAddress}>{booking.eventAddress || booking.eventLocation || booking.location || booking.address || 'N/A'}</Text>
            {(booking.eventCity || booking.city) && (
              <Text style={styles.eventCity}>{booking.eventCity || booking.city}</Text>
            )}
          </View>
        </View>

        {/* Pricing Information */}
        <View style={styles.pricingRow}>
          <View style={styles.priceItem}>
            <Text style={styles.priceLabel}>Adult Price:</Text>
            <Text style={styles.priceValue}>€{booking.eventPrice || booking.price || '0'}</Text>
          </View>
          <View style={styles.priceItem}>
            <Text style={styles.priceLabel}>Child Price:</Text>
            <Text style={styles.priceValue}>€{booking.eventKidPrice || booking.kidprice || booking.kidPrice || '0'}</Text>
          </View>
        </View>
      </View>
    </View>
  );
});

// Complete Booking Card Component
const BookingCard = memo(({
  booking,
  onPress,
  onStatusUpdate,
  onPaymentUpdate,
  onCancel,
  onViewDetails,
  isUserView = false, // New prop to determine if this is user-specific view
  isExpanded = false, // Whether this card is expanded
  onToggleExpand // Function to handle expand/collapse
}) => {
  const { t } = useTranslation();
  const [animatedHeight] = React.useState(new Animated.Value(0));

  // Memoize expensive calculations
  const canCancelBooking = React.useMemo(() => {
    if (booking.status === 'cancelled') return false;

    // Check if event date is in the future
    if (booking.eventDate && booking.eventDate.includes('/')) {
      const [day, month, year] = booking.eventDate.split('/');
      if (day && month && year) {
        const eventDate = new Date(year, month - 1, day);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return eventDate > today;
      }
    }
    return false;
  }, [booking.status, booking.eventDate]);

  // Animation effect for expand/collapse
  React.useEffect(() => {
    Animated.timing(animatedHeight, {
      toValue: isExpanded ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [isExpanded, animatedHeight]);

  // Use memoized value instead of recalculating
  const canCancel = canCancelBooking;

  const handleCancelBooking = () => {
    Alert.alert(
      'Cancel Booking',
      `Are you sure you want to cancel your booking for "${booking.eventName || booking.eventTitle}"?`,
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: () => onCancel && onCancel('Cancelled by user')
        }
      ]
    );
  };

  const handleCardPress = () => {
    // Toggle expand/collapse when card is pressed
    if (onToggleExpand) {
      onToggleExpand(booking.id);
    } else if (onPress) {
      onPress(booking);
    }
  };

  const handleAdminStatusUpdate = (newStatus) => {
    if (newStatus) {
      // Show confirmation dialog for direct status updates
      const getActionText = (status) => {
        switch (status) {
          case 'confirmed': return 'accept';
          case 'cancelled': return 'decline';
          default: return 'update';
        }
      };

      const actionText = getActionText(newStatus);
      Alert.alert(
        'Confirm Action',
        `Are you sure you want to ${actionText} this booking?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Yes, Continue',
            style: newStatus === 'cancelled' ? 'destructive' : 'default',
            onPress: () => onStatusUpdate && onStatusUpdate(newStatus)
          }
        ]
      );
    } else {
      // Show admin options
      const statusOptions = [
        { text: t('bookings.status.confirmed'), value: 'confirmed' },
        { text: t('bookings.status.pending'), value: 'pending' },
        { text: t('bookings.status.cancelled'), value: 'cancelled' },
      ];

      Alert.alert(
        t('bookings.actions.updateStatus'),
        t('bookings.actions.selectStatus'),
        [
          { text: t('common.cancel'), style: 'cancel' },
          ...statusOptions.map(option => ({
            text: option.text,
            onPress: () => {
              // Add confirmation for each option
              Alert.alert(
                'Confirm Status Update',
                `Are you sure you want to change the booking status to ${option.text}?`,
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Yes, Update',
                    style: option.value === 'cancelled' ? 'destructive' : 'default',
                    onPress: () => onStatusUpdate && onStatusUpdate(option.value)
                  }
                ]
              );
            }
          }))
        ]
      );
    }
  };

  const handlePaymentPress = () => {
    const paymentOptions = [
      { text: t('bookings.payment.paid'), value: 'paid' },
      { text: t('bookings.payment.pending'), value: 'pending' },
      { text: t('bookings.payment.failed'), value: 'failed' },
    ];

    Alert.alert(
      t('bookings.actions.updatePayment'),
      t('bookings.actions.selectPayment'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        ...paymentOptions.map(option => ({
          text: option.text,
          onPress: () => {
            // Add confirmation for payment updates
            Alert.alert(
              'Confirm Payment Update',
              `Are you sure you want to change the payment status to ${option.text}?`,
              [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Yes, Update',
                  style: option.value === 'failed' ? 'destructive' : 'default',
                  onPress: () => onPaymentUpdate && onPaymentUpdate(option.value)
                }
              ]
            );
          }
        }))
      ]
    );
  };

  const handleWhatsAppChat = () => {
    const phoneNumber = booking.userPhone || booking.phone;
    
    if (!phoneNumber) {
      Alert.alert(
        'No Phone Number',
        'Phone number is not available for this booking.',
        [{ text: 'OK' }]
      );
      return;
    }

    // Remove any non-numeric characters from phone number
    const cleanPhoneNumber = phoneNumber.replace(/\D/g, '');
    
    // Create WhatsApp message with booking details
    const eventName = booking.eventName || booking.eventTitle || 'Event';
    const customerName = booking.userName || booking.username || booking.name || 'Customer';
    const bookingId = booking.id ? booking.id.substring(0, 8).toUpperCase() : 'N/A';
    
    const message = `Hello ${customerName}! 👋\n\nI'm contacting you regarding your booking for "${eventName}".\n\nBooking ID: ${bookingId}\n\nHow can I help you today?`;
    
    // Create WhatsApp URL
    const whatsappUrl = `whatsapp://send?phone=${cleanPhoneNumber}&text=${encodeURIComponent(message)}`;
    
    // Try to open WhatsApp
    Linking.canOpenURL(whatsappUrl)
      .then((supported) => {
        if (supported) {
          return Linking.openURL(whatsappUrl);
        } else {
          // Fallback to web WhatsApp if app is not installed
          const webWhatsappUrl = `https://wa.me/${cleanPhoneNumber}?text=${encodeURIComponent(message)}`;
          return Linking.openURL(webWhatsappUrl);
        }
      })
      .catch((error) => {
        console.error('Error opening WhatsApp:', error);
        Alert.alert(
          'Error',
          'Unable to open WhatsApp. Please try again or contact the customer directly.',
          [{ text: 'OK' }]
        );
      });
  };

  return (
    <View style={styles.bookingCard}>
      {/* Customer Details Section - Always Visible */}
      <TouchableOpacity
        style={styles.customerHeaderTouchable}
        onPress={handleCardPress}
        activeOpacity={0.7}
      >
        <View style={styles.customerHeader}>
          <CustomerDetails booking={booking} />

          {/* Expand/Collapse Indicator */}
          <Animated.View
            style={[
              styles.expandIndicator,
              {
                transform: [{
                  rotate: animatedHeight.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '180deg'],
                  })
                }]
              }
            ]}
          >
            {/* <Icon
              name="keyboard-arrow-down"
              size={24}
              color={COLORS.primary || "#6200EA"}
            /> */}
            <Image source={images.back} style={{
                       width: 20,
                       height: 20,
                       tintColor: "#666",
                       marginHorizontal:10
                      //  marginLeft:10
                     }} />
          </Animated.View>
        </View>
      </TouchableOpacity>

      {/* Expandable Content with Animation */}
      <Animated.View
        style={[
          styles.expandableContent,
          {
            opacity: animatedHeight,
            maxHeight: animatedHeight.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 1000], // Adjust max height as needed
            }),
          }
        ]}
      >
        {/* Event Information Section */}
        <EventInformation booking={booking} />

        {/* Booking Summary Section */}
        <BookingSummary booking={booking} />

        {/* Special Requests */}
        {booking.specialRequests && (
          <View style={styles.specialRequestsSection}>
            <Text style={styles.specialRequestsLabel}>Special Requests:</Text>
            <Text style={styles.specialRequestsText}>{booking.specialRequests}</Text>
          </View>
        )}

        {/* Action Buttons - Different for User vs Admin View */}
        <View style={styles.actionButtons}>
          {isUserView ? (
            // User View Actions
            canCancel() && (
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={handleCancelBooking}
              >
                <Text style={styles.cancelButtonText}>Cancel Booking</Text>
              </TouchableOpacity>
            )
          ) : (
            // Admin View Actions - New Layout
            <View style={styles.adminActionContainer}>
              {/* Accept, Decline, and Chat buttons in row */}
              <View style={styles.statusButtonsRow}>
                <TouchableOpacity
                  style={[styles.statusButton, styles.acceptButton]}
                  onPress={() => handleAdminStatusUpdate('confirmed')}
                  activeOpacity={0.8}
                >
                    <Text style={styles.statusButtonText}>{t('common.accept')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.statusButton, styles.declineButton]}
                  onPress={() => handleAdminStatusUpdate('cancelled')}
                  activeOpacity={0.8}
                >
                    <Text style={styles.statusButtonText}>{t('common.decline')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.statusButton, styles.chatButton]}
                  onPress={handleWhatsAppChat}
                  activeOpacity={0.8}
                >
                    <Text style={styles.statusButtonText}>💬Chat</Text>
                </TouchableOpacity>
              </View>

              {/* Payment Status button below covering all widths */}
              <TouchableOpacity
                style={[styles.paymentStatusButton]}
                onPress={handlePaymentPress}
                activeOpacity={0.8}
              >
                    <Text style={styles.paymentStatusButtonText}>{t('common.payment')} {t('common.status')}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  // Main Booking Card
  bookingCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.primary || '#E0E0E0',
    // margin: SPACING.md || 12,
    // marginHorizontal: SPACING.md || 5,
    marginVertical: SPACING.sm || 8,
    borderRadius: BORDER_RADIUS.lg || 12,
    ...SHADOWS.medium,
    elevation: 4,
    overflow: 'hidden',
  },

  // Customer Details Section
  customerSection: {
    padding: SPACING.lg || 16,

  },
  customerHeaderTouchable: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border || '#E0E0E0',
    backgroundColor: COLORS.white,
  },
  customerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: SPACING.md || 12,
  },
  expandIndicator: {
    padding: SPACING.xs || 4,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: 'transparent',
  },
  expandableContent: {
    overflow: 'hidden',
  },
  customerName: {
    fontSize: FONT_SIZES.lg || 18,
    fontFamily: 'Poppins-Bold',
    color: COLORS.text || '#333',
    marginLeft: SPACING.sm || 8,
    // flex: 1,
  },
  contactInfo: {
    // marginLeft: 28, // Icon width + margin
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 2,
  },
  contactText: {
    fontSize: FONT_SIZES.sm || 14,
    color: COLORS.textSecondary || '#666',
    marginLeft: SPACING.sm || 8,
    // flex: 1,
  },
  bookingId: {
    fontSize: FONT_SIZES.xs || 12,
    color: COLORS.primary || '#6200EA',
    fontFamily: 'Poppins-SemiBold',
    marginTop: SPACING.xs || 4,
    marginLeft: 10,
  },

  // Event Information Section
  eventSection: {
    padding: SPACING.lg || 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border || '#E0E0E0',
  },
  eventHeader: {
    flexDirection: 'row',
    marginBottom: SPACING.md || 12,
  },
  eventImage: {
    width: 80,
    height: 80,
    borderRadius: BORDER_RADIUS.md || 8,
    marginRight: SPACING.md || 12,
  },
  imagePlaceholder: {
    width: 80,
    height: 80,
    borderRadius: BORDER_RADIUS.md || 8,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md || 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderStyle: 'dashed',
  },
  eventInfo: {
    flex: 1,
  },
  eventName: {
    fontSize: FONT_SIZES.lg || 18,
    fontFamily: 'Poppins-Bold',
    color: COLORS.text || '#333',
    marginBottom: SPACING.xs || 4,
  },
  eventTypeContainer: {
    alignSelf: 'flex-start',
  },
  eventType: {
    fontSize: FONT_SIZES.xs || 12,
    color: COLORS.primary || '#6200EA',
    backgroundColor: (COLORS.primary || '#6200EA') + '15',
    paddingHorizontal: SPACING.sm || 8,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm || 4,
    fontFamily: 'Poppins-SemiBold',
  },
  eventDetails: {
    marginTop: SPACING.sm || 8,
  },
  eventDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: SPACING.xs || 4,
  },
  eventDate: {
    fontSize: FONT_SIZES.md || 16,
    color: COLORS.text || '#333',
    fontFamily: 'Poppins-SemiBold',
    marginLeft: SPACING.sm || 8,
    flex: 1,
  },
  locationInfo: {
    flex: 1,
    marginLeft: SPACING.sm || 8,
  },
  eventAddress: {
    fontSize: FONT_SIZES.sm || 14,
    color: COLORS.text || '#333',
    fontFamily: 'Poppins-Medium',
  },
  eventCity: {
    fontSize: FONT_SIZES.xs || 12,
    color: COLORS.textSecondary || '#666',
    marginTop: 2,
  },
  pricingRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: SPACING.md || 12,
    paddingTop: SPACING.sm || 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border || '#E0E0E0',
  },
  priceItem: {
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: FONT_SIZES.xs || 12,
    color: COLORS.textSecondary || '#666',
    fontFamily: 'Poppins-Medium',
  },
  priceValue: {
    fontSize: FONT_SIZES.sm || 14,
    color: COLORS.primary || '#6200EA',
    fontFamily: 'Poppins-Bold',
    marginTop: 2,
  },

  // Booking Summary Section
  summarySection: {
    padding: SPACING.lg || 16,
    backgroundColor: '#F9F9F9',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border || '#E0E0E0',
  },
  statusRow: {
    // flexDirection: 'row',
    // justifyContent: 'space-around',
    // marginBottom: SPACING.md || 12,
  },
  statusBadge: {
    // paddingHorizontal: SPACING.md || 12,
    // paddingVertical: SPACING.xs || 6,
    // borderRadius: BORDER_RADIUS.lg || 12,
    // maxWidth:'70%',
    // maxHeight:'50%',
    // alignItems: 'center',
  },
  paymentBadge: {
    // paddingHorizontal: SPACING.md || 12,
    // paddingVertical: SPACING.xs || 6,
    // borderRadius: BORDER_RADIUS.lg || 12,
    // minWidth: 80,
    // alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  statusText: {
    fontSize: FONT_SIZES.xs || 12,
    fontFamily: 'Poppins-Bold',
    marginVertical: 10
    // color: COLORS.white,
  },
  participantsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: SPACING.xs || 4,
  },
  participantsText: {
    fontSize: FONT_SIZES.sm || 14,
    color: COLORS.text || '#333',
    fontFamily: 'Poppins-Medium',
    marginLeft: SPACING.sm || 8,
  },
  totalParticipants: {
    fontSize: FONT_SIZES.sm || 14,
    color: COLORS.textSecondary || '#666',
    marginLeft: SPACING.xs || 4,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: SPACING.xs || 4,
  },
  dateText: {
    fontSize: FONT_SIZES.sm || 14,
    color: COLORS.textSecondary || '#666',
    marginLeft: SPACING.sm || 8,
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: SPACING.xs || 4,
    paddingTop: SPACING.sm || 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border || '#E0E0E0',
  },
  amountLabel: {
    fontSize: FONT_SIZES.md || 16,
    color: COLORS.text || '#333',
    fontFamily: 'Poppins-SemiBold',
  },
  amountValue: {
    fontSize: FONT_SIZES.lg || 18,
    color: '#4CAF50',
    fontFamily: 'Poppins-Bold',
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: SPACING.xs || 4,
  },
  paymentText: {
    fontSize: FONT_SIZES.sm || 14,
    color: COLORS.textSecondary || '#666',
    marginLeft: SPACING.sm || 8,
  },

  // Special Requests Section
  specialRequestsSection: {
    padding: SPACING.lg || 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border || '#E0E0E0',
  },
  specialRequestsLabel: {
    fontSize: FONT_SIZES.sm || 14,
    fontFamily: 'Poppins-SemiBold',
    color: COLORS.text || '#333',
    marginBottom: SPACING.xs || 4,
  },
  specialRequestsText: {
    fontSize: FONT_SIZES.sm || 14,
    color: COLORS.textSecondary || '#666',
    lineHeight: 20,
  },

  // Action Buttons Section
  actionButtons: {
    padding: SPACING.lg || 16,
  },
  adminActionContainer: {
    gap: SPACING.md || 12,
  },
  statusButtonsRow: {
    flexDirection: 'row',
    gap: SPACING.sm || 8,
  },
  statusButton: {
    flex: 1,
    paddingVertical: SPACING.md || 12,
    borderRadius: BORDER_RADIUS.md || 8,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.small,
    elevation: 2,
  },
  acceptButton: {
    backgroundColor: '#15822b',
  },
  declineButton: {
    backgroundColor: '#a62b2b',
  },
  chatButton: {
    backgroundColor: '#0ecc51', // WhatsApp green color
  },
  statusButtonText: {
    fontSize: FONT_SIZES.sm || 14,
    fontFamily: 'Poppins-SemiBold',
    color: COLORS.white,
  },
  paymentStatusButton: {
    width: '100%',
    paddingVertical: SPACING.md || 12,
    borderRadius: BORDER_RADIUS.md || 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1c7480',
    ...SHADOWS.small,
    elevation: 2,
  },
  paymentStatusButtonText: {
    fontSize: FONT_SIZES.sm || 14,
    fontFamily: 'Poppins-SemiBold',
    color: COLORS.white,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#F44336',
    paddingVertical: SPACING.md || 12,
    borderRadius: BORDER_RADIUS.md || 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.sm || 14,
    fontFamily: 'Poppins-SemiBold',
  },
});

BookingCard.displayName = 'BookingCard';

export default BookingCard;
