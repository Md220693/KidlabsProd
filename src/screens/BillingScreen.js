import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { canManageBilling, getPlan } from '../constants/accessControl';
import OrganizationService from '../services/OrganizationService';
import { COLORS } from '../constants/theme';

const BillingScreen = ({ navigation }) => {
  const { user, loading } = useAuth();
  const [organization, setOrganization] = useState(null);

  const loadOrganization = useCallback(async () => {
    if (!user?.organizerId) {
      setOrganization(null);
      return;
    }
    const nextOrganization = await OrganizationService.getOrganization(user.organizerId);
    setOrganization(nextOrganization);
  }, [user?.organizerId]);

  useEffect(() => {
    if (!loading && !canManageBilling(user)) {
      navigation.replace('Unauthorized', {
        message: 'Billing is available to organizer admins only.',
      });
      return;
    }
    loadOrganization();
  }, [loading, loadOrganization, navigation, user]);

  if (!loading && !canManageBilling(user)) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Access denied.</Text>
      </View>
    );
  }

  const currentPlan = getPlan(organization?.subscription?.plan || organization?.subscription?.key || 'free');

  return (
    <View style={styles.page}>
      <Text style={styles.kicker}>Billing</Text>
      <Text style={styles.title}>Payment and subscription overview</Text>
      <Text style={styles.body}>
        Use the subscription screen to review plan details and launch Stripe checkout for paid
        plans.
      </Text>

      <View style={styles.card}>
        <Text style={styles.cardLabel}>Current plan</Text>
        <Text style={styles.cardValue}>{currentPlan.label}</Text>

        <Text style={styles.cardLabel}>Price</Text>
        <Text style={styles.cardValue}>
          {currentPlan.price ? `EUR ${currentPlan.price.toFixed(2)} / month` : 'Free'}
        </Text>

        <Text style={styles.cardLabel}>Event limit</Text>
        <Text style={styles.cardValue}>
          {currentPlan.eventLimit == null ? 'Unlimited' : currentPlan.eventLimit}
        </Text>
      </View>

      <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('Subscription')}>
        <Text style={styles.buttonText}>Open subscription management</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 24,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  kicker: {
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 6,
  },
  title: { fontSize: 28, fontWeight: '800', color: COLORS.text, marginBottom: 10 },
  body: { fontSize: 15, lineHeight: 22, color: COLORS.textSecondary, marginBottom: 20 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardLabel: { fontSize: 12, textTransform: 'uppercase', color: COLORS.textSecondary, marginTop: 12 },
  cardValue: { fontSize: 18, fontWeight: '800', color: COLORS.text, marginTop: 4 },
  button: {
    marginTop: 20,
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonText: { color: COLORS.white, fontWeight: '800' },
});

export default BillingScreen;
