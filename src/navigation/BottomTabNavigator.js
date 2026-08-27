import React, {useState} from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {View, TouchableOpacity, StyleSheet, Image, Modal, Text, TouchableWithoutFeedback, FlatList} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {useTranslation} from 'react-i18next';

import HomeScreen from '../screens/HomeScreen';
import ProfileScreen from '../screens/ProfileScreen';
import BookingEventsScreen from '../screens/BookingEventsScreen';
import AnalyticsScreen from '../screens/AnalyticsScreen';
import {COLORS, SPACING} from '../constants/theme';
import {images} from '../assets';

const Tab = createBottomTabNavigator();

const CustomTabButton = ({children, onPress}) => (
  <TouchableOpacity
    style={styles.customTabButton}
    activeOpacity={0.8}
    onPress={onPress}>
      <Image
              source={images.plus}
              style={{
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  }}
            />
    {/* <View style={styles.customTabButtonInner}>{children}</View> */}
  </TouchableOpacity>
);


const BottomTabNavigator = ({navigation}) => {
  const {t, i18n} = useTranslation();
  const [modalVisible, setModalVisible] = useState(false);

  const FloatingLanguageButton = () => (
    <TouchableOpacity
      style={styles.floatingLanguageButton}
      onPress={() => setModalVisible(true)}
      activeOpacity={0.8}>
      <Image source={images.language} style={styles.languageButtonIcon} />
      <Text style={styles.languageButtonText}>
        {i18n?.language?.toUpperCase()}
      </Text>
    </TouchableOpacity>
  );

  const handleLanguageSelect = lang => {
    i18n.changeLanguage(lang);
    setModalVisible(false);
  };

  return (
    <>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarStyle: styles.tabBar,
          tabBarActiveTintColor: COLORS.primary,
          tabBarInactiveTintColor: COLORS.gray,
          tabBarLabelStyle: styles.tabBarLabel,
        }}>
        <Tab.Screen
          name="Home"
          component={HomeScreen}
          options={{
            tabBarLabel: t('navigation.home'),
            tabBarIcon: ({color, size}) => (
              <Image source={images.home} style={{width: size, height: size, tintColor: color}} />
            ),
          }}
        />
        <Tab.Screen
          name="AddEvent"
          component={View} // Placeholder - will navigate to AddEvent screen
          options={{
            tabBarLabel: '',
            tabBarButton: props => (
              <CustomTabButton
                {...props}
                onPress={() => navigation.navigate('AddEvent')}
              />
            ),
          }}
        />
        <Tab.Screen
          name="BookingEvents"
          component={BookingEventsScreen}
          options={{
            tabBarLabel: t('navigation.bookings'),
            tabBarIcon: ({color, size}) => (
              <Image source={images.bookedEvents} style={{width: size, height: size, tintColor: color}} />
            ),
          }}
        />
        <Tab.Screen
          name="Analytics"
          component={AnalyticsScreen}
          options={{
            tabBarLabel: t('navigation.analytics') || 'Analytics',
            tabBarIcon: ({color, size}) => (
              <Image source={images.event} style={{width: size, height: size, tintColor: color}} />
            ),
          }}
        />
      </Tab.Navigator>
    </>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    height: 80,
    paddingBottom: SPACING.md,
    paddingTop: SPACING.sm,
  },
  tabBarLabel: {
    fontSize: 12,
    fontFamily: 'Poppins-Medium',
  },
  customTabButton: {
    top: -20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  customTabButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
  // Floating Language Button Styles
  floatingLanguageButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    backgroundColor: COLORS.white,
    borderRadius: 25,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 1000,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  languageButtonIcon: {
    width: 20,
    height: 20,
    tintColor: COLORS.primary,
    marginRight: 6,
  },
  languageButtonText: {
    fontSize: 12,
    fontFamily: 'Poppins-SemiBold',
    color: COLORS.primary,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: 'Poppins-Bold',
    color: COLORS.text,
  },
  closeButton: {
    padding: 4,
  },
  languageList: {
    paddingVertical: 8,
  },
  languageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  selectedLanguageOption: {
    backgroundColor: COLORS.background,
  },
  languageInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flagText: {
    fontSize: 24,
    marginRight: 12,
  },
  languageLabel: {
    fontSize: 16,
    color: COLORS.text,
    fontFamily: 'Poppins-Medium',
  },
  selectedLanguageLabel: {
    color: COLORS.primary,
    fontFamily: 'Poppins-SemiBold',
  },
});

export default BottomTabNavigator;
