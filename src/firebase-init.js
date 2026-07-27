// Firebase is automatically initialized by React Native Firebase
// The configuration is read from google-services.json (Android) and GoogleService-Info.plist (iOS)

import { getApps } from '@react-native-firebase/app';

// Check if Firebase is initialized
const apps = getApps();
if (apps.length > 0) {
  console.log('Firebase initialized successfully');
  console.log('Available Firebase apps:', apps.map(app => app.name));
} else {
  console.warn('Firebase not initialized - check google-services.json configuration');
}

// Firebase services are automatically available after installation
// No manual initialization needed for React Native Firebase
