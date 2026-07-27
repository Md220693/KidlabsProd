import { Dimensions, Platform } from 'react-native';

const { width, height } = Dimensions.get('window');

// Device type detection
export const isTablet = width >= 768;
export const isSmallScreen = height < 700;
export const isLargeScreen = height > 900;
export const isPhone = width < 768;

// Responsive dimensions
export const screenWidth = width;
export const screenHeight = height;

// Responsive spacing
export const getResponsiveSpacing = (small, medium, large) => {
  if (isSmallScreen) return small;
  if (isLargeScreen) return large;
  return medium;
};

// Responsive font sizes
export const getResponsiveFontSize = (small, medium, large) => {
  if (isSmallScreen) return small;
  if (isLargeScreen) return large;
  return medium;
};

// Responsive padding/margin
export const getResponsivePadding = (base) => {
  if (isSmallScreen) return base * 0.8;
  if (isLargeScreen) return base * 1.2;
  return base;
};

// Responsive card dimensions
export const getCardDimensions = () => {
  const cardWidth = width - (isSmallScreen ? 32 : 48);
  const cardHeight = isSmallScreen ? height * 0.4 : isTablet ? height * 0.5 : height * 0.45;
  const imageHeight = isSmallScreen ? 160 : isTablet ? 280 : 200;
  
  return {
    cardWidth,
    cardHeight,
    imageHeight,
    margin: isSmallScreen ? 8 : 16,
  };
};

// Responsive header dimensions
export const getHeaderDimensions = () => {
  const headerHeight = isSmallScreen ? height * 0.25 : isTablet ? height * 0.3 : height * 0.28;
  const paddingTop = Platform.OS === 'ios' ? (isSmallScreen ? 40 : 50) : 20;
  
  return {
    headerHeight,
    paddingTop,
  };
};

// Responsive filter dimensions
export const getFilterDimensions = () => {
  const filterHeight = isSmallScreen ? 40 : 48;
  const filterPadding = isSmallScreen ? 8 : 16;
  
  return {
    filterHeight,
    filterPadding,
  };
};

// Responsive search bar dimensions
export const getSearchBarDimensions = () => {
  const searchHeight = isSmallScreen ? 48 : 56;
  const searchPadding = isSmallScreen ? 12 : 16;
  
  return {
    searchHeight,
    searchPadding,
  };
};

// Responsive avatar dimensions
export const getAvatarDimensions = () => {
  const avatarSize = isSmallScreen ? 40 : 50;
  
  return {
    avatarSize,
  };
};

// Responsive button dimensions
export const getButtonDimensions = () => {
  const buttonHeight = isSmallScreen ? 40 : 48;
  const buttonPadding = isSmallScreen ? 12 : 16;
  
  return {
    buttonHeight,
    buttonPadding,
  };
};

// Responsive modal dimensions
export const getModalDimensions = () => {
  const modalHeight = height * 0.8;
  const modalPadding = isSmallScreen ? 16 : 24;
  
  return {
    modalHeight,
    modalPadding,
  };
};

// Responsive grid calculations
export const getGridDimensions = (columns = 1) => {
  const itemWidth = (width - (isSmallScreen ? 32 : 48)) / columns;
  const itemSpacing = isSmallScreen ? 8 : 16;
  
  return {
    itemWidth,
    itemSpacing,
  };
};

// Responsive text scaling
export const scaleText = (size) => {
  const scale = isSmallScreen ? 0.9 : isLargeScreen ? 1.1 : 1;
  return size * scale;
};

// Responsive image scaling
export const scaleImage = (size) => {
  const scale = isSmallScreen ? 0.8 : isLargeScreen ? 1.2 : 1;
  return size * scale;
};

// Responsive layout helpers
export const getLayoutConfig = () => ({
  isTablet,
  isSmallScreen,
  isLargeScreen,
  isPhone,
  screenWidth,
  screenHeight,
  cardDimensions: getCardDimensions(),
  headerDimensions: getHeaderDimensions(),
  filterDimensions: getFilterDimensions(),
  searchBarDimensions: getSearchBarDimensions(),
  avatarDimensions: getAvatarDimensions(),
  buttonDimensions: getButtonDimensions(),
  modalDimensions: getModalDimensions(),
  gridDimensions: getGridDimensions(),
});

export default {
  isTablet,
  isSmallScreen,
  isLargeScreen,
  isPhone,
  screenWidth,
  screenHeight,
  getResponsiveSpacing,
  getResponsiveFontSize,
  getResponsivePadding,
  getCardDimensions,
  getHeaderDimensions,
  getFilterDimensions,
  getSearchBarDimensions,
  getAvatarDimensions,
  getButtonDimensions,
  getModalDimensions,
  getGridDimensions,
  scaleText,
  scaleImage,
  getLayoutConfig,
};
