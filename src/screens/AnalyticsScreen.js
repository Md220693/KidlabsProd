import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { canViewAnalytics } from '../constants/accessControl';

const AnalyticsScreen = ({ navigation }) => {
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !canViewAnalytics(user)) {
      navigation.replace('Unauthorized', {
        message: 'Analytics are unavailable for this account.',
      });
    }
  }, [loading, navigation, user]);

  if (!loading && !canViewAnalytics(user)) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Access denied.</Text>
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <Text style={styles.title}>Analytics</Text>
      <Text style={styles.body}>
        Basic analytics access is available to organizer admins and team members.
      </Text>
      <Text style={styles.body}>
        This screen can be expanded later to show bookings, event performance, and revenue trends.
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

export default AnalyticsScreen;
