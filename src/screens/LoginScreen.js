import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  Dimensions,
  StatusBar,
  Alert,
  ActivityIndicator,
  ImageBackground,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {useTranslation} from 'react-i18next';
import Icon from 'react-native-vector-icons/MaterialIcons';

import {COLORS, FONTS, FONT_SIZES, SPACING, BORDER_RADIUS, SHADOWS} from '../constants/theme';
import {images} from '../assets';
import { AuthService, checkFirebaseConnection } from '../services';
import { useAuth } from '../contexts/AuthContext';
import { FloatingLanguageSwitcher } from '../components';

const { width, height } = Dimensions.get('window');

const LoginScreen = ({navigation}) => {
  const {t} = useTranslation();
  const { login } = useAuth();
  
  // State variables
  const [email, setEmail] = useState('admin@gmail.com');
  const [password, setPassword] = useState('123456');
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Check Firebase connection on component mount
  useEffect(() => {
    const checkConnection = async () => {
      try {
        console.log('🔥 Testing Firebase connection...');
        const isConnected = await checkFirebaseConnection();
        
        if (isConnected) {
          console.log('✅ Firebase connection successful');
        } else {
          console.warn('⚠️ Firebase connection failed');
          Alert.alert(
            'Connection Issue',
            'Unable to connect to Firebase. Please check your internet connection.',
            [{ text: 'OK' }]
          );
        }
      } catch (error) {
        console.error('❌ Firebase connection check error:', error);
      }
    };
    
    checkConnection();
  }, []);

  const validateForm = () => {
    const newErrors = {};
    
    if (!email.trim()) {
      newErrors.email = 'Email è richiesta';
      return false;
    }
    
    if (!password) {
      newErrors.password = 'Password è richiesta';
      return false;
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLoginError = (result) => {
    switch (result.code) {
      case 'INVALID_EMAIL':
      case 'auth/invalid-email':
        setErrors({ email: result.message });
        break;
      case 'INVALID_PASSWORD':
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
        setErrors({ password: result.message });
        break;
      case 'INVALID_EMAIL_FORMAT':
        setErrors({ email: result.message });
        break;
      case 'NETWORK_ERROR':
      case 'CONNECTION_TIMEOUT':
        Alert.alert('Errore di Connessione', result.message);
        break;
      case 'ADMIN_NOT_CONFIGURED':
        Alert.alert('Errore di Configurazione', 'Configurazione admin incompleta. Contatta il supporto.');
        break;
      default:
        Alert.alert('Login Fallito', result.message || 'Riprova.');
        break;
    }
  };

  const handleContinue = async () => {
    if (!validateForm()) {
      return;
    }

    // Clear previous errors
    setErrors({});
    setLoading(true);
    
    try {
      console.log('🔐 Attempting login with email:', email.trim());
      
      // Firebase Authentication verifies the account created on Sign Up.
      const result = await AuthService.loginUser(email.trim(), password);
      console.log('Login result:', result);
      
      if (result.success) {
        console.log('✅ Login successful, updating context...');
        
        // Update the auth context with user data
        const loginResult = await login(result.user);
        
        if (loginResult.success) {
          console.log('✅ Context updated, navigating to Main...');
          // Alert.alert(
          //   'Login Successful',
          //   'Welcome back!',
          //   [
          //     {
          //       text: 'Continue',
          //       onPress: () => navigation.replace('Main')
          //     }
          //   ]
          // );
          navigation.replace('Main');
        } else {
          Alert.alert('Error', 'Failed to save login data. Please try again.');
        }
      } else {
        console.error('Firebase login failed in screen:', {
          code: result.firebaseCode || result.code,
          message: result.error || result.message,
        });
        handleLoginError(result);
        Alert.alert(
          'Firebase Sign-in Error',
          `Code: ${result.firebaseCode || result.code}\n${result.error || result.message}`,
        );
      }
    } catch (error) {
      console.error('❌ Login error:', error);
      Alert.alert(
        'Login Failed',
        'An unexpected error occurred. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };



  const handleSignUp = () => {
    navigation.navigate('CreateAccount');
  };

  const handleForgotPassword = () => {
    Alert.alert(
      'Password Dimenticata',
      'Contatta il supporto per reimpostare la password.',
      [{ text: 'OK' }]
    );
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      {/* Background Image with Overlay */}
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
          {/* Header Section */}
          <View style={styles.headerSection}>
            <View style={styles.logoContainer}>
              <View style={styles.logoCircle}>
                {/* <Icon name="child-care" size={40} color={COLORS.white} /> */}
                 <Image source={images.loginLogo} style={{
                          width: 80,
                          height: 80,
                          tintColor: "#e5e5e5ff",
                          marginHorizontal: 10
                          //  marginLeft:10
                        }} />
              </View>
              <Text style={styles.brandText}>KidLabs</Text>
              <Text style={styles.welcomeText}>Welcome Back</Text>
            </View>
          </View>

          {/* Login Form Card */}
          <View style={styles.formCard}>
            <View style={styles.formHeader}>
              <Text style={styles.loginTitle}>Sign In</Text>
              <Text style={styles.loginSubtitle}>Enter your credentials to continue</Text>
            </View>
            
            {/* Email Input */}
            <View style={styles.inputGroup}>
              <View style={styles.inputWrapper}>
                <Image source={images.mail} style={styles.inputIcon} />
                <TextInput
                  style={[
                    styles.modernInput,
                    emailFocused && styles.inputFocused,
                    errors.email && styles.inputError
                  ]}
                  placeholder="Email Address"
                  placeholderTextColor="rgba(74, 155, 142, 0.6)"
                  value={email}
                  onChangeText={(text) => {
                    setEmail(text);
                    if (errors.email) {
                      setErrors(prev => ({ ...prev, email: null }));
                    }
                  }}
                  onFocus={() => setEmailFocused(true)}
                  onBlur={() => setEmailFocused(false)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  editable={!loading}
                />
              </View>
              {errors.email && (
                <Text style={styles.errorText}>{errors.email}</Text>
              )}
            </View>
            
            {/* Password Input */}
            <View style={styles.inputGroup}>
              <View style={styles.inputWrapper}>
                <Image source={images.eye} style={styles.inputIcon} />
                <TextInput
                  style={[
                    styles.modernInput,
                    passwordFocused && styles.inputFocused,
                    errors.password && styles.inputError
                  ]}
                  placeholder="Password"
                  placeholderTextColor="rgba(74, 155, 142, 0.6)"
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    if (errors.password) {
                      setErrors(prev => ({ ...prev, password: null }));
                    }
                  }}
                  onFocus={() => setPasswordFocused(true)}
                  onBlur={() => setPasswordFocused(false)}
                  secureTextEntry={!showPassword}
                  editable={!loading}
                />
                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => setShowPassword(!showPassword)}
                  disabled={loading}
                >
                  <Image 
                    source={showPassword ? images.eye : images.hide} 
                    style={styles.eyeIcon} 
                  />
                </TouchableOpacity>
              </View>
              {errors.password && (
                <Text style={styles.errorText}>{errors.password}</Text>
              )}
            </View>
            
            {/* Forgot Password */}
            <TouchableOpacity 
              style={styles.forgotPasswordContainer}
              onPress={handleForgotPassword} 
              disabled={loading}
            >
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>
            
            {/* Sign In Button */}
            <TouchableOpacity 
              style={[styles.signInButton, loading && styles.disabledButton]} 
              onPress={handleContinue}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.white} size="small" />
              ) : (
                <>
                  <Text style={styles.signInButtonText}>Sign In</Text>
                  <View style={styles.buttonArrow}>
                    <Image source={images.back} style={styles.arrowIcon} />
                  </View>
                </>
              )}
            </TouchableOpacity>
            
            {/* Divider */}
            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>
            
            {/* Sign Up Link */}
            <TouchableOpacity 
              style={styles.signUpButton}
              onPress={handleSignUp} 
              disabled={loading}
            >
              <Text style={styles.signUpButtonText}>Create New Account</Text>
            </TouchableOpacity>
          </View>
          
          {/* Footer */}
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
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  scrollContainer: {
    flexGrow: 1,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 30,
  },
  headerSection: {
    alignItems: 'center',
    paddingTop: 40,
    paddingBottom: 20,
  },
  logoContainer: {
    alignItems: 'center',
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  brandText: {
    fontSize: 32,
    fontFamily: 'Poppins-Bold',
    color: COLORS.white,
    marginBottom: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  welcomeText: {
    fontSize: 18,
    fontFamily: 'Poppins-Light',
    color: 'rgba(255, 255, 255, 0.9)',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  formCard: {
    // backgroundColor: 'rgba(0, 0, 0, 0)',
    // marginHorizontal: 20,
    // borderRadius: 24,
    padding: 32,
    marginTop: 20,
    // ...SHADOWS.large,
    backdropFilter: 'blur(10px)',
  },
  formHeader: {
    alignItems: 'center',
    marginBottom: 32,
  },
  loginTitle: {
    fontSize: 28,
    fontFamily: 'Poppins-Bold',
    color: 'rgba(0, 0, 0, 0)',
    marginBottom: 8,
  },
  loginSubtitle: {
    fontSize: 16,
    fontFamily: "Poppins-Regular",
    color:'rgba(0, 0, 0, 0)',
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(248, 250, 252, 0.8)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(226, 232, 240, 0.8)',
    paddingHorizontal: 16,
    paddingVertical: 4,
    minHeight: 56,
  },
  inputIcon: {
    width: 20,
    height: 20,
    tintColor: COLORS.primary,
    marginRight: 12,
  },
  modernInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Poppins-Regular",
    color: COLORS.text,
    paddingVertical: 16,
  },
  inputFocused: {
    borderColor: COLORS.primary,
    borderWidth: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  inputError: {
    borderColor: COLORS.error,
    borderWidth: 2,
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
    color: COLORS.error,
    fontSize: 14,
    fontFamily: "Poppins-Regular",
    marginTop: 8,
    marginLeft: 16,
  },
  forgotPasswordContainer: {
    alignItems: 'flex-end',
    marginBottom: 32,
  },
  forgotPasswordText: {
    color: COLORS.primary,
    fontSize: 14,
    fontFamily: 'Poppins-Medium',
  },
  signInButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 24,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    ...SHADOWS.medium,
  },
  disabledButton: {
    backgroundColor: COLORS.textSecondary,
  },
  signInButtonText: {
    color: COLORS.white,
    fontSize: 18,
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
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(226, 232, 240, 0.6)',
  },
  dividerText: {
    marginHorizontal: 16,
    fontSize: 14,
    fontFamily: "Poppins-Regular",
    color: COLORS.textSecondary,
  },
  signUpButton: {
    
    borderWidth: 1,
    borderColor: 'rgba(248, 250, 252, 0.8)',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
    backgroundColor: 'rgba(74, 155, 142, 0.05)',
  },
  signUpButtonText: {
    color: 'rgba(248, 250, 252, 0.8)',
    fontSize: 16,
    fontFamily: 'Poppins-SemiBold',
  },
  footer: {
    alignItems: 'center',
    paddingTop: 32,
    paddingBottom: 16,
  },
  footerText: {
    fontSize: 12,
    fontFamily: "Poppins-Regular",
    color: 'rgba(255, 255, 255, 0.7)',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});

export default LoginScreen;
