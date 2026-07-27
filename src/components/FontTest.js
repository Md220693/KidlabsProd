import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, FONTS, FONT_SIZES, SPACING } from '../constants/theme';

const FontTest = () => {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Font Test - CormorantGaramond</Text>
      
      <Text style={styles.lightText}>Light: The quick brown fox jumps over the lazy dog</Text>
      <Text style={styles.regularText}>Regular: The quick brown fox jumps over the lazy dog</Text>
      <Text style={styles.mediumText}>Medium: The quick brown fox jumps over the lazy dog</Text>
      <Text style={styles.semiBoldText}>SemiBold: The quick brown fox jumps over the lazy dog</Text>
      <Text style={styles.boldText}>Bold: The quick brown fox jumps over the lazy dog</Text>
      
      <Text style={styles.italicText}>Italic: The quick brown fox jumps over the lazy dog</Text>
      <Text style={styles.boldItalicText}>Bold Italic: The quick brown fox jumps over the lazy dog</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: SPACING.lg,
    backgroundColor: COLORS.white,
  },
  title: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Poppins-Bold',
    color: COLORS.primary,
    marginBottom: SPACING.lg,
    textAlign: 'center',
  },
  lightText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-Light',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  regularText: {
    fontSize: FONT_SIZES.md,
    fontFamily: "Poppins-Regular",
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  mediumText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-Medium',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  semiBoldText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-SemiBold',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  boldText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-Bold',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  italicText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-Italic',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
  boldItalicText: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-BoldItalic',
    color: COLORS.text,
    marginBottom: SPACING.sm,
  },
});

export default FontTest;
