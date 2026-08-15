import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  StatusBar,
  Alert,
  ActivityIndicator,
  ImageBackground,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';

import { COLORS, SHADOWS } from '../constants/theme';
import { images } from '../assets';
import { AuthService } from '../services';

const CreateAccountScreen = ({ navigation }) => {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    city: '',
    password: '',
    confirmPassword: '',
  });
  const [focused, setFocused] = useState({});
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const progressAnim = useRef(new Animated.Value(0)).current;

  const updateField = (key, value) => {
    setForm(prev => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors(prev => ({ ...prev, [key]: null }));
    }
  };

  const filledCount = [
    form.name,
    form.email,
    form.phone,
    form.city,
    form.password,
    form.confirmPassword,
  ].filter(v => String(v).trim().length > 0).length;

  React.useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: filledCount / 6,
      duration: 280,
      useNativeDriver: false,
    }).start();
  }, [filledCount, progressAnim]);

  const validateForm = () => {
    const next = {};

    if (!form.name.trim()) {
      next.name = 'Full name is required';
    } else if (form.name.trim().length < 2) {
      next.name = 'Enter your full name';
    }

    if (!form.email.trim()) {
      next.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Enter a valid email';
    }

    if (form.phone.trim() && !/^[\d+\s\-()]{7,20}$/.test(form.phone.trim())) {
      next.phone = 'Enter a valid phone number';
    }

    if (!form.password) {
      next.password = 'Password is required';
    } else if (form.password.length < 6) {
      next.password = 'At least 6 characters';
    }

    if (!form.confirmPassword) {
      next.confirmPassword = 'Confirm your password';
    } else if (form.password !== form.confirmPassword) {
      next.confirmPassword = 'Passwords do not match';
    }

    if (!acceptedTerms) {
      next.terms = 'Please accept the terms to continue';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleCreateAccount = async () => {
    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const result = await AuthService.registerUser({
        name: form.name,
        email: form.email,
        phone: form.phone,
        city: form.city,
        password: form.password,
      });

      if (result.success) {
        Alert.alert(
          'Welcome to KidLabs',
          result.profileSaved === false
            ? 'Your Firebase account is ready. Profile details could not be saved because of database permissions, but you can sign in.'
            : 'Your account is ready. Sign in to continue.',
          [
            {
              text: 'Sign In',
              onPress: () => navigation.replace('Login'),
            },
          ],
        );
      } else {
        console.error('Firebase sign-up failed:', {
          code: result.firebaseCode || result.code,
          message: result.error || result.message,
        });
        if (result.code === 'EMAIL_EXISTS') {
          setErrors({ email: result.message });
        } else if (result.code === 'INVALID_PHONE') {
          setErrors({ phone: result.message });
        } else if (result.code === 'WEAK_PASSWORD') {
          setErrors({ password: result.message });
        } else {
          Alert.alert(
            'Firebase Sign-up Error',
            `Code: ${result.firebaseCode || result.code}\n${result.error || result.message || 'Please try again.'}`,
          );
        }
      }
    } catch (error) {
      console.error('Unexpected sign-up error:', {
        code: error.code,
        message: error.message,
        nativeErrorCode: error.nativeErrorCode,
      });
      Alert.alert(
        'Firebase Sign-up Error',
        `Code: ${error.code || 'UNKNOWN_ERROR'}\n${error.message || 'Something went wrong. Please try again.'}`,
      );
    } finally {
      setLoading(false);
    }
  };

  const renderInput = ({
    key,
    placeholder,
    icon,
    keyboardType = 'default',
    autoCapitalize = 'sentences',
    secureTextEntry = false,
    showToggle = false,
    showValue = false,
    onToggle,
  }) => (
    <View style={styles.inputGroup}>
      <View
        style={[
          styles.inputShell,
          focused[key] && styles.inputShellFocused,
          errors[key] && styles.inputShellError,
        ]}
      >
        <View style={styles.iconBadge}>
          <Image source={icon} style={styles.inputIcon} />
        </View>
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor="rgba(74, 155, 142, 0.55)"
          value={form[key]}
          onChangeText={text => updateField(key, text)}
          onFocus={() => setFocused(prev => ({ ...prev, [key]: true }))}
          onBlur={() => setFocused(prev => ({ ...prev, [key]: false }))}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          secureTextEntry={secureTextEntry && !showValue}
          editable={!loading}
        />
        {showToggle && (
          <TouchableOpacity style={styles.eyeButton} onPress={onToggle} disabled={loading}>
            <Image
              source={showValue ? images.eye : images.hide}
              style={styles.eyeIcon}
            />
          </TouchableOpacity>
        )}
      </View>
      {errors[key] ? <Text style={styles.errorText}>{errors[key]}</Text> : null}
    </View>
  );

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <ImageBackground
        source={images.loginBG}
        style={styles.backgroundImage}
        resizeMode="cover"
      >
        <View style={styles.overlay} />

        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top bar */}
          <View style={styles.topBar}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              disabled={loading}
              activeOpacity={0.85}
            >
              <Image source={images.back} style={styles.backIcon} />
            </TouchableOpacity>

            <View style={styles.progressTrack}>
              <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
            </View>

            <Text style={styles.stepLabel}>{filledCount}/6</Text>
          </View>

          {/* Brand header */}
          <View style={styles.headerSection}>
            <View style={styles.logoCircle}>
              <Image source={images.loginLogo} style={styles.logoImage} />
            </View>
            <Text style={styles.brandText}>KidLabs</Text>
            <Text style={styles.welcomeText}>Join the adventure</Text>
          </View>

          {/* Form panel */}
          <View style={styles.formPanel}>
            <View style={styles.formHeader}>
              <Text style={styles.title}>Create Account</Text>
              <Text style={styles.subtitle}>
                Set up your profile in a minute — fun starts here.
              </Text>
            </View>

            {renderInput({
              key: 'name',
              placeholder: 'Full Name',
              icon: images.profile,
              autoCapitalize: 'words',
            })}

            {renderInput({
              key: 'email',
              placeholder: 'Email Address',
              icon: images.mail,
              keyboardType: 'email-address',
              autoCapitalize: 'none',
            })}

            {renderInput({
              key: 'phone',
              placeholder: 'Phone Number',
              icon: images.phone,
              keyboardType: 'phone-pad',
              autoCapitalize: 'none',
            })}

            {renderInput({
              key: 'city',
              placeholder: 'City',
              icon: images.location,
              autoCapitalize: 'words',
            })}

            {renderInput({
              key: 'password',
              placeholder: 'Password',
              icon: images.key,
              autoCapitalize: 'none',
              secureTextEntry: true,
              showToggle: true,
              showValue: showPassword,
              onToggle: () => setShowPassword(prev => !prev),
            })}

            {renderInput({
              key: 'confirmPassword',
              placeholder: 'Confirm Password',
              icon: images.verify,
              autoCapitalize: 'none',
              secureTextEntry: true,
              showToggle: true,
              showValue: showConfirmPassword,
              onToggle: () => setShowConfirmPassword(prev => !prev),
            })}

            {/* Terms */}
            <TouchableOpacity
              style={styles.termsRow}
              onPress={() => {
                setAcceptedTerms(prev => !prev);
                if (errors.terms) {
                  setErrors(prev => ({ ...prev, terms: null }));
                }
              }}
              activeOpacity={0.8}
              disabled={loading}
            >
              <View style={[styles.checkbox, acceptedTerms && styles.checkboxChecked]}>
                {acceptedTerms ? <Text style={styles.checkmark}>✓</Text> : null}
              </View>
              <Text style={styles.termsText}>
                I agree to KidLabs Terms & Privacy Policy
              </Text>
            </TouchableOpacity>
            {errors.terms ? <Text style={styles.errorText}>{errors.terms}</Text> : null}

            {/* CTA */}
            <TouchableOpacity
              style={[
                styles.createButton,
                (!acceptedTerms || loading) && styles.disabledButton,
              ]}
              onPress={handleCreateAccount}
              disabled={!acceptedTerms || loading}
              activeOpacity={0.9}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.white} size="small" />
              ) : (
                <>
                  <Text style={styles.createButtonText}>Create Account</Text>
                  <View style={styles.buttonArrow}>
                    <Image source={images.back} style={styles.arrowIcon} />
                  </View>
                </>
              )}
            </TouchableOpacity>

            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity
              style={styles.signInLink}
              onPress={() => navigation.goBack()}
              disabled={loading}
            >
              <Text style={styles.signInLinkText}>
                Already have an account?{' '}
                <Text style={styles.signInLinkAccent}>Sign In</Text>
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>© 2024 KidLabs. All rights reserved.</Text>
          </View>
        </ScrollView>
      </ImageBackground>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.42)',
  },
  scrollContainer: {
    flexGrow: 1,
    paddingTop: Platform.OS === 'ios' ? 54 : 36,
    paddingBottom: 28,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 8,
    gap: 12,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    width: 16,
    height: 16,
    tintColor: COLORS.white,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.primary,
  },
  stepLabel: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontFamily: 'Poppins-Medium',
    fontSize: 12,
    minWidth: 28,
    textAlign: 'right',
  },
  headerSection: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 8,
  },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  logoImage: {
    width: 72,
    height: 72,
    tintColor: '#e5e5e5ff',
  },
  brandText: {
    fontSize: 30,
    fontFamily: 'Poppins-Bold',
    color: COLORS.white,
    marginBottom: 4,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  welcomeText: {
    fontSize: 16,
    fontFamily: 'Poppins-Light',
    color: 'rgba(255, 255, 255, 0.9)',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  formPanel: {
    paddingHorizontal: 24,
    paddingTop: 18,
  },
  formHeader: {
    marginBottom: 22,
  },
  title: {
    fontSize: 26,
    fontFamily: 'Poppins-Bold',
    color: COLORS.white,
    marginBottom: 6,
    textShadowColor: 'rgba(0, 0, 0, 0.25)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: 'Poppins-Regular',
    color: 'rgba(255, 255, 255, 0.82)',
    lineHeight: 20,
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputShell: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(248, 250, 252, 0.88)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.85)',
    paddingHorizontal: 10,
    minHeight: 56,
  },
  inputShellFocused: {
    borderColor: COLORS.primary,
    borderWidth: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
  },
  inputShellError: {
    borderColor: COLORS.error,
    borderWidth: 2,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: 'rgba(74, 155, 142, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  inputIcon: {
    width: 18,
    height: 18,
    tintColor: COLORS.primary,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontFamily: 'Poppins-Regular',
    color: COLORS.text,
    paddingVertical: 14,
  },
  eyeButton: {
    padding: 8,
  },
  eyeIcon: {
    width: 20,
    height: 20,
    tintColor: COLORS.textSecondary,
  },
  errorText: {
    color: '#FFB4B0',
    fontSize: 13,
    fontFamily: 'Poppins-Regular',
    marginTop: 6,
    marginLeft: 8,
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 8,
    gap: 10,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.55)',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  checkmark: {
    color: COLORS.white,
    fontSize: 13,
    fontFamily: 'Poppins-Bold',
    lineHeight: 16,
  },
  termsText: {
    flex: 1,
    color: 'rgba(255, 255, 255, 0.88)',
    fontFamily: 'Poppins-Regular',
    fontSize: 13,
    lineHeight: 18,
  },
  createButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    paddingVertical: 17,
    paddingHorizontal: 24,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 14,
    ...SHADOWS.medium,
  },
  disabledButton: {
    backgroundColor: COLORS.textSecondary,
  },
  createButtonText: {
    color: COLORS.white,
    fontSize: 17,
    fontFamily: 'Poppins-SemiBold',
    marginRight: 8,
  },
  buttonArrow: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    transform: [{ scaleX: -1 }],
  },
  arrowIcon: {
    width: 12,
    height: 12,
    tintColor: COLORS.white,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 22,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  dividerText: {
    marginHorizontal: 14,
    fontSize: 13,
    fontFamily: 'Poppins-Regular',
    color: 'rgba(255, 255, 255, 0.7)',
  },
  signInLink: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  signInLinkText: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 15,
    fontFamily: 'Poppins-Regular',
  },
  signInLinkAccent: {
    color: COLORS.white,
    fontFamily: 'Poppins-SemiBold',
    textDecorationLine: 'underline',
  },
  footer: {
    alignItems: 'center',
    paddingTop: 24,
    paddingBottom: 12,
  },
  footerText: {
    fontSize: 12,
    fontFamily: 'Poppins-Regular',
    color: 'rgba(255, 255, 255, 0.7)',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});

export default CreateAccountScreen;
