import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { COLORS, FONTS, SPACING } from '../constants/theme';
import { getPlan, getRole, PLANS, ROLES, canManageUsers } from '../constants/accessControl';
import { useAuth } from '../contexts/AuthContext';
import OrganizationService from '../services/OrganizationService';
import UserService from '../services/UserService';

const ROLE_OPTIONS = [ROLES.ORGANIZER_ADMIN, ROLES.TEAM_MEMBER, ROLES.LEGACY, ROLES.SUPER_ADMIN];

const ManageUsersScreen = ({ navigation }) => {
  const { user: actor } = useAuth();
  const [users, setUsers] = useState([]);
  const [subscriptions, setSubscriptions] = useState({});
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editor, setEditor] = useState(null);

  const loadUsers = async () => {
    setLoading(true);
    const result = await UserService.getAllUsers();
    if (!result.success) {
      Alert.alert('Manage Users', result.message || 'Unable to load users.');
      setLoading(false);
      return;
    }
    setUsers(result.users);
    const organizerIds = [...new Set(result.users.map(item => item.organizerId).filter(Boolean))];
    const entries = await Promise.all(organizerIds.map(async id => [id, await OrganizationService.getSubscription(id)]));
    setSubscriptions(Object.fromEntries(entries));
    setLoading(false);
  };

  useEffect(() => {
    if (!canManageUsers(actor)) {
      navigation.replace('Unauthorized', { message: 'Only super admins can manage users.' });
      return;
    }
    loadUsers();
  }, [actor, navigation]);

  const filteredUsers = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return users;
    return users.filter(item => [item.name, item.email, item.role, item.organizerId]
      .some(value => String(value || '').toLowerCase().includes(normalized)));
  }, [query, users]);

  const saveUser = async () => {
    if (!editor) return;
    setSaving(true);
    const result = await UserService.updateUserByAdmin(editor.id, {
      name: editor.name || '',
      phone: editor.phone || '',
      city: editor.city || '',
      role: editor.role || ROLES.LEGACY,
      organizerId: editor.organizerId || '',
    });
    setSaving(false);
    if (!result.success) {
      Alert.alert('Update failed', result.message || 'Unable to update user.');
      return;
    }
    setUsers(current => current.map(item => item.id === editor.id ? { ...item, ...editor } : item));
    setEditor(null);
  };

  const changePlan = (item, planKey) => {
    if (!item.organizerId) {
      Alert.alert('Plan', 'This user is not linked to an organizer.');
      return;
    }
    Alert.alert('Change plan', `Set ${getPlan(planKey).label} for ${item.organizerId}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Change', onPress: async () => {
        const result = await OrganizationService.changePlan(actor, planKey, item.organizerId);
        if (!result.success) {
          Alert.alert('Plan', result.message || 'Unable to change plan.');
          return;
        }
        setSubscriptions(current => ({ ...current, [item.organizerId]: result.plan }));
      } },
    ]);
  };

  const deleteUser = item => {
    if (item.id === actor?.id) {
      Alert.alert('Delete user', 'You cannot delete the currently signed-in admin.');
      return;
    }
    Alert.alert('Delete user', `Permanently delete ${item.email || item.name || 'this user'}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        const result = await UserService.deleteUserByAdmin(item.id);
        if (!result.success) {
          Alert.alert('Delete failed', result.message || 'Unable to delete user.');
          return;
        }
        setUsers(current => current.filter(user => user.id !== item.id));
      } },
    ]);
  };

  const renderUser = ({ item }) => {
    const subscription = subscriptions[item.organizerId] || getPlan('free');
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.identity}>
            <Text style={styles.name}>{item.name || 'Unnamed user'}</Text>
            <Text style={styles.email}>{item.email || 'No email'}</Text>
          </View>
          <Text style={styles.role}>{getRole(item).replace('_', ' ')}</Text>
        </View>
        <Text style={styles.meta}>Organizer: {item.organizerId || 'Not linked'}</Text>
        <Text style={styles.meta}>Plan: {subscription.label || 'Free'} - {subscription.status || 'active'}</Text>
        <View style={styles.actions}>
          <TouchableOpacity style={styles.secondaryButton} onPress={() => setEditor({ ...item })}>
            <Text style={styles.secondaryText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.deleteButton} onPress={() => deleteUser(item)}>
            <Text style={styles.deleteText}>Delete</Text>
          </TouchableOpacity>
        </View>
        {!!item.organizerId && (
          <View style={styles.planRow}>
            {Object.keys(PLANS).map(planKey => (
              <TouchableOpacity key={planKey} style={[styles.planButton, subscription.key === planKey && styles.selectedPlan]} onPress={() => changePlan(item, planKey)}>
                <Text style={[styles.planText, subscription.key === planKey && styles.selectedPlanText]}>{PLANS[planKey].label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>
    );
  };

  if (!canManageUsers(actor)) return null;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}><Text style={styles.back}>Back</Text></TouchableOpacity>
        <Text style={styles.title}>Manage Users</Text>
        <TouchableOpacity onPress={loadUsers}><Text style={styles.refresh}>Refresh</Text></TouchableOpacity>
      </View>
      <TextInput style={styles.search} value={query} onChangeText={setQuery} placeholder="Search name, email or organizer" placeholderTextColor={COLORS.textSecondary} />
      {loading ? <ActivityIndicator style={styles.loader} color={COLORS.primary} size="large" /> : (
        <FlatList data={filteredUsers} keyExtractor={item => item.id} renderItem={renderUser} contentContainerStyle={styles.list} ListEmptyComponent={<Text style={styles.empty}>No users found.</Text>} />
      )}

      <Modal visible={!!editor} transparent animationType="slide" onRequestClose={() => setEditor(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Edit User</Text>
            {['name', 'phone', 'city', 'organizerId'].map(field => (
              <TextInput key={field} style={styles.input} value={editor?.[field] || ''} onChangeText={value => setEditor(current => ({ ...current, [field]: value }))} placeholder={field} placeholderTextColor={COLORS.textSecondary} />
            ))}
            <Text style={styles.fieldLabel}>Role</Text>
            <View style={styles.roleRow}>{ROLE_OPTIONS.map(role => (
              <TouchableOpacity key={role} style={[styles.roleButton, editor?.role === role && styles.selectedRole]} onPress={() => setEditor(current => ({ ...current, role }))}>
                <Text style={styles.roleButtonText}>{role.replace('_', ' ')}</Text>
              </TouchableOpacity>
            ))}</View>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.secondaryButton} onPress={() => setEditor(null)}><Text style={styles.secondaryText}>Cancel</Text></TouchableOpacity>
              <TouchableOpacity style={styles.primaryButton} onPress={saveUser} disabled={saving}>{saving ? <ActivityIndicator color={COLORS.white} /> : <Text style={styles.primaryText}>Save</Text>}</TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { backgroundColor: COLORS.primary, padding: SPACING.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { color: COLORS.white, fontFamily: FONTS.medium },
  title: { color: COLORS.white, fontFamily: FONTS.bold, fontSize: 20 },
  refresh: { color: COLORS.white, fontFamily: FONTS.medium },
  search: { margin: SPACING.md, padding: SPACING.md, backgroundColor: COLORS.white, borderRadius: 10, color: COLORS.text },
  loader: { marginTop: SPACING.xl },
  list: { padding: SPACING.md, paddingTop: 0 },
  card: { backgroundColor: COLORS.white, borderRadius: 12, padding: SPACING.md, marginBottom: SPACING.md, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', gap: SPACING.sm },
  identity: { flex: 1 },
  name: { color: COLORS.text, fontFamily: FONTS.bold, fontSize: 16 },
  email: { color: COLORS.textSecondary, fontFamily: FONTS.regular, marginTop: 2 },
  role: { color: COLORS.primary, fontFamily: FONTS.medium, textTransform: 'capitalize' },
  meta: { color: COLORS.textSecondary, fontFamily: FONTS.regular, marginTop: 6 },
  actions: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.md },
  secondaryButton: { borderWidth: 1, borderColor: COLORS.primary, borderRadius: 8, paddingVertical: 9, paddingHorizontal: 18 },
  secondaryText: { color: COLORS.primary, fontFamily: FONTS.medium },
  deleteButton: { borderWidth: 1, borderColor: COLORS.error, borderRadius: 8, paddingVertical: 9, paddingHorizontal: 18 },
  deleteText: { color: COLORS.error, fontFamily: FONTS.medium },
  planRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: SPACING.md },
  planButton: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 6, paddingVertical: 5, paddingHorizontal: 8 },
  selectedPlan: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  planText: { color: COLORS.textSecondary, fontFamily: FONTS.medium, fontSize: 12 },
  selectedPlanText: { color: COLORS.white },
  empty: { textAlign: 'center', color: COLORS.textSecondary, marginTop: SPACING.xl, fontFamily: FONTS.regular },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  modal: { backgroundColor: COLORS.white, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: SPACING.lg },
  modalTitle: { color: COLORS.text, fontFamily: FONTS.bold, fontSize: 20, marginBottom: SPACING.md },
  input: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, padding: 11, marginBottom: SPACING.sm, color: COLORS.text, fontFamily: FONTS.regular },
  fieldLabel: { color: COLORS.text, fontFamily: FONTS.medium, marginTop: SPACING.sm, marginBottom: SPACING.sm },
  roleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  roleButton: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 6, padding: 7 },
  selectedRole: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight },
  roleButtonText: { color: COLORS.text, fontSize: 12 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: SPACING.sm, marginTop: SPACING.lg },
  primaryButton: { backgroundColor: COLORS.primary, borderRadius: 8, paddingVertical: 10, paddingHorizontal: 24 },
  primaryText: { color: COLORS.white, fontFamily: FONTS.medium },
});

export default ManageUsersScreen;
