# KidLabs Admin - React Native App

A professional event management app for families and children activities with multi-language support (Italian/English).

## 🏗️ Project Structure

```
src/
├── assets/           # Images, fonts, and other static assets
├── components/       # Reusable UI components
├── constants/        # App constants and theme configuration
├── data/            # Mock data and static data files
├── locales/         # Internationalization files
├── navigation/      # Navigation configuration
├── screens/         # App screens/pages
└── utils/           # Utility functions and helpers
```

## 📱 Screens

### 1. Login Screen
- User authentication with email/password
- Language toggle (IT/EN)
- Modern UI with theme colors

### 2. Home Screen
- Event listing with search functionality
- Filter options (State, City, Date)
- Event cards with images, dates, and pricing
- Navigation to event details

### 3. Add Event Screen
- Create new events
- Image upload placeholder
- Event name and description fields
- Publish functionality

### 4. Event Details Screen
- Complete event information
- Date, location, age group, and pricing
- Modify event button
- Share functionality

### 5. Profile Screen
- User profile with balance display
- Settings and preferences
- Language switching
- WhatsApp integration
- Privacy policy access
- Logout functionality

## 🎨 Design Features

- **Theme Colors**: Teal primary color (#4A9B9B) matching the provided designs
- **Modern UI**: Clean, card-based design with shadows and rounded corners
- **Responsive**: Optimized for mobile devices
- **Icons**: Material Design icons throughout the app
- **Typography**: System fonts with proper hierarchy

## 🌐 Internationalization

- **Languages**: Italian (default) and English
- **Auto-detection**: Uses device language as default
- **Dynamic switching**: Users can change language in-app
- **Complete coverage**: All UI text is translatable

## 🧭 Navigation

- **Bottom Tab Navigation**: Home, Add Event (floating button), Profile
- **Stack Navigation**: Login → Main App → Event Details
- **Gesture Support**: Native navigation gestures

## 🔧 Key Dependencies

- `@react-navigation/native` - Navigation framework
- `@react-navigation/bottom-tabs` - Bottom tab navigation
- `@react-navigation/stack` - Stack navigation
- `react-native-vector-icons` - Icon library
- `react-i18next` - Internationalization
- `react-native-localize` - Device locale detection
- `react-native-gesture-handler` - Gesture support

## 🚀 Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. For iOS, install pods:
   ```bash
   cd ios && pod install
   ```

3. Run the app:
   ```bash
   # For Android
   npm run android
   
   # For iOS
   npm run ios
   ```

## 📝 Features Implemented

- ✅ Multi-language support (IT/EN)
- ✅ Professional folder structure
- ✅ Theme-based design system
- ✅ Navigation with bottom tabs
- ✅ All required screens matching designs
- ✅ Mock data for events
- ✅ Search and filter functionality
- ✅ Image upload placeholders
- ✅ Profile management
- ✅ Language switching

## 🎯 Future Enhancements

- Image picker integration
- Real backend API integration
- Push notifications
- Event booking system
- Payment integration
- Social media sharing
- Offline support
- User registration flow
