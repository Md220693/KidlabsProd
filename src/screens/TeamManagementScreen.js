import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, Alert, StyleSheet } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { canManageTeam } from '../constants/accessControl';
import OrganizationService from '../services/OrganizationService';

const TeamManagementScreen = ({ navigation }) => {
  const { user, loading } = useAuth();
  const [members, setMembers] = useState([]);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');

  const load = useCallback(async () => {
    if (!user?.organizerId) return;
    const list = await OrganizationService.listMembers(user.organizerId);
    setMembers(list);
  }, [user?.organizerId]);

  useEffect(() => {
    if (!loading && !canManageTeam(user)) {
      navigation.replace('Unauthorized', {
        message: 'Team management is available to organizer admins only.',
      });
      return;
    }
    load();
  }, [loading, navigation, user, load]);

  if (!loading && !canManageTeam(user)) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Access denied.</Text>
      </View>
    );
  }

  const invite = async () => {
    const result = await OrganizationService.inviteMember(user, { email, name });
    Alert.alert(result.success ? 'Invitation created' : 'Error', result.message || '');
    if (result.success) {
      setEmail('');
      setName('');
      load();
    }
  };

  const remove = async member => {
    const result = await OrganizationService.removeMember(user, member.id);
    if (!result.success) {
      Alert.alert('Error', result.message || 'Unable to remove member');
      return;
    }
    load();
  };

  return (
    <View style={styles.page}>
      <Text style={styles.title}>Team Management</Text>
      <TextInput placeholder="Name" value={name} onChangeText={setName} style={styles.input} />
      <TextInput
        placeholder="Email"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
        style={styles.input}
      />
      <TouchableOpacity style={styles.button} onPress={invite}>
        <Text style={styles.buttonText}>Invite team member</Text>
      </TouchableOpacity>

      <FlatList
        data={members}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <View style={styles.member}>
            <Text style={styles.memberName}>{item.name || item.email}</Text>
            <Text style={styles.memberMeta}>
              {item.role} · {item.status || 'active'}
            </Text>
            {item.id !== user.id && (
              <TouchableOpacity onPress={() => remove(item)}>
                <Text style={styles.remove}>Remove</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  page: { flex: 1, padding: 24, gap: 10, backgroundColor: '#fff' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 26, fontWeight: '700' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10 },
  button: { backgroundColor: '#dff3ee', padding: 12, borderRadius: 8 },
  buttonText: { fontWeight: '600' },
  member: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#ddd' },
  memberName: { fontSize: 16, fontWeight: '600' },
  memberMeta: { color: '#666', marginTop: 2 },
  remove: { color: '#c62828', marginTop: 4 },
});

export default TeamManagementScreen;
