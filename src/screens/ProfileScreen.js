import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  ScrollView,
  Image,
  StatusBar,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { launchImageLibrary } from 'react-native-image-picker';

import { COLORS, FONTS, FONT_SIZES, SPACING, BORDER_RADIUS, SHADOWS } from '../constants/theme';
import { images } from '../assets';
import { useLanguage } from '../contexts/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import UserService from '../services/UserService';
import { canManageSubscription, canManageTeam, canManageBilling, canManageOrganization, canManageUsers } from '../constants/accessControl';

const { width, height } = Dimensions.get('window');

const ProfileScreen = ({ navigation }) => {
  const { translate } = useLanguage();
  const { t } = useTranslation();
  const { user, updateUser, logout } = useAuth();
  
  // State management
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    city: user?.city || '',
    profileImage: user?.profileImage || '',
  });
  const [newProfileImage, setNewProfileImage] = useState(null);

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        city: user.city || '',
        profileImage: user.profileImage || '',
      });
    }
  }, [user]);

  /**
   * Handle input change
   */
  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  /**
   * Handle profile image selection
   */
  const handleImageSelect = () => {
    const options = {
      mediaType: 'photo',
      includeBase64: false,
      maxHeight: 2000,
      maxWidth: 2000,
      quality: 0.8,
    };

    launchImageLibrary(options, (response) => {
      if (response.didCancel || response.error) {
        return;
      }

      if (response.assets && response.assets[0]) {
        const imageFile = response.assets[0];
        
        // Validate image size (max 5MB)
        if (imageFile.fileSize > 5 * 1024 * 1024) {
          Alert.alert('Error', 'Image size should be less than 5MB');
          return;
        }

        setNewProfileImage(imageFile);
        setFormData(prev => ({
          ...prev,
          profileImage: imageFile.uri
        }));
      }
    });
  };

  /**
   * Handle profile update
   */
  const handleUpdateProfile = async () => {
    if (!user?.id) {
      Alert.alert('Error', 'User ID not found');
      return;
    }

    setLoading(true);

    try {
      const result = await UserService.updateUserProfile(
        user.id,
        formData,
        newProfileImage
      );

      if (result.success) {
        // Update user in context
        await updateUser({
          id: user.id,
          ...result.user.toFirebaseObject()
        });

        setEditing(false);
        setNewProfileImage(null);
        Alert.alert('Success', 'Profile updated successfully');
      } else {
        Alert.alert('Error', result.message);
      }
    } catch (error) {
      console.error('Update profile error:', error);
      Alert.alert('Error', 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle logout
   */
  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            const result = await logout();
            if (result.success) {
              navigation.reset({
                index: 0,
                routes: [{ name: 'Login' }],
              });
            }
          },
        },
      ]
    );
  };

  /**
   * Cancel editing
   */
  const cancelEditing = () => {
    setEditing(false);
    setNewProfileImage(null);
    setFormData({
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      city: user?.city || '',
      profileImage: user?.profileImage || '',
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.primary} translucent />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          {/* <Icon name="arrow-back" size={24} color={COLORS.white} /> */}
          <Image source={images.back} style={{
                 width: 20,
                 height: 20,
                //  marginRight: 12,
                 tintColor: '#FFFF',
                 marginHorizontal:5
                //  marginLeft:10
               }} />
        </TouchableOpacity>
        
        <Text style={styles.headerTitle}>Profile</Text>
        
        <TouchableOpacity 
          style={styles.editButton}
          onPress={editing ? cancelEditing : () => setEditing(true)}
        >
          {/* <Icon name={editing ? 'close' : 'edit'} size={20} color={COLORS.white} /> */}
          <Image source={editing ? images.remove:images.edit} style={{
                 width: 30,
                 height: 30,
                //  marginRight: 12,
                 tintColor: '#FFFF',
                //  marginHorizontal:5
                //  marginLeft:10
               }} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView 
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Profile Image Section */}
        <View style={styles.profileSection}>
          <View style={styles.profileImageContainer}>
            <TouchableOpacity 
              style={styles.imageWrapper}
              onPress={editing ? handleImageSelect : null}
              disabled={!editing}
            >
              {formData.profileImage ? (
                <Image 
                  source={{ uri: formData.profileImage }} 
                  style={styles.profileImage} 
                />
              ) : (
                <View style={styles.imagePlaceholder}>
                  {/* <Icon name="person" size={50} color={COLORS.textSecondary} /> */}
                  <Image source={images.profile} style={{
                 width: 80,
                 height: 80,
                //  marginRight: 12,
                 tintColor: '#4A9B8E',
                //  marginHorizontal:10
                //  marginLeft:10
               }} />
                </View>
              )}
              
              {editing && (
                <View style={styles.imageOverlay}>
                  {/* <Icon name="camera-alt" size={24} color={COLORS.white} /> */}
                  <Image source={images.camera} style={{
                 width: 20,
                 height: 20,
                //  marginRight: 12,
                 tintColor: '#FFFF',
                 marginHorizontal:5
                //  marginLeft:10
               }} />
                </View>
              )}
            </TouchableOpacity>
            
            <Text style={{
   fontSize: FONT_SIZES.lg,
   color: COLORS.white,
   fontFamily: 'Poppins-Medium',
   textAlign: 'center',
   marginBottom: SPACING.md,
 }}>
              {editing ? 'Tap to change photo' : user?.getDisplayName()?.toUpperCase()}
            </Text>
            
           
          </View>
        </View>

        {/* Profile Form */}
        <View style={styles.formContainer}>
          {/* Name */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Full Name</Text>
            <View style={[styles.inputWrapper, !editing && styles.inputDisabled]}>
              {/* <Icon name="person-outline" size={20} color={COLORS.textSecondary} style={styles.inputIcon} /> */}
              <Image source={images.profile} style={{
                 width: 20,
                 height: 20,
                //  marginRight: 12,
                 tintColor: '#4A9B8E',
                 marginHorizontal:5
                //  marginLeft:10
               }} />
              <TextInput
                style={styles.input}
                value={formData.name}
                onChangeText={(text) => handleInputChange('name', text)}
                placeholder="Enter your full name"
                editable={editing}
                placeholderTextColor={COLORS.textSecondary}
              />
            </View>
          </View>

          {/* Email */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Email</Text>
            <View style={[styles.inputWrapper, styles.inputDisabled]}>
              {/* <Icon name="email" size={20} color={COLORS.textSecondary} style={styles.inputIcon} /> */}
              <Image source={images.mail} style={{
                 width: 20,
                 height: 20,
                //  marginRight: 12,
                 tintColor: '#4A9B8E',
                 marginHorizontal:5
                //  marginLeft:10
               }} />
              <TextInput
                style={styles.input}
                value={formData.email}
                placeholder="Email address"
                editable={false}
                placeholderTextColor={COLORS.textSecondary}
              />
            </View>
            <Text style={styles.inputHint}>Email cannot be changed</Text>
          </View>

          {/* Phone */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Phone Number</Text>
            <View style={[styles.inputWrapper, !editing && styles.inputDisabled]}>
              {/* <Icon name="phone" size={20} color={COLORS.textSecondary} style={styles.inputIcon} /> */}
              <Image source={images.phone} style={{
                 width: 20,
                 height: 20,
                //  marginRight: 12,
                 tintColor: '#4A9B8E',
                 marginHorizontal:5
                //  marginLeft:10
               }} />
              <TextInput
                style={styles.input}
                value={formData.phone}
                onChangeText={(text) => handleInputChange('phone', text)}
                placeholder="Enter your phone number"
                keyboardType="phone-pad"
                editable={editing}
                placeholderTextColor={COLORS.textSecondary}
              />
            </View>
          </View>

          {/* City */}
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>City</Text>
            <View style={[styles.inputWrapper, !editing && styles.inputDisabled]}>
              {/* <Icon name="location-city" size={20} color={COLORS.textSecondary} style={styles.inputIcon} /> */}
              <Image source={images.location} style={{
                 width: 20,
                 height: 20,
                //  marginRight: 12,
                 tintColor: '#4A9B8E',
                 marginHorizontal:5
                //  marginLeft:10
               }} />
              <TextInput
                style={styles.input}
                value={formData.city}
                onChangeText={(text) => handleInputChange('city', text)}
                placeholder="Enter your city"
                editable={editing}
                placeholderTextColor={COLORS.textSecondary}
              />
            </View>
          </View>

          {/* Account Info */}
          <View style={styles.accountInfo}>
            <Text style={styles.sectionTitle}>Account Information</Text>
            
            <View style={styles.infoCard}>
              <View style={styles.infoRow}>
                {/* <Icon name="verified-user" size={20} color={COLORS.primary} /> */}
                <Image source={images.verify} style={{
                 width: 20,
                 height: 20,
                //  marginRight: 12,
                 tintColor: '#4A9B8E',
                 marginHorizontal:5
                //  marginLeft:10
               }} />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Account Type</Text>
                  <Text style={styles.infoValue}>
                    {user?.role === 'super_admin'
                      ? 'Super Admin'
                      : user?.role === 'organizer_admin'
                        ? 'Organizer Admin'
                        : user?.role === 'team_member'
                          ? 'Team Member'
                          : 'User'}
                  </Text>
                </View>
              </View>
              
              <View style={styles.infoRow}>
                {/* <Icon name="event" size={20} color={COLORS.primary} /> */}
                <Image source={images.event} style={{
                 width: 20,
                 height: 20,
                //  marginRight: 12,
                 tintColor: '#4A9B8E',
                 marginHorizontal:5
                //  marginLeft:10
               }} />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Member Since</Text>
                  <Text style={styles.infoValue}>
                    {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                  </Text>
                </View>
              </View>
              
              <View style={styles.infoRow}>
                {/* <Icon name="access-time" size={20} color={COLORS.primary} /> */}
                <Image source={images.key} style={{
                 width: 20,
                 height: 20,
                //  marginRight: 12,
                 tintColor: '#4A9B8E',
                 marginHorizontal:5
                //  marginLeft:10
               }} />
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Last Login</Text>
                  <Text style={styles.infoValue}>
                    {user?.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString() : 'N/A'}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {(canManageSubscription(user) || canManageTeam(user) || canManageBilling(user) || canManageOrganization(user) || canManageUsers(user)) && (
        <View style={styles.managementButtons}>
          {canManageSubscription(user) && <TouchableOpacity style={styles.managementButton} onPress={() => navigation.navigate('Subscription')}><Text style={styles.managementButtonText}>Subscription & Billing</Text></TouchableOpacity>}
          {canManageBilling(user) && <TouchableOpacity style={styles.managementButton} onPress={() => navigation.navigate('Billing')}><Text style={styles.managementButtonText}>Billing</Text></TouchableOpacity>}
          {canManageTeam(user) && <TouchableOpacity style={styles.managementButton} onPress={() => navigation.navigate('TeamManagement')}><Text style={styles.managementButtonText}>Team Management</Text></TouchableOpacity>}
          {canManageOrganization(user) && <TouchableOpacity style={styles.managementButton} onPress={() => navigation.navigate('OrganizationSettings')}><Text style={styles.managementButtonText}>Organization Settings</Text></TouchableOpacity>}
          {canManageUsers(user) && <TouchableOpacity style={styles.managementButton} onPress={() => navigation.navigate('ManageUsers')}><Text style={styles.managementButtonText}>Manage Users</Text></TouchableOpacity>}
        </View>
      )}

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        {editing ? (
          <TouchableOpacity
            style={[styles.saveButton, loading && styles.buttonDisabled]}
            onPress={handleUpdateProfile}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={COLORS.white} size="small" />
            ) : (
              <>
                {/* <Icon name="save" size={20} color={COLORS.white} /> */}
                <Image source={images.save} style={{
                 width: 20,
                 height: 20,
                //  marginRight: 12,
                 tintColor: '#4A9B8E',
                 marginHorizontal:5
                //  marginLeft:10
               }} />
                <Text style={styles.saveButtonText}>Save Changes</Text>
              </>
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            {/* <Icon name="logout" size={20} color={COLORS.error} /> */}
            <Image source={images.logout} style={{
                 width: 20,
                 height: 20,
                //  marginRight: 12,
                 tintColor: COLORS.error,
                 marginHorizontal:5
                //  marginLeft:10
               }} />
            <Text style={styles.logoutButtonText}>Logout</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    paddingTop: Platform.OS === 'ios' ? 60 : (StatusBar.currentHeight || 24) + 20,
    backgroundColor: COLORS.primary,
    ...SHADOWS.medium,
  },
  keyboardContainer: {
    flex: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: FONT_SIZES.xl,
    fontFamily: 'Poppins-Bold',
    color: COLORS.white,
  },
  editButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  profileSection: {
    backgroundColor: COLORS.primary,
    paddingBottom: SPACING.xxl,
    alignItems: 'center',
    position: 'relative',
  },
  profileImageContainer: {
    alignItems: 'center',
  },
  imageWrapper: {
    position: 'relative',
    marginBottom: SPACING.sm,
  },
  profileImage: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 5,
    borderColor: COLORS.white,
  },
  imagePlaceholder: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 5,
    borderColor: COLORS.white,
    ...SHADOWS.medium,
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 5,
    right: 5,
    backgroundColor: COLORS.secondary,
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: COLORS.white,
    ...SHADOWS.medium,
  },
  imageHint: {
    fontSize: FONT_SIZES.lg,
    color: COLORS.white,
    fontFamily: 'Poppins-Medium',
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  adminBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.lg,
  },
  adminBadgeText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Poppins-Medium',
    marginLeft: SPACING.xs,
  },
  formContainer: {
    backgroundColor: COLORS.background,
    marginTop: -SPACING.xxl,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xxl,
    paddingBottom: SPACING.lg,
    flex: 1,
    ...SHADOWS.large,
  },
  inputContainer: {
    marginBottom: SPACING.lg,
  },
  inputLabel: {
    fontSize: FONT_SIZES.sm,
    fontFamily: 'Poppins-Medium',
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    minHeight: 56,
    ...SHADOWS.small,
  },
  inputDisabled: {
    backgroundColor: '#F8F9FA',
    borderColor: '#E9ECEF',
  },
  inputIcon: {
    marginRight: SPACING.sm,
  },
  input: {
    flex: 1,
    paddingVertical: SPACING.sm,
    fontSize: FONT_SIZES.md,
    fontFamily: "Poppins-Regular",
    color: COLORS.text,
  },
  inputHint: {
    fontSize: FONT_SIZES.xs,
    fontFamily: 'Poppins-Light',
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  accountInfo: {
    marginTop: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontFamily: 'Poppins-Bold',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  infoCard: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOWS.medium,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F3F4',
  },
  infoContent: {
    marginLeft: SPACING.sm,
    flex: 1,
  },
  infoLabel: {
    fontSize: FONT_SIZES.sm,
    fontFamily: "Poppins-Regular",
    color: COLORS.textSecondary,
  },
  infoValue: {
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-Medium',
    color: COLORS.text,
    marginTop: 2,
  },
  actionButtons: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  managementButtons: { paddingHorizontal: SPACING.lg, gap: SPACING.sm, marginBottom: SPACING.sm },
  managementButton: { backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.primary, borderRadius: BORDER_RADIUS.md, padding: SPACING.md, alignItems: 'center' },
  managementButtonText: { color: COLORS.primary, fontFamily: 'Poppins-SemiBold' },
  saveButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.xl,
    paddingVertical: SPACING.lg,
    minHeight: 56,
    ...SHADOWS.medium,
  },
  buttonDisabled: {
    backgroundColor: COLORS.textSecondary,
  },
  saveButtonText: {
    color: COLORS.white,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-Bold',
    marginLeft: SPACING.xs,
  },
  logoutButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.error,
    borderRadius: BORDER_RADIUS.xl,
    paddingVertical: SPACING.lg,
    minHeight: 56,
    backgroundColor: 'rgba(220, 53, 69, 0.05)',
  },
  logoutButtonText: {
    color: COLORS.error,
    fontSize: FONT_SIZES.md,
    fontFamily: 'Poppins-Medium',
    marginLeft: SPACING.xs,
  },
});

export default ProfileScreen;
