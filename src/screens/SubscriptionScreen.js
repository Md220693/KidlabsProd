import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
  Modal,
  TouchableWithoutFeedback,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { canManageSubscription, getPlan, getRole, PLANS, ROLES } from '../constants/accessControl';
import OrganizationService from '../services/OrganizationService';
import SubscriptionService from '../services/SubscriptionService';
import { COLORS } from '../constants/theme';

const SubscriptionScreen = ({ navigation }) => {
  const { user, loading } = useAuth();
  const [organization, setOrganization] = useState(null);
  const [busyPlan, setBusyPlan] = useState(null);
  const [selectedPlanKey, setSelectedPlanKey] = useState(null);
  const [detailsVisible, setDetailsVisible] = useState(false);

  const loadOrganization = useCallback(async () => {
    if (!user?.organizerId) {
      setOrganization(null);
      return;
    }
    const nextOrganization = await OrganizationService.getOrganization(user.organizerId);
    setOrganization(nextOrganization);
  }, [user?.organizerId]);

  useEffect(() => {
    if (!loading && !canManageSubscription(user)) {
      navigation.replace('Unauthorized', {
        message: 'Subscription management is available to organizer admins only.',
      });
      return;
    }
    loadOrganization();
  }, [loading, loadOrganization, navigation, user]);

  if (!loading && !canManageSubscription(user)) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Access denied.</Text>
      </View>
    );
  }

  const plan = getPlan(organization?.subscription?.plan || organization?.subscription?.key || 'free');
  const status = organization?.subscription?.status || 'active';
  const isSuperAdmin = getRole(user) === ROLES.SUPER_ADMIN;
  const selectedPlan = selectedPlanKey ? PLANS[selectedPlanKey] : null;

  const formatPrice = value => {
    if (value == null || value === 0) {
      return 'Free';
    }
    return `EUR ${Number(value).toFixed(2)}`;
  };

  const openPlanDetails = planKey => {
    setSelectedPlanKey(planKey);
    setDetailsVisible(true);
  };

  const closePlanDetails = () => {
    if (busyPlan) {
      return;
    }
    setDetailsVisible(false);
  };

  const handleSelectPlan = async planKey => {
    if (!user?.organizerId && !isSuperAdmin) {
      Alert.alert('Error', 'Your account is not linked to an organizer yet.');
      return;
    }

    setBusyPlan(planKey);
    try {
      const result =
        planKey === 'free'
          ? await SubscriptionService.cancelToFree(user)
          : await SubscriptionService.startPaidPlan(user, planKey);

      if (result.cancelled) {
        return;
      }
      if (!result.success) {
        Alert.alert('Subscription', result.message);
        return;
      }
      await loadOrganization();
      Alert.alert('Subscription', result.message || 'Plan updated.');
    } finally {
      setBusyPlan(null);
    }
  };

  const handlePlanCardPress = planKey => {
    openPlanDetails(planKey);
  };

  const handlePrimaryAction = async () => {
    if (!selectedPlanKey) {
      return;
    }

    await handleSelectPlan(selectedPlanKey);
    setDetailsVisible(false);
  };

  return (
    <View style={styles.page}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.heroCard}>
          <Text style={styles.kicker}>Subscription & Billing</Text>
          <Text style={styles.title}>Manage your organizer plan</Text>
          <Text style={styles.heroText}>
            Tap a plan to review the details, then confirm the upgrade in Stripe Payment Sheet.
          </Text>
          <View style={styles.summaryRow}>
            <View style={styles.summaryPill}>
              <Text style={styles.summaryLabel}>Current plan</Text>
              <Text style={styles.summaryValue}>{plan.label}</Text>
            </View>
            <View style={styles.summaryPill}>
              <Text style={styles.summaryLabel}>Status</Text>
              <Text style={styles.summaryValue}>{status}</Text>
            </View>
          </View>
          <View style={styles.summaryRow}>
            <View style={styles.summaryPill}>
              <Text style={styles.summaryLabel}>Price</Text>
              <Text style={styles.summaryValue}>{formatPrice(plan.price)} / month</Text>
            </View>
            <View style={styles.summaryPill}>
              <Text style={styles.summaryLabel}>Billing cycle</Text>
              <Text style={styles.summaryValue}>
                {organization?.subscription?.currentPeriodEnd ? 'Active renewal' : 'No active billing'}
              </Text>
            </View>
          </View>
          {organization?.subscription?.currentPeriodEnd ? (
            <Text style={styles.renewalText}>
              Renews: {new Date(organization.subscription.currentPeriodEnd).toLocaleString()}
            </Text>
          ) : null}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Choose a plan</Text>
          <Text style={styles.sectionSubtitle}>Paid plans open a payment modal before checkout.</Text>
        </View>

        {Object.keys(PLANS).map(key => {
          const item = PLANS[key];
          const selected = plan.key === key;
          return (
            <TouchableOpacity
              key={key}
              style={[styles.planCard, selected && styles.planCardSelected]}
              onPress={() => handlePlanCardPress(key)}
              activeOpacity={0.86}
              disabled={!!busyPlan}
            >
              <View style={styles.planCardTop}>
                <View>
                  <Text style={styles.planLabel}>
                    {item.label}
                    {selected ? ' (current)' : ''}
                  </Text>
                  <Text style={styles.planPrice}>{formatPrice(item.price)} / month</Text>
                </View>
                <View style={[styles.badge, selected ? styles.badgeActive : styles.badgeNeutral]}>
                  <Text style={styles.badgeText}>{selected ? 'Selected' : 'Tap for details'}</Text>
                </View>
              </View>
              <Text style={styles.planMeta}>
                {item.eventLimit == null ? 'Unlimited events' : `${item.eventLimit} events`} - {item.maxUsers} users
              </Text>
              <Text style={styles.planMeta}>Commission: {Math.round((item.commission || 0) * 100)}%</Text>
            </TouchableOpacity>
          );
        })}

        <Text style={styles.note}>
          {isSuperAdmin
            ? 'Super admin can switch plans directly without Stripe.'
            : 'Organizers use Stripe Payment Sheet for paid plans. Free is applied immediately.'}
        </Text>
      </ScrollView>

      <Modal visible={detailsVisible} transparent animationType="fade" onRequestClose={closePlanDetails}>
        <TouchableWithoutFeedback onPress={closePlanDetails}>
          <View style={styles.modalBackdrop}>
            <TouchableWithoutFeedback>
              <View style={styles.modalCard}>
                <Text style={styles.modalKicker}>Plan details</Text>
                <Text style={styles.modalTitle}>{selectedPlan?.label || 'Plan'}</Text>
                <Text style={styles.modalPrice}>{formatPrice(selectedPlan?.price || 0)} / month</Text>

                <View style={styles.detailGrid}>
                  <View style={styles.detailChip}>
                    <Text style={styles.detailLabel}>Events</Text>
                    <Text style={styles.detailValue}>
                      {selectedPlan?.eventLimit == null ? 'Unlimited' : selectedPlan.eventLimit}
                    </Text>
                  </View>
                  <View style={styles.detailChip}>
                    <Text style={styles.detailLabel}>Commission</Text>
                    <Text style={styles.detailValue}>
                      {Math.round((selectedPlan?.commission || 0) * 100)}%
                    </Text>
                  </View>
                  <View style={styles.detailChip}>
                    <Text style={styles.detailLabel}>Users</Text>
                    <Text style={styles.detailValue}>{selectedPlan?.maxUsers || 1}</Text>
                  </View>
                  <View style={styles.detailChip}>
                    <Text style={styles.detailLabel}>Current plan</Text>
                    <Text style={styles.detailValue}>{plan.label}</Text>
                  </View>
                </View>

                <Text style={styles.modalBody}>
                  {selectedPlanKey === 'free'
                    ? 'Switching to Free will remove paid billing and keep the organizer active on the free tier.'
                    : 'Continue to Stripe to enter card details and confirm the paid subscription.'}
                </Text>

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.secondaryButton}
                    onPress={closePlanDetails}
                    disabled={!!busyPlan}
                  >
                    <Text style={styles.secondaryButtonText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.primaryButton,
                      (busyPlan || selectedPlan?.key === plan.key) && styles.primaryButtonDisabled,
                    ]}
                    onPress={handlePrimaryAction}
                    disabled={!!busyPlan || selectedPlan?.key === plan.key}
                  >
                    {busyPlan ? (
                      <ActivityIndicator color={COLORS.white} />
                    ) : (
                      <Text style={styles.primaryButtonText}>
                        {selectedPlanKey === 'free'
                          ? 'Switch to Free'
                          : `Upgrade to ${selectedPlan?.label || 'Plan'}`}
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 20, paddingBottom: 48, gap: 12 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  heroCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  kicker: {
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 6,
  },
  title: { fontSize: 28, fontWeight: '800', color: COLORS.text, marginBottom: 10 },
  heroText: { fontSize: 15, color: COLORS.textSecondary, lineHeight: 22 },
  summaryRow: { flexDirection: 'row', gap: 10, marginTop: 14 },
  summaryPill: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: COLORS.primaryLight,
    padding: 14,
  },
  summaryLabel: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 4 },
  summaryValue: { fontSize: 15, color: COLORS.text, fontWeight: '700' },
  renewalText: { marginTop: 12, color: COLORS.textSecondary, lineHeight: 20 },
  sectionHeader: { marginTop: 8 },
  sectionTitle: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  sectionSubtitle: { fontSize: 14, color: COLORS.textSecondary, marginTop: 4 },
  planCard: {
    padding: 16,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  planCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  planCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  planLabel: { fontWeight: '800', color: COLORS.text, fontSize: 17 },
  planPrice: { marginTop: 4, color: COLORS.textSecondary, fontSize: 14 },
  planMeta: { marginTop: 8, color: COLORS.textSecondary, fontSize: 13, lineHeight: 18 },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  badgeActive: { backgroundColor: COLORS.primary },
  badgeNeutral: { backgroundColor: '#EAECEF' },
  badgeText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  note: { marginTop: 4, marginBottom: 8, color: COLORS.textSecondary, lineHeight: 22 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 20,
  },
  modalKicker: {
    fontSize: 12,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    color: COLORS.primary,
    fontWeight: '800',
  },
  modalTitle: { marginTop: 6, fontSize: 26, fontWeight: '800', color: COLORS.text },
  modalPrice: { marginTop: 6, fontSize: 16, color: COLORS.textSecondary },
  detailGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 18 },
  detailChip: {
    width: '48%',
    borderRadius: 16,
    backgroundColor: COLORS.primaryLight,
    padding: 14,
  },
  detailLabel: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 4 },
  detailValue: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  modalBody: { marginTop: 16, color: COLORS.textSecondary, lineHeight: 22 },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 22 },
  secondaryButton: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
  secondaryButtonText: { color: COLORS.text, fontWeight: '700' },
  primaryButton: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: COLORS.primary,
  },
  primaryButtonDisabled: {
    opacity: 0.7,
  },
  primaryButtonText: { color: COLORS.white, fontWeight: '800' },
});

export default SubscriptionScreen;
