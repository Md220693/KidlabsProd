import { Platform } from 'react-native';

export const COLORS = {
  primary: '#4A9B9B', // Teal color from the images
  primaryLight: '#E6F4F4', // Light teal for backgrounds
  secondary: '#6BB6B6',
  background: '#E8F4F4',
  white: '#FFFFFF',
  black: '#000000',
  gray: '#8E8E93',
  lightGray: '#F2F2F7',
  red: '#FF3B30',
  green: '#34C759',
  blue: '#007AFF',
  orange: '#FF9500',
  text: '#1C1C1E',
  textPrimary: '#1C1C1E',
  textSecondary: '#8E8E93',
  border: '#E5E5EA',
  success: '#34C759',
  error: '#FF3B30',
  warning: '#FF9500',
};

export const FONTS = {
  regular: 'Poppins-Regular',
  medium: 'Poppins-Medium',
  bold: 'Poppins-Bold',
  light: 'Poppins-Light',
  semiBold: 'Poppins-SemiBold',
  italic: 'Poppins-Italic',
  boldItalic: 'Poppins-BoldItalic',
  lightItalic: 'Poppins-LightItalic',
  mediumItalic: 'Poppins-MediumItalic',
  semiBoldItalic: 'Poppins-SemiBoldItalic',
  // Fallback fonts for better compatibility
  regularFallback: Platform.OS === 'ios' ? 'System' : 'Roboto',
  mediumFallback: Platform.OS === 'ios' ? 'System' : 'Roboto-Medium',
  boldFallback: Platform.OS === 'ios' ? 'System' : 'Roboto-Bold',
  lightFallback: Platform.OS === 'ios' ? 'System' : 'Roboto-Light',
};

export const FONT_SIZES = {
  xxs: 10,
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BORDER_RADIUS = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  xxl: 24,
  xxxl: 32,
  round: 50,
};

export const SHADOWS = {
  small: {
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 6.27,
    elevation: 10,
  },
  large: {
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.2,
    shadowRadius: 10.32,
    elevation: 16,
  },
};
