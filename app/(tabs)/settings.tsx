import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useLinkedAccount } from '@/contexts/LinkedAccountContext';
import { useOSRSData } from '@/hooks/use-osrs-data';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

export default function SettingsScreen() {
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [tempUsername, setTempUsername] = useState('');
  const [linking, setLinking] = useState(false);

  const { linkedAccount, linkAccount, unlinkAccount, isLinked, username } = useLinkedAccount();
  const { data: playerData } = useOSRSData({ username: username || '' });

  const handleLinkAccount = async () => {
    if (!tempUsername.trim()) {
      Alert.alert('Error', 'Please enter a valid username');
      return;
    }

    setLinking(true);
    try {
      await linkAccount(tempUsername.trim());
      setShowLinkModal(false);
      setTempUsername('');
      Alert.alert('Success', `Linked account: ${tempUsername.trim()}`);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to verify account. Please check your connection.';
      Alert.alert('Error', errorMessage);
    } finally {
      setLinking(false);
    }
  };

  const handleUnlinkAccount = () => {
    Alert.alert(
      'Unlink Account',
      'Are you sure you want to unlink your account? This will remove all your goals and progress data.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unlink',
          style: 'destructive',
          onPress: async () => {
            try {
              await unlinkAccount();
              Alert.alert('Success', 'Account unlinked successfully');
            } catch (err) {
              Alert.alert('Error', 'Failed to unlink account');
            }
          }
        }
      ]
    );
  };

  const handleChangeName = () => {
    setShowLinkModal(true);
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <ThemedText type="title" style={styles.title}>
          Settings
        </ThemedText>

        {/* Account Section */}
        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Account
          </ThemedText>

          {isLinked ? (
            <View style={styles.accountCard}>
              <View style={styles.accountInfo}>
                <ThemedText type="defaultSemiBold" style={styles.username}>
                  {username}
                </ThemedText>
                {playerData && (
                  <ThemedText style={styles.accountDetail}>
                    Combat Level: {playerData.combat_level}
                  </ThemedText>
                )}
                {linkedAccount && (
                  <ThemedText style={styles.accountDetail}>
                    Linked: {new Date(linkedAccount.linkedAt).toLocaleDateString()}
                  </ThemedText>
                )}
              </View>

              <View style={styles.accountActions}>
                <TouchableOpacity
                  style={styles.changeAccountButton}
                  onPress={handleChangeName}
                >
                  <ThemedText style={styles.changeAccountButtonText}>
                    Change Account
                  </ThemedText>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.unlinkButton}
                  onPress={handleUnlinkAccount}
                >
                  <ThemedText style={styles.unlinkButtonText}>
                    Unlink Account
                  </ThemedText>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.noAccountCard}>
              <ThemedText style={styles.noAccountText}>
                No OSRS account linked
              </ThemedText>
              <ThemedText style={styles.noAccountSubtext}>
                Link your Old School RuneScape account to start tracking your skill goals
              </ThemedText>
              <TouchableOpacity
                style={styles.linkButton}
                onPress={() => setShowLinkModal(true)}
              >
                <ThemedText style={styles.linkButtonText}>
                  Link Account
                </ThemedText>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* App Info Section */}
        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            About
          </ThemedText>

          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <ThemedText style={styles.infoLabel}>App Version</ThemedText>
              <ThemedText style={styles.infoValue}>1.0.0</ThemedText>
            </View>

            <View style={styles.infoRow}>
              <ThemedText style={styles.infoLabel}>Data Source</ThemedText>
              <ThemedText style={styles.infoValue}>OSRS Hiscores</ThemedText>
            </View>

            <View style={styles.infoRow}>
              <ThemedText style={styles.infoLabel}>Refresh Interval</ThemedText>
              <ThemedText style={styles.infoValue}>2 hours</ThemedText>
            </View>
          </View>
        </View>

        {/* Data Management Section */}
        {isLinked && (
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Data
            </ThemedText>

            <View style={styles.dataCard}>
              <ThemedText style={styles.dataDescription}>
                Your goal data and progress is stored locally on your device. Unlinking your account will remove all data.
              </ThemedText>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Link/Change Account Modal */}
      <Modal
        visible={showLinkModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <ThemedView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={() => {
                if (!linking) {
                  setShowLinkModal(false);
                  setTempUsername('');
                }
              }}
              style={styles.modalCancelButton}
            >
              <ThemedText style={linking ? styles.disabledText : undefined}>
                Cancel
              </ThemedText>
            </TouchableOpacity>
            <ThemedText type="defaultSemiBold">
              {isLinked ? 'Change Account' : 'Link Account'}
            </ThemedText>
            <View style={styles.modalCancelButton} />
          </View>

          <View style={styles.modalContent}>
            <ThemedText type="subtitle" style={styles.modalTitle}>
              {isLinked ? 'Enter New OSRS Username' : 'Enter Your OSRS Username'}
            </ThemedText>

            <TextInput
              style={[styles.modalInput, linking && styles.disabledInput]}
              placeholder="Username"
              value={tempUsername}
              onChangeText={setTempUsername}
              autoCapitalize="none"
              autoCorrect={false}
              autoFocus={true}
              editable={!linking}
            />

            <TouchableOpacity
              style={[styles.modalLinkButton, linking && styles.modalLinkButtonDisabled]}
              onPress={handleLinkAccount}
              disabled={linking}
            >
              {linking ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <ThemedText style={styles.modalLinkButtonText}>
                  {isLinked ? 'Change Account' : 'Link Account'}
                </ThemedText>
              )}
            </TouchableOpacity>

            <ThemedText style={styles.modalDisclaimer}>
              {isLinked
                ? 'Changing your account will keep your existing goals but update the target stats to match the new account.'
                : 'We\'ll fetch your current stats to track your progress. Your account information is only used for displaying your skill levels and is stored locally on your device.'
              }
            </ThemedText>
          </View>
        </ThemedView>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  title: {
    textAlign: 'center',
    marginBottom: 30,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    marginBottom: 15,
  },
  accountCard: {
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    borderRadius: 12,
    padding: 20,
  },
  accountInfo: {
    marginBottom: 20,
  },
  username: {
    fontSize: 20,
    marginBottom: 8,
    textAlign: 'center',
  },
  accountDetail: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
    marginBottom: 4,
  },
  accountActions: {
    gap: 12,
  },
  changeAccountButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  changeAccountButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  unlinkButton: {
    backgroundColor: 'transparent',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FF3B30',
  },
  unlinkButtonText: {
    color: '#FF3B30',
    fontWeight: '600',
  },
  noAccountCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 30,
    alignItems: 'center',
  },
  noAccountText: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  noAccountSubtext: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  linkButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  linkButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  infoLabel: {
    fontSize: 16,
  },
  infoValue: {
    fontSize: 16,
    opacity: 0.7,
  },
  dataCard: {
    backgroundColor: '#fff9e6',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#ffd700',
  },
  dataDescription: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    color: '#b8860b',
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalCancelButton: {
    width: 60,
  },
  modalContent: {
    flex: 1,
    padding: 30,
    justifyContent: 'center',
  },
  modalTitle: {
    textAlign: 'center',
    marginBottom: 30,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 15,
    fontSize: 16,
    marginBottom: 30,
    backgroundColor: '#fff',
  },
  disabledInput: {
    backgroundColor: '#f5f5f5',
    opacity: 0.6,
  },
  modalLinkButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 15,
    borderRadius: 10,
    marginBottom: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalLinkButtonDisabled: {
    backgroundColor: '#ccc',
  },
  modalLinkButtonText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 16,
  },
  disabledText: {
    opacity: 0.5,
  },
  modalDisclaimer: {
    textAlign: 'center',
    opacity: 0.6,
    fontSize: 12,
    lineHeight: 18,
  },
});
