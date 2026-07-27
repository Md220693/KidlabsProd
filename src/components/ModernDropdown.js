import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  FlatList,
  StyleSheet,
  Animated,
  Dimensions,
  TextInput,
  Image
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { COLORS, FONTS, FONT_SIZES, SPACING, BORDER_RADIUS, SHADOWS } from '../constants/theme';
import { images } from '../assets';

const { width, height } = Dimensions.get('window');

// Dynamic responsive calculations
const isTablet = width >= 768;
const isSmallScreen = height < 700;

const ModernDropdown = ({
  data = [],
  selectedValue,
  onSelect,
  placeholder = 'Select an option',
  searchable = false,
  maxHeight = height * 0.4,
  style,
  dropdownStyle,
  itemStyle,
  textStyle,
  placeholderStyle,
  disabled = false,
  renderItem,
  keyExtractor,
  showIcon = true,
  iconName = 'keyboard-arrow-down',
  iconSize = 24,
  iconColor = COLORS.gray,
}) => {
  const [visible, setVisible] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [filteredData, setFilteredData] = useState(data);
  const animatedValue = useRef(new Animated.Value(0)).current;
  const rotateValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setFilteredData(data);
  }, [data]);

  useEffect(() => {
    if (searchable && searchText) {
      const filtered = data.filter(item => {
        const itemText = typeof item === 'string' ? item : item.label || item.name || '';
        return itemText.toLowerCase().includes(searchText.toLowerCase());
      });
      setFilteredData(filtered);
    } else {
      setFilteredData(data);
    }
  }, [searchText, data, searchable]);

  const openDropdown = () => {
    if (disabled) return;
    setVisible(true);
    Animated.parallel([
      Animated.timing(animatedValue, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(rotateValue, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeDropdown = () => {
    Animated.parallel([
      Animated.timing(animatedValue, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(rotateValue, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setVisible(false);
      setSearchText('');
    });
  };

  const handleSelect = (item) => {
    onSelect(item);
    closeDropdown();
  };

  const getDisplayText = () => {
    if (!selectedValue) return placeholder;
    if (typeof selectedValue === 'string') return selectedValue;
    return selectedValue.label || selectedValue.name || selectedValue.toString();
  };

  const getItemText = (item) => {
    if (typeof item === 'string') return item;
    return item.label || item.name || item.toString();
  };

  const getItemValue = (item) => {
    if (typeof item === 'string') return item;
    return item.value || item.id || item;
  };

  const rotateInterpolate = rotateValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['270deg', '-270deg'],
  });

  const renderDropdownItem = ({ item, index }) => {
    const isSelected = selectedValue === item || 
      (typeof selectedValue === 'object' && selectedValue?.value === getItemValue(item));

    if (renderItem) {
      return renderItem(item, index, isSelected, handleSelect);
    }

    return (
      <TouchableOpacity
        style={[
          styles.dropdownItem,
          isSelected && styles.selectedItem,
          itemStyle,
        ]}
        onPress={() => handleSelect(item)}
        activeOpacity={0.7}
      >
        <Text
          style={[
            styles.dropdownItemText,
            isSelected && styles.selectedItemText,
            textStyle,
          ]}
        >
          {getItemText(item)}
        </Text>
        {isSelected && (
          // <Icon
          //   name="check"
          //   size={20}
          //   color={COLORS.primary}
          //   style={styles.checkIcon}
          // />
          <Image source={images.verify} style={{
                           width: 20,
                           height: 20,
                           marginRight: 12,
                           tintColor: COLORS.primary,
                           marginHorizontal:10
                          //  marginLeft:10
                         }} />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <>
      <TouchableOpacity
        style={[
          styles.dropdown,
          disabled && styles.disabledDropdown,
          style,
        ]}
        onPress={openDropdown}
        activeOpacity={0.7}
        disabled={disabled}
      >
        <Text
          style={[
            styles.dropdownText,
            !selectedValue && styles.placeholderText,
            !selectedValue && placeholderStyle,
            textStyle,
          ]}
          numberOfLines={1}
        >
          {getDisplayText()}
        </Text>
        {showIcon && (
          <Animated.View
            style={[
              styles.iconContainer,
              { transform: [{ rotate: rotateInterpolate }] },
            ]}
          >
            <Image source={images.back} style={{
                             width: 20,
                             height: 20,
                             marginRight: 12,
                             tintColor: COLORS.primary,
                             marginHorizontal:10,
                            //  marginLeft:10
                           }} />
          </Animated.View>
        )}
      </TouchableOpacity>

      <Modal
        visible={visible}
        transparent
        animationType="none"
        onRequestClose={closeDropdown}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={closeDropdown}
        >
          <Animated.View
            style={[
              styles.dropdownContainer,
              dropdownStyle,
              {
                opacity: animatedValue,
                transform: [
                  {
                    scale: animatedValue.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.8, 1],
                    }),
                  },
                ],
              },
            ]}
          >
            {searchable && (
              <View style={styles.searchContainer}>
                <Image source={images.search} style={{
                 width: 20,
                 height: 20,
                 marginRight: 12,
                 tintColor: '#FFFFF',
                 marginHorizontal:10
                //  marginLeft:10
               }} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search..."
                  placeholderTextColor={COLORS.gray}
                  value={searchText}
                  onChangeText={setSearchText}
                  autoFocus={false}
                />
                {searchText ? (
                  <TouchableOpacity
                    onPress={() => setSearchText('')}
                    style={styles.clearButton}
                  >
                    <Image source={images.remove} style={{
                 width: 20,
                 height: 20,
                 marginRight: 12,
                 tintColor: '#FFFFF',
                 marginHorizontal:10
                //  marginLeft:10
               }} />
                  </TouchableOpacity>
                ) : null}
              </View>
            )}

            <FlatList
              data={filteredData}
              renderItem={renderDropdownItem}
              keyExtractor={keyExtractor || ((item, index) => 
                getItemValue(item)?.toString() || index.toString()
              )}
              style={[styles.dropdownList, { maxHeight }]}
              showsVerticalScrollIndicator={false}
              bounces={false}
              ListEmptyComponent={() => (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyText}>
                    {searchText ? 'No results found' : 'No options available'}
                  </Text>
                </View>
              )}
            />
          </Animated.View>
        </TouchableOpacity>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  dropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.secondary,
    borderRadius: BORDER_RADIUS.xxl,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    minHeight: isSmallScreen ? 40 : 48,
    ...SHADOWS.small,
  },
  disabledDropdown: {
    backgroundColor: COLORS.lightGray,
    borderColor: COLORS.lightGray,
  },
  dropdownText: {
    flex: 1,
    fontSize: isSmallScreen ? FONT_SIZES.xs : FONT_SIZES.sm,
    color: COLORS.primary, // Always use primary color for both placeholder and selected text
    fontFamily: "Poppins-Regular",
  },
  placeholderText: {
    color: COLORS.primary,
  },
  iconContainer: {
    marginLeft: SPACING.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
  },
  dropdownContainer: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    width: '100%',
    maxWidth: 400,
    ...SHADOWS.medium,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  searchIcon: {
    marginRight: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontFamily: "Poppins-Regular",
    paddingVertical: SPACING.xs,
  },
  clearButton: {
    padding: SPACING.xs,
  },
  dropdownList: {
    paddingVertical: SPACING.xs,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    minHeight: 44,
    // borderColor: COLORS.primary,
    // borderWidth: 1,
  },
  selectedItem: {
    backgroundColor: `${COLORS.primary}10`,
  },
  dropdownItemText: {
    flex: 1,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    fontFamily: "Poppins-Regular",
  },
  selectedItemText: {
    color: COLORS.primary,
    fontFamily: 'Poppins-Medium',
  },
  checkIcon: {
    marginLeft: SPACING.sm,
  },
  emptyContainer: {
    paddingVertical: SPACING.xl,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    fontFamily: "Poppins-Regular",
  },
});

export default ModernDropdown;
