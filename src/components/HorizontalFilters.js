import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ScrollView,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/MaterialIcons';

import { COLORS, FONTS, FONT_SIZES, SPACING, BORDER_RADIUS, SHADOWS } from '../constants/theme';
import FilterModal from './FilterModal';

const { width, height } = Dimensions.get('window');

// Dynamic calculations for responsive design
const isTablet = width >= 768;
const cardSpacing = width * 0.05; // 5% of screen width

const HorizontalFilters = ({ 
  onApplyFilters, 
  activeFilters = {},
  onClearFilters 
}) => {
  const { t } = useTranslation();
  
  // Modal states
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [selectedFilterType, setSelectedFilterType] = useState(null);

  const formatDate = (date) => {
    if (!date) return '';
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
    });
  };

  const handleFilterPress = (filterType) => {
    setSelectedFilterType(filterType);
    setShowFilterModal(true);
  };

  const handleApplyFilters = (filters) => {
    onApplyFilters(filters);
    setShowFilterModal(false);
  };

  const handleClearFilter = (filterType) => {
    const updatedFilters = { ...activeFilters };
    
    switch (filterType) {
      case 'category':
        delete updatedFilters.category;
        break;
      case 'ageGroup':
        delete updatedFilters.ageGroup;
        break;
      case 'date':
        delete updatedFilters.date;
        break;
    }
    
    onApplyFilters(updatedFilters);
  };

  const getFilterDisplayText = (filterType) => {
    switch (filterType) {
      case 'category':
        return activeFilters.category || t('filters.category');
      case 'ageGroup':
        return activeFilters.ageGroup || t('filters.ageGroup');
      case 'date':
        return activeFilters.date ? formatDate(activeFilters.date) : t('filters.date');
      default:
        return '';
    }
  };

  const isFilterActive = (filterType) => {
    switch (filterType) {
      case 'category':
        return !!activeFilters.category;
      case 'ageGroup':
        return !!activeFilters.ageGroup;
      case 'date':
        return !!activeFilters.date;
      default:
        return false;
    }
  };

  const renderFilterButton = (filterType) => {
    const isActive = isFilterActive(filterType);
    const displayText = getFilterDisplayText(filterType);

    return (
      <TouchableOpacity
        key={filterType}
        style={[styles.filterButton, isActive && styles.filterButtonActive]}
        onPress={() => handleFilterPress(filterType)}
      >
        <Text style={[
          styles.filterButtonText,
          isActive && styles.filterButtonTextActive
        ]}>
          {displayText}
        </Text>
        <Text style={[
          styles.filterArrow,
          isActive && styles.filterArrowActive
        ]}>
          ▼
        </Text>
        
        {isActive && (
          <TouchableOpacity
            style={styles.clearButton}
            onPress={(e) => {
              e.stopPropagation();
              handleClearFilter(filterType);
            }}
          >
            <Icon name="close" size={14} color={COLORS.white} />
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filtersContainer}
      >
        {renderFilterButton('category')}
        {renderFilterButton('ageGroup')}
        {renderFilterButton('date')}
        
        {/* Clear All Button */}
        {(activeFilters.category || activeFilters.ageGroup || activeFilters.date) && (
          <TouchableOpacity
            style={styles.clearAllButton}
            onPress={onClearFilters}
          >
            <Icon name="clear-all" size={18} color={COLORS.error} />
            <Text style={styles.clearAllText}>{t('filters.reset')}</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Filter Modal */}
      <FilterModal
        visible={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        onApplyFilters={handleApplyFilters}
        initialFilters={activeFilters}
        focusedFilter={selectedFilterType}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'transparent',
    marginTop: '5%',
    marginBottom: height * 0.02, // 2% of screen height
  },
  filtersContainer: {
    paddingHorizontal: cardSpacing,
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: isTablet ? 25 : 20,
    paddingHorizontal: width * 0.04, // 4% of screen width
    paddingVertical: height * 0.015, // 1.5% of screen height
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
    minWidth: width * (isTablet ? 0.25 : 0.28),
    justifyContent: 'center',
    position: 'relative',
  },
  filterButtonActive: {
    backgroundColor: COLORS.primary,
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  filterButtonText: {
    fontSize: 14,
    fontFamily: 'Poppins-Medium',
    color: '#666',
    marginRight: 8,
  },
  filterButtonTextActive: {
    color: COLORS.white,
  },
  filterArrow: {
    fontSize: 12,
    color: '#4A9B8E',
  },
  filterArrowActive: {
    color: COLORS.white,
  },
  clearButton: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.error,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  clearAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 24,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.error,
    gap: SPACING.xs,
    ...SHADOWS.small,
  },
  clearAllText: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Poppins-Medium',
    color: COLORS.error,
  },
});

export default HorizontalFilters;
