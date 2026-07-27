import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  Dimensions,
  Image,
  Platform,
  FlatList,
  TouchableWithoutFeedback,
} from 'react-native';
import { useLanguage } from '../contexts/LanguageContext';
import { images } from '../assets';

const { width, height } = Dimensions.get('window');
const isTablet = width >= 768;

const LanguageSwitcher = ({ style, iconSize = 24, showText = false }) => {
  const { currentLanguage, changeLanguage, translate, availableLanguages } = useLanguage();
  const [modalVisible, setModalVisible] = useState(false);

  const handleLanguageSelect = (languageCode) => {
    changeLanguage(languageCode);
    setModalVisible(false);
  };

  const getCurrentLanguageInfo = () => {
    return availableLanguages.find(lang => lang.code === currentLanguage);
  };

  const currentLangInfo = getCurrentLanguageInfo();

  const renderLanguageItem = ({ item }) => (
    <TouchableOpacity
      style={[
        styles.languageOption,
        currentLanguage === item.code && styles.languageOptionSelected
      ]}
      onPress={() => handleLanguageSelect(item.code)}
    >
      <Text style={styles.languageFlag}>{item.flag}</Text>
      <Text style={[
        styles.languageOptionText,
        currentLanguage === item.code && styles.languageOptionTextSelected
      ]}>
        {item.name}
      </Text>
      {currentLanguage === item.code && (
        <Text style={styles.languageCheckmark}>✓</Text>
      )}
    </TouchableOpacity>
  );

  return (
    <>
      {/* Language Switch Button */}
      <TouchableOpacity
        style={[styles.languageButton, style]}
        onPress={() => setModalVisible(true)}
        activeOpacity={0.7}
      >
        <Image
          source={images.language}
          style={[
            styles.languageIcon,
            { width: iconSize, height: iconSize }
          ]}
          resizeMode="contain"
        />
        {showText && (
          <Text style={styles.languageButtonText}>
            {currentLangInfo?.flag} {currentLangInfo?.name}
          </Text>
        )}
      </TouchableOpacity>

      {/* Language Selection Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setModalVisible(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback onPress={() => {}}>
              <View style={styles.modalContent}>
                <Text style={styles.modalTitle}>
                  {translate('common.selectLanguage') || 'Seleziona Lingua / Select Language'}
                </Text>
                
                <FlatList
                  data={availableLanguages}
                  renderItem={renderLanguageItem}
                  keyExtractor={(item) => item.code}
                  showsVerticalScrollIndicator={false}
                />
                
                <TouchableOpacity
                  style={styles.modalCloseButton}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.modalCloseText}>
                    {translate('common.close') || 'Chiudi / Close'}
                  </Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  languageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: isTablet ? 25 : 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  languageIcon: {
    tintColor: '#4A9B8E',
  },
  languageButtonText: {
    marginLeft: 8,
    fontSize: 14,
    fontFamily: 'Poppins-Medium',
    color: '#4A9B8E',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: isTablet ? 20 : 15,
    padding: 20,
    width: '100%',
    maxWidth: isTablet ? 400 : 300,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  modalTitle: {
    fontSize: isTablet ? 22 : 18,
    fontFamily: 'Poppins-Bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 20,
  },
  languageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    paddingHorizontal: 15,
    marginBottom: 8,
    borderRadius: 12,
    backgroundColor: '#F8F9FA',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  languageOptionSelected: {
    backgroundColor: '#E8F4F3',
    borderColor: '#4A9B8E',
  },
  languageFlag: {
    fontSize: 24,
    marginRight: 15,
  },
  languageOptionText: {
    fontSize: 16,
    fontFamily: 'Poppins-Medium',
    color: '#333',
    flex: 1,
  },
  languageOptionTextSelected: {
    color: '#4A9B8E',
    fontFamily: 'Poppins-SemiBold',
  },
  languageCheckmark: {
    color: '#4A9B8E',
    fontSize: 18,
    fontFamily: 'Poppins-Bold',
  },
  modalCloseButton: {
    marginTop: 15,
    paddingVertical: 12,
    paddingHorizontal: 20,
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    alignItems: 'center',
  },
  modalCloseText: {
    fontSize: 16,
    fontFamily: 'Poppins-Medium',
    color: '#666',
  },
});

export default LanguageSwitcher;