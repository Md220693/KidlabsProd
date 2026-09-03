import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { canManageSubscription, PLANS } from '../constants/accessControl';
import OrganizationService from '../services/OrganizationService';

const SubscriptionScreen = ({ navigation }) => {
  const { user, loading } = useAuth();
  const [organization, setOrganization] = useState(null);

  useEffect(() => {
    if (!loading && !canManageSubscription(user)) {
      navigation.replace('Unauthorized', {
        message: 'Subscription management is available to organizer admins only.',
      });
      return;
    }

    if (user?.organizerId) {
      OrganizationService.getOrganization(user.organizerId).then(setOrganization);
    }
  }, [loading, navigation, user]);

  if (!loading && !canManageSubscription(user)) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Access denied.</Text>
      </View>
    );
  }

  const plan = organization?.subscription || PLANS.free;

  const handleChangePlan = async planKey => {
    const result = await OrganizationService.changePlan(user, planKey, user?.organizerId);
    if (result.success) {
      const nextOrganization = await OrganizationService.getOrganization(user.organizerId);
      setOrganization(nextOrganization);
    } else {
      Alert.alert('Error', result.message);
    }
  };

  return (
    <View style={styles.page}>
      <Text style={styles.title}>Subscription</Text>
      <Text style={styles.meta}>Plan: {plan.label || plan.key || 'Free'}</Text>
      <Text style={styles.meta}>Price: €{plan.price || 0}</Text>
      <Text style={styles.meta}>Event limit: {plan.eventLimit == null ? 'Unlimited' : plan.eventLimit}</Text>
      <Text style={styles.meta}>Commission: {Math.round((plan.commission || 0) * 100)}%</Text>
      <Text style={styles.meta}>Max users: {plan.maxUsers || 1}</Text>
      <Text style={styles.note}>
        Payment processing is not wired in this frontend yet, but the business rules are ready.
      </Text>

      {Object.keys(PLANS).map(key => (
        <TouchableOpacity
          key={key}
          style={styles.button}
          onPress={() => handleChangePlan(key)}
        >
          <Text style={styles.buttonText}>{PLANS[key].label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  page: { flex: 1, padding: 24, backgroundColor: '#fff', gap: 12 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '700' },
  meta: { fontSize: 16 },
  note: { marginTop: 8, color: '#666', lineHeight: 22 },
  button: { padding: 12, backgroundColor: '#dff3ee', borderRadius: 8, marginTop: 8 },
  buttonText: { fontWeight: '600' },
});

export default SubscriptionScreen;
