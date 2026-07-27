import i18n from 'i18next';
import {initReactI18next} from 'react-i18next';
import {getLocales} from 'react-native-localize';

import en from '../locales/en';
import it from '../locales/it';

const resources = {
  en: {
    translation: en,
  },
  it: {
    translation: it,
  },
};

// Get device language
const deviceLanguage = getLocales()[0]?.languageCode || 'en';
const supportedLanguages = ['en', 'it'];
const fallbackLanguage = supportedLanguages.includes(deviceLanguage) 
  ? deviceLanguage 
  : 'en';

i18n.use(initReactI18next).init({
  resources,
  lng: fallbackLanguage,
  fallbackLng: 'en',
  debug: __DEV__,
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
