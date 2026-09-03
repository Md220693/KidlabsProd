/**
 * KidLabs Admin App
 * Event management app for families and children activities
 *
 * @format
 */

import React, { useEffect } from 'react';
import { StatusBar, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import 'react-native-gesture-handler';

import AppNavigator from './src/navigation/AppNavigator';
import './src/utils/i18n';
import { COLORS } from './src/constants/theme';
import { LanguageProvider } from './src/contexts/LanguageContext';
import { AuthProvider } from './src/contexts/AuthContext';
import { StripeProvider } from '@stripe/stripe-react-native';
import { STRIPE_PUBLISHABLE_KEY, STRIPE_MERCHANT_NAME } from './src/constants/stripeConfig';
import PermissionUtils from './src/utils/PermissionUtils';

// Initialize Firebase
import './src/firebase-init';

function App() {
  const isDarkMode = useColorScheme() === 'dark';

  // Request permissions on app startup
  useEffect(() => {
    const requestPermissions = async () => {
      try {
        const granted = await PermissionUtils.requestAllPermissions();
        console.log('App permissions granted:', granted);
      } catch (error) {
        console.error('App permission request error:', error);
      }
    };

    requestPermissions();
  }, []);

  return (
    <SafeAreaProvider>
      <StripeProvider
        publishableKey={STRIPE_PUBLISHABLE_KEY}
        merchantIdentifier={STRIPE_MERCHANT_NAME}
      >
        <AuthProvider>
          <LanguageProvider>
            <StatusBar
              barStyle={isDarkMode ? 'light-content' : 'dark-content'}
              backgroundColor={COLORS.background}
            />
            <AppNavigator />
          </LanguageProvider>
        </AuthProvider>
      </StripeProvider>
    </SafeAreaProvider>
  );
}

export default App;
