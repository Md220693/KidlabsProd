import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { canManageOrganization } from '../constants/accessControl';

const OrganizationSettingsScreen = ({ navigation }) => {
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !canManageOrganization(user)) {
      navigation.replace('Unauthorized', {
        message: 'Organization settings are available to organizer admins only.',
      });
    }
  }, [loading, navigation, user]);

  if (!loading && !canManageOrganization(user)) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Access denied.</Text>
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <Text style={styles.title}>Organization Settings</Text>
      <Text style={styles.body}>
        Organization settings are protected and limited to organizer admins and super admins.
      </Text>
      <Text style={styles.body}>
        Add branding, contact, and profile settings here when the existing data model is ready.
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  page: { flex: 1, padding: 24, backgroundColor: '#fff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '700', marginBottom: 12 },
  body: { fontSize: 16, lineHeight: 24, marginBottom: 12 },
});

export default OrganizationSettingsScreen;
