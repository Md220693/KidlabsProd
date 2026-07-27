import React from 'react';
import {
  View,
  Text,
  Modal,
  ActivityIndicator,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { COLORS, FONT_SIZES, SPACING } from '../constants/theme';

const { width, height } = Dimensions.get('window');

const LoadingOverlay = ({ 
  visible = false, 
  message = 'Please wait...',
  subMessage = ''
}) => {
  return (
    <Modal
      transparent={true}
      animationType="fade"
      visible={visible}
      statusBarTranslucent={true}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <ActivityIndicator 
            size="large" 
            color={COLORS.primary || '#6200EA'} 
            style={styles.spinner}
          />
          <Text style={styles.message}>{message}</Text>
          {subMessage ? (
            <Text style={styles.subMessage}>{subMessage}</Text>
          ) : null}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    width: width,
    height: height,
  },
  container: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: SPACING.xl || 24,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 200,
    maxWidth: width * 0.8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 10,
  },
  spinner: {
    marginBottom: SPACING.lg || 16,
  },
  message: {
    fontSize: FONT_SIZES.lg || 18,
    fontFamily: 'Poppins-SemiBold',
    color: COLORS.text || '#333',
    textAlign: 'center',
    marginBottom: SPACING.sm || 8,
  },
  subMessage: {
    fontSize: FONT_SIZES.sm || 14,
    color: COLORS.textSecondary || '#666',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default LoadingOverlay;
