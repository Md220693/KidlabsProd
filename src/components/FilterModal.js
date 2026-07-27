import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ScrollView,
  Platform,
  FlatList,
  Animated,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import DatePicker from 'react-native-date-picker';
import Icon from 'react-native-vector-icons/MaterialIcons';

import { COLORS, FONTS, FONT_SIZES, SPACING, BORDER_RADIUS, SHADOWS } from '../constants/theme';
import EventService from '../services/EventService';

const { width, height } = Dimensions.get('window');

const FilterModal = ({ 
  visible, 
  onClose, 
  onApplyFilters, 
  initialFilters = {},
  focusedFilter = null 
}) => {
  const { t } = useTranslation();

  // Filter states
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedAgeGroup, setSelectedAgeGroup] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Data states
  const [categories, setCategories] = useState([]);
  const [ageGroups, setAgeGroups] = useState([]);

  // Dropdown states
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showAgeDropdown, setShowAgeDropdown] = useState(false);

  // Animation values
  const [categoryDropdownAnim] = useState(new Animated.Value(0));
  const [ageDropdownAnim] = useState(new Animated.Value(0));

  // Initialize with existing filters
  useEffect(() => {
    if (initialFilters) {
      setSelectedDate(initialFilters.date || null);
      setSelectedCategory(initialFilters.category || '');
      setSelectedAgeGroup(initialFilters.ageGroup || '');
    }
  }, [initialFilters]);

  // Load filter data
  useEffect(() => {
    loadFilterData();
  }, []);

  // Auto-focus on specific filter when modal opens
  useEffect(() => {
    if (visible && focusedFilter) {
      setTimeout(() => {
        switch (focusedFilter) {
          case 'category':
            toggleCategoryDropdown();
            break;
          case 'ageGroup':
            toggleAgeDropdown();
            break;
          case 'date':
            setShowDatePicker(true);
            break;
        }
      }, 300); // Small delay to allow modal animation to complete
    }
  }, [visible, focusedFilter]);

  const loadFilterData = async () => {
    try {
      console.log('FilterModal: Loading real-time filter data...');
      
      // Fetch real-time data from EventService (same as AddEventScreen)
      const eventCategories = EventService.getEventCategories();
      const eventAgeGroups = EventService.getAgeGroups();
      
      console.log('FilterModal: Categories loaded:', eventCategories);
      console.log('FilterModal: Age groups loaded:', eventAgeGroups);
      
      setCategories(eventCategories);
      setAgeGroups(eventAgeGroups);
    } catch (error) {
      console.error('FilterModal: Error loading filter data:', error);
      // Set fallback data
      setCategories(['Eventi', 'Workshop', 'Party', 'Educational']);
      setAgeGroups(['All Ages', '0-3 years', '3-6 years', '6-12 years', '12+ years', 'Adults only']);
    }
  };

  const handleDateSelect = (date) => {
    setSelectedDate(date);
    setShowDatePicker(false);
  };

  // Dropdown animation functions
  const toggleCategoryDropdown = () => {
    const toValue = showCategoryDropdown ? 0 : 1;
    setShowCategoryDropdown(!showCategoryDropdown);
    
    Animated.spring(categoryDropdownAnim, {
      toValue,
      useNativeDriver: false,
      tension: 100,
      friction: 8,
    }).start();
  };

  const toggleAgeDropdown = () => {
    const toValue = showAgeDropdown ? 0 : 1;
    setShowAgeDropdown(!showAgeDropdown);
    
    Animated.spring(ageDropdownAnim, {
      toValue,
      useNativeDriver: false,
      tension: 100,
      friction: 8,
    }).start();
  };

  const handleCategorySelect = (category) => {
    setSelectedCategory(category);
    toggleCategoryDropdown();
  };

  const handleAgeGroupSelect = (ageGroup) => {
    setSelectedAgeGroup(ageGroup);
    toggleAgeDropdown();
  };

  const formatDate = (date) => {
    if (!date) return '';
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const handleApplyFilters = () => {
    const filters = {
      date: selectedDate,
      category: selectedCategory,
      ageGroup: selectedAgeGroup,
    };
    onApplyFilters(filters);
    onClose();
  };

  const handleResetFilters = () => {
    setSelectedDate(null);
    setSelectedCategory('');
    setSelectedAgeGroup('');
    // Close any open dropdowns
    setShowCategoryDropdown(false);
    setShowAgeDropdown(false);
    categoryDropdownAnim.setValue(0);
    ageDropdownAnim.setValue(0);
  };

  const handleModalClose = () => {
    // Close any open dropdowns before closing modal
    setShowCategoryDropdown(false);
    setShowAgeDropdown(false);
    categoryDropdownAnim.setValue(0);
    ageDropdownAnim.setValue(0);
    onClose();
  };

  const hasActiveFilters = selectedDate || selectedCategory || selectedAgeGroup;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleModalClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t('filters.title')}</Text>
            <TouchableOpacity onPress={handleModalClose} style={styles.closeButton}>
              <Icon name="close" size={24} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          {/* Content */}
          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            
            {/* Date Filter */}
            <View style={styles.filterSection}>
              <Text style={styles.filterSectionTitle}>{t('filters.date')}</Text>
              <TouchableOpacity
                style={[styles.filterButton, selectedDate && styles.filterButtonActive]}
                onPress={() => setShowDatePicker(true)}
              >
                <Icon 
                  name="event" 
                  size={20} 
                  color={selectedDate ? COLORS.white : COLORS.primary} 
                />
                <Text style={[
                  styles.filterButtonText,
                  selectedDate && styles.filterButtonTextActive
                ]}>
                  {selectedDate ? formatDate(selectedDate) : t('filters.selectDate')}
                </Text>
                {selectedDate && (
                  <TouchableOpacity
                    onPress={() => setSelectedDate(null)}
                    style={styles.clearFilterButton}
                  >
                    <Icon name="clear" size={16} color={COLORS.white} />
                  </TouchableOpacity>
                )}
              </TouchableOpacity>
            </View>

            {/* Category Filter */}
            <View style={styles.filterSection}>
              <Text style={styles.filterSectionTitle}>{t('filters.category')}</Text>
              <View style={styles.zenDropdownContainer}>
                <TouchableOpacity
                  style={[styles.zenDropdownButton, selectedCategory && styles.zenDropdownButtonActive]}
                  onPress={toggleCategoryDropdown}
                >
                  <Icon 
                    name="category" 
                    size={20} 
                    color={selectedCategory ? COLORS.white : COLORS.primary} 
                  />
                  <Text style={[
                    styles.zenDropdownButtonText,
                    selectedCategory && styles.zenDropdownButtonTextActive
                  ]}>
                    {selectedCategory || t('filters.allCategories')}
                  </Text>
                  <Icon 
                    name={showCategoryDropdown ? "keyboard-arrow-up" : "keyboard-arrow-down"} 
                    size={24} 
                    color={selectedCategory ? COLORS.white : COLORS.primary} 
                  />
                  {selectedCategory && (
                    <TouchableOpacity
                      onPress={() => setSelectedCategory('')}
                      style={styles.zenClearButton}
                    >
                      <Icon name="clear" size={16} color={COLORS.white} />
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>

                {showCategoryDropdown && (
                  <Animated.View style={[
                    styles.zenDropdownList,
                    {
                      maxHeight: categoryDropdownAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, 200],
                      }),
                      opacity: categoryDropdownAnim,
                    }
                  ]}>
                    <TouchableOpacity
                      style={styles.zenDropdownItem}
                      onPress={() => handleCategorySelect('')}
                    >
                      <Icon name="all-inclusive" size={18} color={COLORS.textSecondary} />
                      <Text style={styles.zenDropdownItemText}>{t('filters.allCategories')}</Text>
                    </TouchableOpacity>
                    
                    <FlatList
                      data={categories}
                      keyExtractor={(item, index) => index.toString()}
                      renderItem={({ item }) => (
                        <TouchableOpacity
                          style={[
                            styles.zenDropdownItem,
                            selectedCategory === item && styles.zenDropdownItemSelected
                          ]}
                          onPress={() => handleCategorySelect(item)}
                        >
                          <Icon name="label" size={18} color={COLORS.primary} />
                          <Text style={[
                            styles.zenDropdownItemText,
                            selectedCategory === item && styles.zenDropdownItemTextSelected
                          ]}>
                            {item}
                          </Text>
                          {selectedCategory === item && (
                            <Icon name="check" size={18} color={COLORS.primary} />
                          )}
                        </TouchableOpacity>
                      )}
                      showsVerticalScrollIndicator={false}
                    />
                  </Animated.View>
                )}
              </View>
            </View>

            {/* Age Filter */}
            <View style={styles.filterSection}>
              <Text style={styles.filterSectionTitle}>{t('filters.ageGroup')}</Text>
              <View style={styles.zenDropdownContainer}>
                <TouchableOpacity
                  style={[styles.zenDropdownButton, selectedAgeGroup && styles.zenDropdownButtonActive]}
                  onPress={toggleAgeDropdown}
                >
                  <Icon 
                    name="people" 
                    size={20} 
                    color={selectedAgeGroup ? COLORS.white : COLORS.primary} 
                  />
                  <Text style={[
                    styles.zenDropdownButtonText,
                    selectedAgeGroup && styles.zenDropdownButtonTextActive
                  ]}>
                    {selectedAgeGroup || t('filters.allAges')}
                  </Text>
                  <Icon 
                    name={showAgeDropdown ? "keyboard-arrow-up" : "keyboard-arrow-down"} 
                    size={24} 
                    color={selectedAgeGroup ? COLORS.white : COLORS.primary} 
                  />
                  {selectedAgeGroup && (
                    <TouchableOpacity
                      onPress={() => setSelectedAgeGroup('')}
                      style={styles.zenClearButton}
                    >
                      <Icon name="clear" size={16} color={COLORS.white} />
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>

                {showAgeDropdown && (
                  <Animated.View style={[
                    styles.zenDropdownList,
                    {
                      maxHeight: ageDropdownAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, 200],
                      }),
                      opacity: ageDropdownAnim,
                    }
                  ]}>
                    <TouchableOpacity
                      style={styles.zenDropdownItem}
                      onPress={() => handleAgeGroupSelect('')}
                    >
                      <Icon name="all-inclusive" size={18} color={COLORS.textSecondary} />
                      <Text style={styles.zenDropdownItemText}>{t('filters.allAges')}</Text>
                    </TouchableOpacity>
                    
                    <FlatList
                      data={ageGroups}
                      keyExtractor={(item, index) => index.toString()}
                      renderItem={({ item }) => (
                        <TouchableOpacity
                          style={[
                            styles.zenDropdownItem,
                            selectedAgeGroup === item && styles.zenDropdownItemSelected
                          ]}
                          onPress={() => handleAgeGroupSelect(item)}
                        >
                          <Icon name="group" size={18} color={COLORS.primary} />
                          <Text style={[
                            styles.zenDropdownItemText,
                            selectedAgeGroup === item && styles.zenDropdownItemTextSelected
                          ]}>
                            {item}
                          </Text>
                          {selectedAgeGroup === item && (
                            <Icon name="check" size={18} color={COLORS.primary} />
                          )}
                        </TouchableOpacity>
                      )}
                      showsVerticalScrollIndicator={false}
                    />
                  </Animated.View>
                )}
              </View>
            </View>

            {/* Active Filters Summary */}
            {hasActiveFilters && (
              <View style={styles.activeFiltersSection}>
                <Text style={styles.activeFiltersTitle}>{t('filters.activeFilters')}</Text>
                <View style={styles.activeFiltersList}>
                  {selectedDate && (
                    <View style={styles.activeFilterChip}>
                      <Text style={styles.activeFilterChipText}>
                        {t('filters.date')}: {formatDate(selectedDate)}
                      </Text>
                    </View>
                  )}
                  {selectedCategory && (
                    <View style={styles.activeFilterChip}>
                      <Text style={styles.activeFilterChipText}>
                        {t('filters.category')}: {selectedCategory}
                      </Text>
                    </View>
                  )}
                  {selectedAgeGroup && (
                    <View style={styles.activeFilterChip}>
                      <Text style={styles.activeFilterChipText}>
                        {t('filters.ageGroup')}: {selectedAgeGroup}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            )}
          </ScrollView>

          {/* Footer */}
          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={[styles.footerButton, styles.resetButton]}
              onPress={handleResetFilters}
              disabled={!hasActiveFilters}
            >
              <Text style={[
                styles.resetButtonText,
                !hasActiveFilters && styles.disabledButtonText
              ]}>
                {t('filters.reset')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.footerButton, styles.applyButton]}
              onPress={handleApplyFilters}
            >
              <Text style={styles.applyButtonText}>
                {t('filters.apply')}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Date Picker Modal */}
          <DatePicker
            modal
            open={showDatePicker}
            date={selectedDate || new Date()}
            mode="date"
            minimumDate={new Date()}
            onConfirm={handleDateSelect}
            onCancel={() => setShowDatePicker(false)}
            title={t('filters.selectEventDate')}
            confirmText={t('common.confirm')}
            cancelText={t('common.cancel')}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    maxHeight: height * 0.8,
    ...SHADOWS.medium,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Poppins-SemiBold',
    color: COLORS.text,
  },
  closeButton: {
    padding: SPACING.xs,
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  filterSection: {
    marginVertical: SPACING.md,
  },
  filterSectionTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-Medium',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
  },
  filterButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterButtonText: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: "Poppins-Regular",
    color: COLORS.primary,
  },
  filterButtonTextActive: {
    color: COLORS.white,
  },
  clearFilterButton: {
    padding: SPACING.xs,
  },
  // Zen Dropdown Styles
  zenDropdownContainer: {
    position: 'relative',
    zIndex: 1000,
  },
  zenDropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 2,
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    backdropFilter: 'blur(10px)',
    ...SHADOWS.small,
    gap: SPACING.sm,
  },
  zenDropdownButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
    ...SHADOWS.medium,
  },
  zenDropdownButtonText: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-Medium',
    color: COLORS.primary,
  },
  zenDropdownButtonTextActive: {
    color: COLORS.white,
  },
  zenClearButton: {
    padding: SPACING.xs,
    marginLeft: SPACING.xs,
  },
  zenDropdownList: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.98)',
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: SPACING.xs,
    ...SHADOWS.medium,
    zIndex: 1001,
    overflow: 'hidden',
  },
  zenDropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
    gap: SPACING.sm,
  },
  zenDropdownItemSelected: {
    backgroundColor: 'rgba(74, 155, 142, 0.1)',
  },
  zenDropdownItemText: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    fontFamily: "Poppins-Regular",
    color: COLORS.text,
  },
  zenDropdownItemTextSelected: {
    fontFamily: 'Poppins-Medium',
    color: COLORS.primary,
  },
  activeFiltersSection: {
    marginVertical: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  activeFiltersTitle: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-Medium',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  activeFiltersList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  activeFilterChip: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  activeFilterChipText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "Poppins-Regular",
    color: COLORS.primary,
  },
  modalFooter: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SPACING.md,
  },
  footerButton: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
  },
  resetButton: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  resetButtonText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-Medium',
    color: COLORS.text,
  },
  disabledButtonText: {
    color: COLORS.textSecondary,
  },
  applyButton: {
    backgroundColor: COLORS.primary,
  },
  applyButtonText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-Medium',
    color: COLORS.white,
  },
});

export default FilterModal;
