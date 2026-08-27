import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  StatusBar,
  SafeAreaView,
  Image,
  ImageBackground,
  Platform,
  RefreshControl,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import DatePicker from 'react-native-date-picker';
import { useTranslation } from 'react-i18next';
import { useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';

import EventCard from '../components/EventCard';
import ModernDropdown from '../components/ModernDropdown';
import FirebaseDebugger from '../components/FirebaseDebugger';
import FilterModal from '../components/FilterModal';
import HorizontalFilters from '../components/HorizontalFilters';
import EventDetailModal from '../components/EventDetailModal';
import { COLORS, FONTS, FONT_SIZES, SPACING, BORDER_RADIUS, SHADOWS } from '../constants/theme';
import { images } from '../assets';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { InlineLanguageButton } from '../components';
import EventService from '../services/EventService';
import FilterService from '../services/FilterService';
import UserService from '../services/UserService';
import { canDeleteEvent, canEditEvent } from '../constants/accessControl';

const { width, height } = Dimensions.get('window');

// Dynamic calculations for responsive design
const isTablet = width >= 768;
const isSmallScreen = height < 700;
const isLargeScreen = height > 900;
const statusBarHeight = Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 0;
const headerPaddingTop = Platform.OS === 'ios' ? 0 : 20;
const searchBarMargin = height * 0.02; // 2% of screen height
const cardSpacing = width * 0.05; // 5% of screen width

// Responsive header height
const headerHeight = isSmallScreen ? height * 0.25 : isTablet ? height * 0.3 : height * 0.28;

const HomeScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const { translate } = useLanguage();
  const { user, isAuthenticated } = useAuth();

  // State for search and filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedAge, setSelectedAge] = useState('');
  const [selectedDate, setSelectedDate] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const [activeFilters, setActiveFilters] = useState({});
  const [sortBy, setSortBy] = useState(t('common.latest'));

  // State for events
  const [events, setEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showEventDetail, setShowEventDetail] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);

  // Filter data
  const [categories, setCategories] = useState([]);
  const [ages, setAgeGroups] = useState([]);
  
  // Sort options - dynamically translated
  const sortOptions = [t('common.latest'), t('common.oldest')];

  // Load data on screen focus
  useFocusEffect(
    useCallback(() => {
      loadHomeData();
    }, [])
  );

  // Load events on component mount and set up real-time listener
  useEffect(() => {
    console.log('Setting up real-time events listener...');

    const unsubscribe = EventService.listenToEvents(
      (eventsData) => {
        console.log('Received events data:', JSON.stringify(eventsData[0]));
        setEvents(eventsData);
        // Apply all current filters to new events data
        applyFilters(eventsData, searchQuery, selectedCategory, selectedAge);
        setLoading(false);
      },
      (error) => {
        console.error('Events listener error:', error);
        setLoading(false);
        Alert.alert('Error', 'Failed to load events. Please try again.');
      },
      user,
    );

    return () => {
      console.log('Cleaning up events listener...');
      unsubscribe();
    };
  }, [user?.organizerId, user?.role]);

  /**
   * Load all home screen data
   */
  const loadHomeData = async () => {
    try {
      await loadFilterData();
    } catch (error) {
      console.error('Load home data error:', error);
    }
  };

  /**
   * Load filter data (categories and ages)
   */
  const loadFilterData = async () => {
    try {
      const eventCategories = EventService.getEventCategories();
      const ageGroups = EventService.getAgeGroups();
      setCategories(eventCategories);
      setAgeGroups(ageGroups)

    } catch (error) {
      console.error('Load filter data error:', error);
    }
  };

  /**
   * Apply sorting to events
   */
  const applySorting = (eventsToSort, sortType) => {
    if (!eventsToSort || eventsToSort.length === 0) return eventsToSort;

    const sorted = [...eventsToSort];
    
    // Debug: Log first few events to understand data structure
    if (sorted.length > 0) {
      console.log('Sorting events with type:', sortType);
      console.log('First event sample:', {
        id: sorted[0].id,
        name: sorted[0].name,
        date: sorted[0].date,
        createdAt: sorted[0].createdAt,
        timestamp: sorted[0].timestamp
      });
    }

    // Normalize sort type to lowercase for comparison
    const normalizedSortType = sortType?.toLowerCase();

    switch (normalizedSortType) {
      case 'latest':
        return sorted.sort((a, b) => {
          // First try to sort by creation timestamp (for newly created events)
          const timeA = a.createdAt || a.timestamp || a.created_at;
          const timeB = b.createdAt || b.timestamp || b.created_at;
          
          if (timeA && timeB) {
            const dateTimeA = new Date(timeA);
            const dateTimeB = new Date(timeB);
            if (!isNaN(dateTimeA.getTime()) && !isNaN(dateTimeB.getTime())) {
              if (dateTimeA.getTime() !== dateTimeB.getTime()) {
                return dateTimeB - dateTimeA; // Newest first
              }
            }
          }
          
          // If no creation timestamp or they're equal, sort by event date
          const dateA = new Date(a.date?.split('/').reverse().join('-') || 0);
          const dateB = new Date(b.date?.split('/').reverse().join('-') || 0);
          
          // If dates are equal, sort by ID (newer IDs first)
          if (dateA.getTime() === dateB.getTime()) {
            return (b.id || '').localeCompare(a.id || '');
          }
          
          return dateB - dateA; // Newest event date first
        });
      case 'oldest':
        return sorted.sort((a, b) => {
          // Sort by event date (oldest first)
          const dateA = new Date(a.date?.split('/').reverse().join('-') || 0);
          const dateB = new Date(b.date?.split('/').reverse().join('-') || 0);
          
          // If dates are equal, sort by ID (older IDs first)
          if (dateA.getTime() === dateB.getTime()) {
            return (a.id || '').localeCompare(b.id || '');
          }
          
          return dateA - dateB; // Oldest event date first
        });
      case 'name':
        return sorted.sort((a, b) => {
          const nameA = (a.name || '').toLowerCase();
          const nameB = (b.name || '').toLowerCase();
          return nameA.localeCompare(nameB);
        });
      case 'price':
        return sorted.sort((a, b) => {
          const priceA = parseFloat(a.price) || 0;
          const priceB = parseFloat(b.price) || 0;
          return priceA - priceB;
        });
      default:
        return sorted;
    }
  };

  /**
   * Apply filters to events - Fixed for multiple filter combinations
   */
  const applyFilters = (eventsToFilter = events, search = searchQuery, category = selectedCategory, ageGroup = selectedAge, additionalFilters = {}) => {
    // Combine all filter sources properly
    const combinedFilters = {
      search: search || '',
      category: category || '',
      ageGroup: ageGroup || '',
      // Add activeFilters from modal (date, ageGroup, etc.)
      ...activeFilters,
      // Override with any additional filters passed
      ...additionalFilters
    };

    console.log('Applying combined filters:', combinedFilters);
    console.log('Events to filter:', eventsToFilter.length);

    const filtered = FilterService.filterEvents(eventsToFilter, combinedFilters);
    console.log('Filtered events result:', filtered.length);

    // Apply sorting
    const sorted = applySorting(filtered, sortBy);
    setFilteredEvents(sorted);
  };

  /**
   * Handle search text change
   */
  const handleSearch = (text) => {
    setSearchQuery(text);
    applyFilters(events, text, selectedCategory, selectedAge);
  };

  /**
   * Handle category filter change - Fixed for combination with other filters
   */
  const handleCategoryFilter = (category) => {
    setSelectedCategory(category);
    // Apply all filters including active modal filters
    applyFilters(events, searchQuery, category, selectedAge);
  };

  /**
   * Handle age filter change - Fixed for combination with other filters
   */
  const handleAgeFilter = (age) => {
    setSelectedAge(age);
    // Apply all filters including active modal filters
    applyFilters(events, searchQuery, selectedCategory, age);
  };

  /**
   * Handle sort change
   */
  const handleSortChange = (sortType) => {
    setSortBy(sortType);
    // Re-apply filters with new sorting
    applyFilters(events, searchQuery, selectedCategory, selectedAge);
  };

  /**
   * Get sort label for display
   */
  const getSortLabel = () => {
    if (!sortBy) return 'Sort';
    return `Sort: ${sortBy}`;
  };

  /**
   * Handle date filter change
   */
  const handleDateFilter = (date) => {
    console.log('HomeScreen: Date selected:', date.toDateString());
    setSelectedDate(date);
    setShowDatePicker(false);

    // Update active filters with the selected date
    const updatedFilters = { ...activeFilters, date };
    setActiveFilters(updatedFilters);

    console.log('HomeScreen: Applying date filter with updated filters:', updatedFilters);

    // Apply all filters including the new date filter
    applyFilters(events, searchQuery, selectedCategory, selectedAge, updatedFilters);
  };

  /**
   * Format date for display
   */
  const formatDate = (date) => {
    if (!date) return t('filters.date');
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  /**
   * Clear all filters
   */
  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('');
    setSelectedAge('');
    setSelectedDate(null);
    setSortBy(t('common.latest'));
    setActiveFilters({});
    setFilteredEvents(events);
  };

  /**
   * Handle filter modal apply - Fixed for proper filter combination
   */
  const handleApplyFilters = (filters) => {
    console.log('Applying modal filters:', filters);
    setActiveFilters(filters);

    // Re-apply all filters including the new ones from modal
    applyFilters(events, searchQuery, selectedCategory, selectedAge, filters);
  };

  /**
   * Get active filter count
   */
  const getActiveFilterCount = () => {
    let count = 0;
    if (searchQuery) count++;
    if (selectedCategory) count++;
    if (selectedAge) count++;
    if (selectedDate) count++;
    if (activeFilters.date) count++;
    if (activeFilters.category) count++;
    if (activeFilters.ageGroup) count++;
    return count;
  };

  /**
   * Check if any filters are active
   */
  const hasActiveFilters = () => {
    return searchQuery || selectedCategory || selectedAge || selectedDate ||
      activeFilters.date || activeFilters.category || activeFilters.ageGroup;
  };

  /**
   * Handle pull to refresh
   */
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadHomeData();
      // Events will be updated via the real-time listener
    } catch (error) {
      console.error('Refresh error:', error);
    } finally {
      setRefreshing(false);
    }
  };

  /**
   * Navigate to event details
   */
  const handleEventPress = (event) => {
    navigation.navigate('EventDetails', { event });
  };

  /**
   * Navigate to add event screen
   */
  const handleAddEvent = () => {
    navigation.navigate('AddEvent');
  };

  /**
   * Navigate to profile screen
   */
  const handleProfilePress = () => {
    navigation.navigate('Profile');
  };

  /**
   * Handle event editing
   */
  const handleEditEvent = (event) => {
    navigation.navigate('AddEvent', {
      event: event,
      isEditing: true
    });
  };

  /**
   * Handle event deletion
   */
  const handleDeleteEvent = (event) => {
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
              const result = await EventService.deleteEvent(event.id, user);
              if (result.success) {
                Alert.alert('Success', 'Event deleted successfully');
              } else {
                Alert.alert('Error', result.message);
              }
            } catch (error) {
              Alert.alert('Error', 'Failed to delete event');
            }
          },
        },
      ]
    );
  };

  /**
   * Render event item
   */
  const renderEventItem = ({ item }) => (
    <EventCard
      event={item}
      onPress={() => handleEventPress(item)}
      onEdit={isAuthenticated && canEditEvent(user) ? () => handleEditEvent(item) : null}
      onDelete={isAuthenticated && canDeleteEvent(user) ? () => handleDeleteEvent(item) : null}
      translate={translate}
    />
  );

  if (loading) {
    return (
      <View style={styles.loadingScreenContainer}>
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
        <ImageBackground
          source={images.kids}
          style={styles.loadingImageBackground}
          resizeMode="cover"
        >
          <View style={styles.loadingOverlay} />
          <View style={styles.loadingContent}>
            <ActivityIndicator size="large" color={COLORS.white} />
            <Text style={styles.loadingText}>{t('common.loading')}</Text>
          </View>
        </ImageBackground>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />


      {/* Header Section with Kids.png Background */}
      <View style={styles.headerBackground}>
        <ImageBackground
          source={images.kids}
          style={styles.headerImageBackground}
          resizeMode="cover"
        >
          <View style={styles.headerOverlay} />

          {/* Header with User Profile */}
          <View style={styles.header}>
            <View style={styles.userSection}>
              <View style={styles.userInfo}>
                <View style={styles.userDetails}>
                  <Text style={styles.greeting}>{t('common.hello')},</Text>
                  <Text style={styles.userName}>
                    {user?.getDisplayName()?.toUpperCase() || 'admin'.toUpperCase()}
                  </Text>
                </View>
              </View>

              {/* Profile Image and Language Button in Row */}
              <View style={styles.profileRow}>
                <TouchableOpacity onPress={handleProfilePress} style={styles.avatarContainer}>
                  {user?.profileImage ? (
                    <Image source={{ uri: user.profileImage }} style={styles.avatar} />
                  ) : (
                    <View style={styles.avatarPlaceholder}>
                      <Text style={styles.avatarText}>
                        {user?.getInitials() || 'YC'}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>

                <InlineLanguageButton />
              </View>
            </View>

            {/* Search Bar */}
            <View style={styles.searchContainer}>
              <View style={styles.searchBar}>
                {/* <Icon name="search" size={24} color="#7BA7A7" style={styles.searchIcon} /> */}
                <Image source={images.search} style={{
                  width: 20,
                  height: 20,
                  tintColor: '#4A9B8E',
                  //  marginHorizontal:5
                  //  marginLeft:10
                }} />
                <TextInput
                  style={styles.searchInput}
                  placeholder={t('home.searchPlaceholder')}
                  placeholderTextColor="#7BA7A7"
                  value={searchQuery}
                  onChangeText={handleSearch}
                />
                {searchQuery ? (
                  <TouchableOpacity onPress={() => handleSearch('')}>
                    {/* <Icon name="clear" size={20} color="#7BA7A7" /> */}
                    <Image source={images.remove} style={{
                      width: 20,
                      height: 20,
                      marginRight: 12,
                      tintColor: "#7BA7A7",
                      marginHorizontal: 10
                      //  marginLeft:10
                    }} />
                  </TouchableOpacity>
                ) : null}
              </View>

            </View>
          </View>
        </ImageBackground>
      </View>

      {/* Main Content Area with White Background */}
      <View style={styles.mainContent}>
        {/* Filters - Horizontal Scrollable Row */}
        {showFilters && (
          <View style={styles.filtersContainer}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filtersScrollContent}
            >
              {/* Category Filter */}
              <View style={styles.filterItemHorizontal}>
                <ModernDropdown
                  data={categories}
                  selectedValue={selectedCategory}
                  onSelect={handleCategoryFilter}
                  placeholder={t('filters.category')}
                  style={[
                    styles.dropdown,
                    selectedCategory && styles.dropdownActive
                  ]}
                />
              </View>

              {/* Age Group Filter */}
              <View style={styles.filterItemHorizontal}>
                <ModernDropdown
                  data={ages}
                  selectedValue={selectedAge}
                  onSelect={handleAgeFilter}
                  placeholder={t('filters.ageGroup')}
                  style={[
                    styles.dropdown,
                    selectedAge && styles.dropdownActive
                  ]}
                />
              </View>

              {/* Date Filter */}
              <View style={styles.filterItemHorizontal}>
                <TouchableOpacity
                  style={[
                    styles.dropdown,
                    selectedDate && styles.dropdownActive
                  ]}
                  onPress={() => setShowDatePicker(true)}
                >
                  <Text style={[
                    styles.dropdownText,
                  ]}>
                    {formatDate(selectedDate)}
                  </Text>
                  <Image source={images.back} style={{
                    width: 20,
                    height: 20,
                    tintColor: COLORS.primary,
                    marginHorizontal: 5,
                    transform: [{ rotate: showDatePicker ? '-270deg' : '270deg' }]
                  }} />
                </TouchableOpacity>
              </View>

              {/* Sort Filter */}
              <View style={styles.filterItemHorizontal}>
                <ModernDropdown
                  data={sortOptions}
                  selectedValue={sortBy}
                  onSelect={handleSortChange}
                  placeholder={t('home.filters.sort')}
                  style={[
                    styles.dropdown,
                    sortBy && styles.dropdownActive
                  ]}
                />
              </View>
            </ScrollView>
          </View>
        )}

        {/* Events List */}
        <View style={styles.eventsContainer}>
          <View style={styles.eventsHeader}>
            <Text style={[styles.eventsTitle]}>
              {t('home.eventsFound', { count: filteredEvents.length })}
            </Text>
            {hasActiveFilters() && (
              <TouchableOpacity onPress={clearFilters}>
                <Text style={styles.clearText}>{t('home.clearAll')}</Text>
              </TouchableOpacity>
            )}
          </View>

          <FlatList
            data={filteredEvents}
            renderItem={renderEventItem}
            keyExtractor={(item, index) => item.id?.toString() || `event-${index}`}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.eventsList}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[COLORS.primary]}
                tintColor={COLORS.primary}
              />
            }
            ListEmptyComponent={() => (
              <View style={styles.emptyState}>
                {/* <Icon name="event" size={64} color={COLORS.textSecondary} /> */}
                <Image source={images.noEvents} style={{
                  width: 64,
                  height: 64,
                  //  marginRight: 12,
                  tintColor: COLORS.textSecondary,
                  //  marginHorizontal:10
                  //  marginLeft:10
                }} />
                <Text style={styles.emptyStateTitle}>{t('home.noEventsTitle')}</Text>
                <Text style={styles.emptyStateSubtitle}>
                  {hasActiveFilters()
                    ? t('home.noEventsSubtitle')
                    : t('home.noEventsEmpty')
                  }
                </Text>
              </View>
            )}
          />
        </View>
      </View>

      {/* Date Picker Modal */}
      <DatePicker
        modal
        open={showDatePicker}
        date={selectedDate || new Date()}
        mode="date"
        minimumDate={new Date()}
        onConfirm={handleDateFilter}
        onCancel={() => setShowDatePicker(false)}
        title={t('filters.selectEventDate') || 'Select Event Date'}
        confirmText={t('common.confirm') || 'Confirm'}
        cancelText={t('common.cancel') || 'Cancel'}
      />

      {/* Event Detail Modal */}
      <EventDetailModal
        visible={showEventDetail}
        event={selectedEvent}
        onClose={() => {
          setShowEventDetail(false);
          setSelectedEvent(null);
        }}
        translate={t}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  headerBackground: {
    // Header section with Kids.png background
  },
  headerImageBackground: {
    width: '100%',
    height: headerHeight,
  },
  headerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.4)', // Dark overlay for content readability
  },
  mainContent: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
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
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: Platform.OS === 'ios' ? (isSmallScreen ? 40 : 50) : StatusBar.currentHeight + (isSmallScreen ? 10 : 20),
    paddingBottom: isSmallScreen ? SPACING.md : SPACING.lg,
    flex: 1,
    justifyContent: 'space-between',
  },
  userSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: isSmallScreen ? SPACING.md : SPACING.lg,
  },
  userInfo: {
    flex: 1,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: SPACING.md,
  },
  avatarContainer: {
    elevation: 9,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  avatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#7BA7A7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Poppins-Bold',
  },
  userDetails: {
    flex: 1,
  },
  greeting: {
    fontSize: isSmallScreen ? FONT_SIZES.md : FONT_SIZES.lg,
    color: 'rgba(255, 255, 255, 0.9)',
    fontFamily: "Poppins-Regular",
    marginBottom: 4,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  userName: {
    fontSize: isSmallScreen ? FONT_SIZES.xl : FONT_SIZES.xxxl,
    fontFamily: 'Poppins-Bold',
    color: COLORS.white,
    lineHeight: isSmallScreen ? 28 : 36,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 25,
    paddingHorizontal: SPACING.lg,
    height: isSmallScreen ? 48 : 56,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderColor: COLORS.primary,
    borderWidth: 0.5
  },
  searchIcon: {
    marginRight: SPACING.md,
  },
  searchInput: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    color: '#2C3E50',
    fontFamily: "Poppins-Regular",
  },
  filtersContainer: {
    paddingVertical: isSmallScreen ? SPACING.sm : SPACING.md,
    borderTopWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: COLORS.white,
  },
  filtersScrollContent: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
    alignItems: 'center',
  },
  filterItemHorizontal: {
    minWidth: 120, // Minimum width for filters
  },
  filterLabel: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Poppins-Medium',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.secondary,
    borderRadius: BORDER_RADIUS.xl,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    minHeight: isSmallScreen ? 40 : 48,
    minWidth: 100,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  dropdownActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
    borderWidth: 1, // Keep same border width as non-selected
    // Remove shadow from selected filter
    shadowColor: 'transparent',
    shadowOffset: {
      width: 0,
      height: 0,
    },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  dropdownIcon: {
    marginRight: SPACING.sm,
  },
  dropdownText: {
    fontSize: isSmallScreen ? FONT_SIZES.xs : FONT_SIZES.sm,
    fontFamily: "Poppins-Regular",
    color: COLORS.primary,
    marginRight: SPACING.xs,
  },
  dropdownTextActive: {
    color: COLORS.primary,
    fontFamily: 'Poppins-Medium',
  },
  clearDateButton: {
    marginLeft: SPACING.sm,
    padding: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
  },
  clearFiltersButton: {
    alignSelf: 'center',
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
    backgroundColor: "#EE4B2B",
    borderRadius: BORDER_RADIUS.md,
    marginTop: SPACING.sm,
  },
  clearFiltersText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Poppins-Medium',
  },
  eventsContainer: {
    flex: 1,
    paddingHorizontal: isSmallScreen ? SPACING.md : SPACING.lg,
  },
  eventsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: isSmallScreen ? SPACING.xs : SPACING.sm,
  },
  eventsTitle: {
    fontSize: isSmallScreen ? FONT_SIZES.md : FONT_SIZES.lg,
    fontFamily: 'Poppins-Bold',
    color: '#2C3E50',
    marginTop:SPACING.xs
  },
  clearText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Poppins-Medium',
    color: COLORS.red,
  },
  eventsList: {
    paddingBottom: SPACING.md,
    paddingTop: SPACING.xs,
    flexGrow: 1,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyStateTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Poppins-Bold',
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
  },
  emptyStateSubtitle: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    fontFamily: "Poppins-Regular",
    marginTop: SPACING.xs,
    textAlign: 'center',
  },
});

export default HomeScreen;
