import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  Image,
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  StatusBar,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Picker } from '@react-native-picker/picker';
import DatePicker from 'react-native-date-picker';

import { COLORS, FONTS, FONT_SIZES, SPACING, BORDER_RADIUS, SHADOWS } from '../constants/theme';
import { images } from '../assets';
import { EventService } from '../services';
import ImageUploadService from '../services/ImageUploadService';
import { Event } from '../models/Event';
import { useAuth } from '../contexts/AuthContext';
import { parseDateString, formatDateForAPI, formatDateForDisplay, getNextValidDate } from '../utils/DateUtils';
import FloatingLanguageSwitcher from '../components/FloatingLanguageSwitcher';
import { useLanguage } from '../contexts/LanguageContext';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { htmlToText, stripHtml } from '../utils/textUtils';
import { canCreateEvent } from '../constants/accessControl';
import OrganizationService from '../services/OrganizationService';

const { width, height } = Dimensions.get('window');

const AddEventScreen = ({ navigation, route }) => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { translate } = useLanguage();

  // Get event data from route params if editing
  const { event, isEditing } = route?.params || {};
  console.log("event add and edit",JSON.stringify(event))

  // Initialize Event model with complete field mapping
  const [eventData, setEventData] = useState(() => {
    if (isEditing && event) {
      console.log("Initializing edit event with data:", event);
      return new Event({
        id: event.id,
        // Required fields
        name: event.name || '',
        address: event.address || '',
        
        // Event details
        description: event.description || '',
        date: event.date || '',
        city: event.city || '',
        price: event.price?.toString() || '',
        kidprice: event.kidprice?.toString() || '',
        capacity: event.capacity ?? '',
        number: event.number || '',
        type: event.type || 'Eventi',
        
        // Image fields (exact Firebase keys)
        image_link1: event.image_link1 || event.imageUrl || '',
        image_link2: event.image_link2 || '',
        image_link3: event.image_link3 || '',
        
        // Age restrictions
        maxAge: event.maxAge?.toString() || '',
        minAge: event.minAge?.toString() || '',
        
        // Rating and legacy fields
        rating: event.rating || 5,
        ageGroup: event.ageGroup || '',
        
        // Legacy compatibility
        imageUrl: event.image_link1 || event.imageUrl || '',
      });
    }
    return Event.createEmpty();
  });

  // UI state
  const [selectedImages, setSelectedImages] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => {
    // Initialize with existing date or next valid date
    if (isEditing && eventData.date) {
      return parseDateString(eventData.date) || getNextValidDate();
    }
    return getNextValidDate();
  });

  const eventCategories = EventService.getEventCategories();
  const ageGroups = EventService.getAgeGroups();

  useEffect(() => {
    if (!isEditing && user && !canCreateEvent(user)) {
      Alert.alert('Access denied', 'You do not have permission to create events.');
      navigation.replace('Unauthorized', {
        message: 'You do not have permission to create events.',
      });
    }
  }, [isEditing, navigation, user]);

  useEffect(() => {
    if (isEditing || !user?.id) {
      return;
    }

    let isActive = true;

    const checkEventLimit = async () => {
      const access = await OrganizationService.assertEventCreationAllowed(user);
      if (!isActive || access.allowed) {
        return;
      }

      Alert.alert('Upgrade required', access.message, [
        {
          text: 'OK',
          onPress: () => navigation.goBack(),
        },
      ]);
    };

    checkEventLimit();

    return () => {
      isActive = false;
    };
  }, [isEditing, navigation, user]);

  // Initialize existing images when editing (removed automatic permission request)
  useEffect(() => {
    // Initialize existing images when editing
    if (isEditing && event) {
      const images = [];
      if (event.image_link1 || event.imageUrl) images.push(event.image_link1 || event.imageUrl);
      if (event.image_link2) images.push(event.image_link2);
      if (event.image_link3) images.push(event.image_link3);
      
      setExistingImages(images);
      console.log("Initialized existing images:", images);
    }
  }, [event, isEditing]);

  /**
   * Check and request camera and gallery permissions using PermissionUtils
   */
  const requestPermissions = async () => {
    try {
      const PermissionUtils = require('../utils/PermissionUtils').default;
      
      // First check if permissions are already granted
      const currentStatus = await PermissionUtils.getPermissionStatus();
      
      if (currentStatus.allGranted) {
        console.log('All permissions already granted');
        return;
      }

      // Only request permissions if not already granted
      console.log('Requesting missing permissions...');
      const permissionStatus = await PermissionUtils.requestAllPermissions();

      if (!permissionStatus.allGranted) {
        const missingPermissions = [];
        if (!permissionStatus.camera) missingPermissions.push('Camera');
        if (!permissionStatus.storage) missingPermissions.push('Gallery');
        
        Alert.alert(
          'Permission Required',
          `${missingPermissions.join(' and ')} permission${missingPermissions.length > 1 ? 's are' : ' is'} required to upload images.`,
          [{ text: 'OK', style: 'default' }]
        );
      }
    } catch (error) {
      console.error('Permission error:', error);
    }
  };

  /**
   * Handle date selection from date picker
   * @param {Date} date - Selected date
   */
  const handleDateSelect = (date) => {
    setSelectedDate(date);
    const formattedDate = formatDateForAPI(date);
    handleInputChange('date', formattedDate);
    setShowDatePicker(false);
  };

  /**
   * Handle input field changes
   * @param {string} field - Field name
   * @param {string} value - Field value
   */
  const handleInputChange = (field, value) => {
    setEventData(prev => {
      const updated = new Event(prev);
      updated[field] = value;
      return updated;
    });

    // Clear field error when user starts typing
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  /**
   * Handle age group selection and auto-populate min/max ages
   * @param {string} ageGroup - Selected age group
   */
  const handleAgeGroupChange = (ageGroup) => {
    let minAge = '';
    let maxAge = '';

    // Convert age group to numeric values
    switch (ageGroup) {
      case 'All Ages':
        minAge = '0';
        maxAge = '99';
        break;
      case '0-3 years':
        minAge = '0';
        maxAge = '3';
        break;
      case '3-6 years':
        minAge = '3';
        maxAge = '6';
        break;
      case '6-12 years':
        minAge = '6';
        maxAge = '12';
        break;
      case '12+ years':
        minAge = '12';
        maxAge = '99';
        break;
      case 'Adults only':
        minAge = '18';
        maxAge = '99';
        break;
      default:
        // Keep existing values if unknown age group
        return;
    }

    // Update the age fields
    setEventData(prev => {
      const updated = new Event(prev);
      updated.minAge = minAge;
      updated.maxAge = maxAge;
      return updated;
    });

    console.log(`Age group "${ageGroup}" converted to minAge: ${minAge}, maxAge: ${maxAge}`);
  };

  /**
   * Handle image selection from device library
   */
  const handleImageSelect = () => {
    const currentImageCount = selectedImages.length + existingImages.length;
    
    if (currentImageCount >= 3) {
      Alert.alert('Maximum Images', 'You can only upload up to 3 images per event.');
      return;
    }

    // ImageUploadService will handle permission checking
    ImageUploadService.showImagePicker((imageFile) => {
      const validation = ImageUploadService.validateImage(imageFile);

      if (!validation.isValid) {
        Alert.alert('Invalid Image', validation.error);
        return;
      }

      setSelectedImages(prev => [...prev, imageFile]);
      console.log('Image selected:', imageFile.fileName, ImageUploadService.formatFileSize(imageFile.fileSize));
    });
  };

  /**
   * Remove selected image
   */
  /**
   * Remove selected image by index
   */
  const removeSelectedImage = (index) => {
    Alert.alert(
      'Remove Image',
      'Are you sure you want to remove this image?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive',
          onPress: () => {
            setSelectedImages(prev => prev.filter((_, i) => i !== index));
          }
        }
      ]
    );
  };

  /**
   * Remove existing image by index
   */
  const removeExistingImage = (index) => {
    Alert.alert(
      'Remove Image',
      'Are you sure you want to remove this existing image?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive',
          onPress: () => {
            setExistingImages(prev => prev.filter((_, i) => i !== index));
          }
        }
      ]
    );
  };

  /**
   * Validate form before submission
   * @returns {boolean} - Validation result
   */
  const validateForm = () => {
    const validation = eventData.validate();
    console.log("validation",JSON.stringify(validation))

    if (!validation.isValid) {
      setErrors(validation.errors);
      Alert.alert('Validation Error', 'Please fix the errors and try again.');
      return false;
    }

    return true;
  };

  /**
   * Handle form submission (create or update event)
   */
  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    if (!isEditing) {
      const access = await OrganizationService.assertEventCreationAllowed(user);
      if (!access.allowed) {
        Alert.alert('Upgrade required', access.message);
        return;
      }
    }

    setLoading(true);
    Keyboard.dismiss();

    try {
      let result;

      if (isEditing) {
        // Update existing event with multiple images
        result = await EventService.updateEvent(
          event.id,
          eventData,
          selectedImages, // Pass array of new images
          existingImages, // Pass array of existing images to keep
          user,
        );
      } else {
        // Create new event with multiple images
          result = await EventService.createEvent(eventData, selectedImages, user);
      }

      if (result.success) {
        Alert.alert(
          'Success',
          result.message,
          [
            {
              text: 'OK',
              onPress: () => navigation.navigate("Main")
            }
          ]
        );
      } else {
        if (result.errors) {
          setErrors(result.errors);
        }
        Alert.alert('Error', result.message);
      }
    } catch (error) {
      console.error('Submit error:', error);
      Alert.alert('Error', 'An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    navigation.goBack();
  };

  // Get all images to display (existing + selected)
  const getAllImages = () => {
    const allImages = [];
    
    // Add existing images
    existingImages.forEach((url, index) => {
      allImages.push({
        type: 'existing',
        uri: url,
        index: index
      });
    });
    
    // Add selected images
    selectedImages.forEach((imageFile, index) => {
      allImages.push({
        type: 'selected',
        uri: imageFile.uri,
        imageFile: imageFile,
        index: index
      });
    });
    
    return allImages;
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#E8F4F3" />

      {/* Floating Language Switcher */}
      {/* <FloatingLanguageSwitcher position="topRight" /> */}
      {/* <View style={[styles.floatingContainer, { top: height * 0.06, right: 20 }]}>
      <LanguageSwitcher 
        iconSize={26}
        style={styles.floatingButton}
      />
    </View> */}

      {/* Modern Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Image source={images.back} style={styles.backIcon} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {isEditing ? t('addEvent.editTitle') : t('addEvent.title')}
        </Text>
        <View style={styles.headerRight}>
          {loading && <ActivityIndicator size="small" color="#4A9B8E" />}
        </View>
        <LanguageSwitcher
          iconSize={26}
          style={styles.floatingButton}
        />
      </View>

      <KeyboardAvoidingView
        style={styles.content}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >

        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >
          {/* Event Name */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>{t('addEvent.eventDetails')}</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t('addEvent.eventName')} *</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={[styles.modernInput, errors.name && styles.inputError]}
                  placeholder={t('addEvent.eventNamePlaceholder')}
                  placeholderTextColor="#999"
                  value={eventData.name}
                  onChangeText={(text) => handleInputChange('name', text)}
                  editable={!loading}
                  maxLength={100}
                />
              </View>
              {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.labelWithCounter}>
                <Text style={styles.inputLabel}>{t('addEvent.description')} *</Text>
                <Text style={styles.characterCounter}>
                  {eventData.description.length}/5000
                </Text>
              </View>
              <View style={[styles.inputWrapper, styles.multilineInputWrapper]}>
                <TextInput
                  style={[styles.modernTextArea, errors.description && styles.inputError]}
                  placeholder={t('addEvent.descriptionPlaceholder')}
                  placeholderTextColor="#999"
                  value={htmlToText(eventData.description)}
                  onChangeText={(text) => handleInputChange('description', text)}
                  multiline
                  numberOfLines={6}
                  textAlignVertical="top"
                  editable={!loading}
                  maxLength={5000}
                />
              </View>
              {errors.description && <Text style={styles.errorText}>{errors.description}</Text>}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t('addEvent.address')} *</Text>
              <View style={[styles.inputWrapper, styles.multilineInputWrapper]}>
                <Image source={images.location} style={styles.inputIcon} />
                <TextInput
                  style={[styles.modernInputWithIcon, errors.address && styles.inputError]}
                  placeholder={t('addEvent.addressPlaceholder')}
                  placeholderTextColor="#999"
                  value={eventData.address}
                  onChangeText={(text) => handleInputChange('address', text)}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  editable={!loading}
                  maxLength={200}
                />
              </View>
              {errors.address && <Text style={styles.errorText}>{errors.address}</Text>}
            </View>
          </View>

          <View style={styles.sectionContainer}>
            <Text style={styles.inputLabel}>{t('eventDetails.capacityOptional')}</Text>
            <View style={styles.inputWrapper}>
              <TextInput
                style={[styles.modernInputWithIcon, errors.capacity && styles.inputError]}
                accessibilityLabel={t('eventDetails.capacityOptional')}
                placeholder={t('eventDetails.capacityNotSet')}
                value={String(eventData.capacity)}
                onChangeText={text => handleInputChange('capacity', text)}
                keyboardType="number-pad"
                editable={!loading}
              />
            </View>
            <Text>{t('eventDetails.capacityHelp')}</Text>
            {errors.capacity && <Text style={styles.errorText}>{t('eventDetails.capacityInvalid')}</Text>}
          </View>

          {/* Location & Date Row */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>{t('addEvent.locationDate')}</Text>

            <View style={styles.rowContainer}>
              <View style={styles.halfColumn}>
                <Text style={styles.inputLabel}>{t('addEvent.city')} *</Text>
                <View style={styles.inputWrapper}>
                  <Image source={images.location} style={{
                    width: 20,
                    height: 20,
                    marginRight: 12,
                    tintColor: '#4A9B8E',
                    marginHorizontal: 10
                    //  marginLeft:10
                  }} />
                  <TextInput
                    style={[styles.cityInput, errors.city && styles.inputError]}
                    placeholder={t('addEvent.cityPlaceholder')}
                    placeholderTextColor="#999"
                    value={eventData.city}
                    onChangeText={(text) => handleInputChange('city', text)}
                    editable={!loading}
                  />
                </View>
                {errors.city && <Text style={styles.errorText}>{errors.city}</Text>}
              </View>

              <View style={styles.halfColumn}>
                <Text style={styles.inputLabel}>{t('addEvent.eventDate')} *</Text>
                <TouchableOpacity
                  style={[styles.modernDatePicker, errors.date && styles.inputError]}
                  onPress={() => setShowDatePicker(true)}
                  disabled={loading}
                >
                  <Image source={images.bookedEvents} style={styles.dateIcon} />
                  <Text style={[styles.datePickerText, !eventData.date && styles.placeholderText]}>
                    {eventData.date ? eventData.date : t('addEvent.selectDate')}
                  </Text>
                </TouchableOpacity>
                {errors.date && <Text style={styles.errorText}>{errors.date}</Text>}
              </View>
            </View>
          </View>

          {/* Category & Age Group Row */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>{t('addEvent.eventInfo')}</Text>

            <View style={styles.rowContainer}>
              <View style={styles.halfColumn}>
                <Text style={styles.inputLabel}>{t('addEvent.category')}</Text>
                <View style={styles.modernPickerContainer}>
                  <Picker
                    selectedValue={eventData.type}
                    onValueChange={(value) => handleInputChange('type', value)}
                    style={styles.modernPicker}
                    enabled={!loading}
                    mode="dropdown"
                  >
                    {eventCategories.map((category, index) => (
                      <Picker.Item key={index} label={translate(`${category.toLowerCase()}`)} value={category} />
                    ))}
                  </Picker>
                </View>
              </View>

              <View style={styles.halfColumn}>
                <Text style={styles.inputLabel}>{t('addEvent.ageGroup')}</Text>
                <View style={styles.modernPickerContainer}>
                  <Picker
                    selectedValue={eventData.ageGroup}
                    onValueChange={(value) => {
                      handleInputChange('ageGroup', value);
                      handleAgeGroupChange(value);
                    }}
                    style={styles.modernPicker}
                    enabled={!loading}
                    mode="dropdown"
                  >
                    {ageGroups.map((ageGroup, index) => (
                      <Picker.Item key={index} label={translate(`${ageGroup}`)} value={ageGroup} />
                    ))}
                  </Picker>
                </View>
              </View>
            </View>

            {/* Age Range Inputs */}
            <View style={styles.rowContainer}>
              <View style={styles.halfColumn}>
                <Text style={styles.inputLabel}>{t('addEvent.minAge')}</Text>
                <View style={styles.inputWrapper}>
                  <TextInput
                    style={[styles.modernInput, errors.minAge && styles.inputError]}
                    placeholder={t('addEvent.minAgePlaceholder')}
                    placeholderTextColor="#999"
                    value={eventData.minAge}
                    onChangeText={(text) => handleInputChange('minAge', text)}
                    keyboardType="numeric"
                    editable={!loading}
                    maxLength={3}
                  />
                </View>
                {errors.minAge && <Text style={styles.errorText}>{errors.minAge}</Text>}
              </View>

              <View style={styles.halfColumn}>
                <Text style={styles.inputLabel}>{t('addEvent.maxAge')}</Text>
                <View style={styles.inputWrapper}>
                  <TextInput
                    style={[styles.modernInput, errors.maxAge && styles.inputError]}
                    placeholder={t('addEvent.maxAgePlaceholder')}
                    placeholderTextColor="#999"
                    value={eventData.maxAge}
                    onChangeText={(text) => handleInputChange('maxAge', text)}
                    keyboardType="numeric"
                    editable={!loading}
                    maxLength={3}
                  />
                </View>
                {errors.maxAge && <Text style={styles.errorText}>{errors.maxAge}</Text>}
              </View>
            </View>
          </View>

          {/* Price Section */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>{t('addEvent.pricing')}</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>{t('addEvent.price')}</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={[styles.modernInput, errors.price && styles.inputError]}
                  placeholder={t('filters.pricePlaceholder')}
                  placeholderTextColor="#999"
                  value={eventData.price}
                  onChangeText={(text) => handleInputChange('price', text)}
                  keyboardType="numeric"
                  editable={!loading}
                />
              </View>
              {errors.price && <Text style={styles.errorText}>{errors.price}</Text>}
            </View>
          </View>

          {/* Multi-Image Upload Section */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>
              {t('addEvent.eventImage')} ({getAllImages().length}/3)
            </Text>

            {/* Display existing and selected images */}
            {getAllImages().length > 0 && (
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false}
                style={styles.imagesScrollView}
                contentContainerStyle={styles.imagesContainer}
              >
                {getAllImages().map((image, index) => (
                  <View key={`${image.type}-${image.index}`} style={styles.imageItemContainer}>
                    <Image
                      source={{ uri: image.uri }}
                      style={styles.selectedImageItem}
                      resizeMode="cover"
                    />
                    <TouchableOpacity
                      style={styles.removeImageButton}
                      onPress={() => {
                        if (image.type === 'existing') {
                          removeExistingImage(image.index);
                        } else {
                          removeSelectedImage(image.index);
                        }
                      }}
                      disabled={loading}
                    >
                      <Image source={images.remove} style={styles.removeImageIcon} />
                    </TouchableOpacity>
                    {image.type === 'existing' && (
                      <View style={styles.existingImageBadge}>
                        <Text style={styles.existingImageText}>Existing</Text>
                      </View>
                    )}
                  </View>
                ))}
              </ScrollView>
            )}

            {/* Add new image button */}
            {getAllImages().length < 3 && (
              <TouchableOpacity
                style={[
                  styles.modernImageUpload,
                  getAllImages().length > 0 && styles.addMoreImageUpload
                ]}
                onPress={handleImageSelect}
                disabled={loading}
              >
                <View style={styles.uploadIconContainer}>
                  <Image source={images.addimage} style={styles.uploadIcon} />
                </View>
                <Text style={styles.modernUploadText}>
                  {getAllImages().length > 0 ? 'Add Another Image' : t('filters.addImage')}
                </Text>
                <Text style={styles.modernUploadSubtext}>
                  {t('filters.addImageSubtext')}
                </Text>
              </TouchableOpacity>
            )}

            {/* Image info for selected images */}
            {selectedImages.length > 0 && (
              <View style={styles.imageInfoContainer}>
                {selectedImages.map((image, index) => (
                  <Text key={index} style={styles.modernImageInfoText}>
                    {image.fileName} • {ImageUploadService.formatFileSize(image.fileSize)}
                  </Text>
                ))}
              </View>
            )}
          </View>
        </ScrollView>

        {/* Date Picker Modal */}
        <DatePicker
          modal
          open={showDatePicker}
          date={selectedDate}
          mode="date"
          title={t('addEvent.selectDate')}
          confirmText={t('common.done')}
          cancelText={t('common.cancel')}
          minimumDate={new Date()} // Prevent selecting past dates
          maximumDate={new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)} // Max 1 year ahead
          onConfirm={handleDateSelect}
          onCancel={() => setShowDatePicker(false)}
          theme="auto"
        />

        {/* Modern Submit Button */}
        <View style={styles.modernButtonContainer}>
          <TouchableOpacity
            style={[styles.modernSubmitButton, loading && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.modernSubmitText}>
                {isEditing ? t('filters.update') : t('filters.publish')}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const isTablet = width >= 768;
const statusBarHeight = Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 0;
const cardSpacing = width * 0.05;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  // Modern Header matching HomeScreen
  header: {
    backgroundColor: '#E8F4F3',
    paddingHorizontal: cardSpacing,
    paddingTop: statusBarHeight + 15,
    paddingBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
    justifyContent: 'space-between',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  backButton: {
    padding: 8,
  },
  floatingContainer: {
    position: 'absolute',
    zIndex: 1000,
    elevation: 10,
  },
  floatingButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 25,
    paddingHorizontal: 12,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(74, 155, 142, 0.1)',
  },
  backIcon: {
    width: 30,
    height: 30,
    tintColor: '#333',
  },
  headerTitle: {
    fontSize: isTablet ? 24 : 20,
    fontFamily: 'Poppins-Bold',
    color: '#333',
    flex: 1,
    textAlign: 'center',
  },
  headerRight: {
    width: 40,
    alignItems: 'flex-end',
  },
  content: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  // Section-based layout
  sectionContainer: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: cardSpacing,
    marginTop: 20,
    borderRadius: 15,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Poppins-Bold',
    color: '#333',
    marginBottom: 20,
  },
  // Row and column layouts
  rowContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfColumn: {
    flex: 0.48,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontFamily: 'Poppins-SemiBold',
    color: '#333',
    marginBottom: 8,
  },
  labelWithCounter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  characterCounter: {
    fontSize: 12,
    fontFamily: 'Poppins-Regular',
    color: '#666',
  },
  inputWrapper: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E1E5E9',
    flexDirection: 'row',
    alignItems: 'center',
  },
  multilineInputWrapper: {
    alignItems: 'flex-start',
  },
  modernInput: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontFamily: "Poppins-Regular",
    color: '#333',
    backgroundColor: 'transparent',
  },
  cityInput: {
    flex: 1,
    width: 0,
    minWidth: 0,
    paddingHorizontal: 0,
    paddingVertical: 14,
    fontSize: 16,
    fontFamily: 'Poppins-Regular',
    color: '#333',
    backgroundColor: 'transparent',
  },
  modernTextArea: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontFamily: "Poppins-Regular",
    color: '#333',
    backgroundColor: 'transparent',
    minHeight: 100,
    textAlignVertical: 'top',
  },
  modernInputWithIcon: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 16,
    paddingVertical: 14,
    paddingLeft: 50, // Space for icon
    fontSize: 16,
    fontFamily: "Poppins-Regular",
    color: '#333',
    backgroundColor: 'transparent',
    minHeight: 80, // Taller for multiline address
    textAlignVertical: 'top',
  },
  inputIcon: {
    position: 'absolute',
    left: 16,
    top: 18,
    width: 20,
    height: 20,
    tintColor: '#4A9B8E',
    zIndex: 1,
  },
  inputError: {
    borderColor: '#E74C3C',
    backgroundColor: '#FDF2F2',
  },
  errorText: {
    color: '#E74C3C',
    fontSize: 12,
    fontFamily: 'Poppins-Medium',
    marginTop: 4,
  },
  // Modern date picker
  modernDatePicker: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E1E5E9',
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 50,
  },
  dateIcon: {
    width: 20,
    height: 20,
    marginRight: 12,
    tintColor: '#4A9B8E',
  },
  datePickerText: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Poppins-Regular",
    color: '#333',
  },
  placeholderText: {
    color: '#999',
  },
  // Modern picker
  modernPickerContainer: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E1E5E9',
    overflow: 'hidden',
  },
  modernPicker: {
    height: 50,
    color: '#333',
  },
  // Modern image upload
  modernImageUpload: {
    borderWidth: 2,
    borderColor: '#4A9B8E',
    borderStyle: 'dashed',
    borderRadius: 15,
    paddingVertical: 40,
    alignItems: 'center',
    backgroundColor: '#F8FFFE',
  },
  uploadIconContainer: {
    width: 60,
    height: 60,
    backgroundColor: '#E8F4F3',
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  uploadIcon: {
    width: 30,
    height: 30,
    tintColor: '#4A9B8E',
  },
  modernUploadText: {
    fontSize: 16,
    fontFamily: 'Poppins-SemiBold',
    color: '#4A9B8E',
    marginBottom: 8,
  },
  modernUploadSubtext: {
    fontSize: 14,
    fontFamily: "Poppins-Regular",
    color: '#666',
    textAlign: 'center',
  },
  // Selected image display
  modernImageContainer: {
    position: 'relative',
    alignSelf: 'center',
    borderRadius: 15,
    overflow: 'hidden',
  },
  modernSelectedImage: {
    width: width * 0.8,
    height: 200,
    borderRadius: 15,
  },
  modernRemoveButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(231, 76, 60, 0.9)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modernChangeButton: {
    position: 'absolute',
    top: 10,
    right: 60,
    backgroundColor: 'rgba(74, 155, 142, 0.9)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeIcon: {
    width: 25,
    height: 25,
    tintColor: '#FFFFFF',
  },
  editIcon: {
    width: 25,
    height: 25,
    tintColor: '#FFFFFF',
  },
  modernImageInfo: {
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F0F0F0',
    borderRadius: 8,
    alignSelf: 'center',
  },
  modernImageInfoText: {
    fontSize: 12,
    fontFamily: 'Poppins-Light',
    color: '#666',
    textAlign: 'center',
  },
  // Multi-image styles
  imagesScrollView: {
    marginBottom: 15,
  },
  imagesContainer: {
    paddingHorizontal: 5,
  },
  imageItemContainer: {
    position: 'relative',
    marginRight: 15,
    borderRadius: 12,
    overflow: 'hidden',
  },
  selectedImageItem: {
    width: 120,
    height: 120,
    borderRadius: 12,
    backgroundColor: '#F8F9FA',
  },
  removeImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(231, 76, 60, 0.9)',
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeImageIcon: {
    width: 16,
    height: 16,
    tintColor: '#FFFFFF',
  },
  existingImageBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: 'rgba(74, 155, 142, 0.9)',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  existingImageText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontFamily: 'Poppins-SemiBold',
  },
  addMoreImageUpload: {
    marginTop: 10,
    paddingVertical: 20,
  },
  imageInfoContainer: {
    marginTop: 10,
  },
  // Modern submit button
  modernButtonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: cardSpacing,
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: '#E1E5E9',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  modernSubmitButton: {
    backgroundColor: '#4A9B8E',
    borderRadius: 25,
    paddingVertical: 18,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#4A9B8E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  submitButtonDisabled: {
    backgroundColor: '#CCCCCC',
    elevation: 0,
    shadowOpacity: 0,
  },
  modernSubmitText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: 'Poppins-Bold',
  },
});

export default AddEventScreen;
