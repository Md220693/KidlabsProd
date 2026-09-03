import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { canManageBilling } from '../constants/accessControl';

const BillingScreen = ({ navigation }) => {
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !canManageBilling(user)) {
      navigation.replace('Unauthorized', {
        message: 'Billing is available to organizer admins only.',
      });
    }
  }, [loading, navigation, user]);

  if (!loading && !canManageBilling(user)) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Access denied.</Text>
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <Text style={styles.title}>Billing</Text>
      <Text style={styles.body}>
        Billing and payment provider integration are not configured in this frontend yet.
      </Text>
      <Text style={styles.body}>
        This route is protected and ready for the existing payment API when connected.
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

export default BillingScreen;
