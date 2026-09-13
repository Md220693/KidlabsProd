/**
 * KidLabs Admin App
 * Event management app for families and children activities
 *
 * @format
 */

import React from 'react';
import { LogBox, StatusBar, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import 'react-native-gesture-handler';

import AppNavigator from './src/navigation/AppNavigator';
import './src/utils/i18n';
import { COLORS } from './src/constants/theme';
import { LanguageProvider } from './src/contexts/LanguageContext';
import { AuthProvider } from './src/contexts/AuthContext';
import { StripeProvider } from '@stripe/stripe-react-native';
import { STRIPE_PUBLISHABLE_KEY, STRIPE_MERCHANT_NAME } from './src/constants/stripeConfig';

// Initialize Firebase
import './src/firebase-init';

// Keep React Native's development warning banner from covering the app UI.
if (__DEV__) {
  LogBox.ignoreAllLogs(true);
}

function App() {
  const isDarkMode = useColorScheme() === 'dark';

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
