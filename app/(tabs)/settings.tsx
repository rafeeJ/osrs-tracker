import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { HistoryDebugModal } from '@/components/history-debug-modal';
import { useLinkedAccount } from '@/contexts/LinkedAccountContext';
import { useOSRSData } from '@/hooks/use-osrs-data';
import { useOSRSHistory } from '@/hooks/use-osrs-history';
import { useThemeColor } from '@/hooks/use-theme-color';
import { router } from 'expo-router';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [showDebugModal, setShowDebugModal] = useState(false);
  const [tempUsername, setTempUsername] = useState('');
  const [linking, setLinking] = useState(false);

  // Theme colors
  const backgroundColor = useThemeColor({}, 'background');
  const cardColor = useThemeColor({}, 'card');
  const cardSecondaryColor = useThemeColor({}, 'cardSecondary');
  const borderColor = useThemeColor({}, 'border');
  const textColor = useThemeColor({}, 'text');
  const textSecondaryColor = useThemeColor({}, 'textSecondary');
  const successColor = useThemeColor({}, 'success');
  const errorColor = useThemeColor({}, 'error');
  const infoColor = useThemeColor({}, 'info');
  const osrsGoldColor = useThemeColor({}, 'osrsGold');
  const osrsGoldTextColor = useThemeColor({}, 'osrsGoldText');

  const { linkedAccount, linkAccount, unlinkAccount, isLinked, username } = useLinkedAccount();
  const { data: playerData, refreshData, loading: dataLoading, lastRefresh, error } = useOSRSData({ username: username || '' });
  const { history, hasHistory, getOverallProgressData } = useOSRSHistory({ username: username || '' });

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

  const handleManualSync = async () => {
    if (!username) return;

    try {
      const result = await refreshData();

      if (result.success) {
        Alert.alert('Success', 'Your OSRS data has been synced successfully!');
      } else {
        Alert.alert('Error', result.error || 'Failed to sync data. Please try again.');
      }
    } catch (syncError) {
      const errorMessage = syncError instanceof Error ? syncError.message : 'Failed to sync data. Please check your connection and try again.';
      Alert.alert('Error', errorMessage);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 20 }]}>
        <ThemedText type="title" style={styles.title}>
          Settings
        </ThemedText>

        {/* Account Section */}
        <View style={styles.section}>
          <ThemedText type="subtitle" style={styles.sectionTitle}>
            Account
          </ThemedText>

          {isLinked ? (
            <View style={[styles.accountCard, { backgroundColor: cardSecondaryColor }]}>
              <View style={styles.accountInfo}>
                <ThemedText type="defaultSemiBold" style={styles.username}>
                  {username}
                </ThemedText>
                {playerData && (
                  <ThemedText style={[styles.accountDetail, { color: textSecondaryColor }]}>
                    Combat Level: {playerData.combat_level}
                  </ThemedText>
                )}
                {linkedAccount && (
                  <ThemedText style={[styles.accountDetail, { color: textSecondaryColor }]}>
                    Linked: {new Date(linkedAccount.linkedAt).toLocaleDateString()}
                  </ThemedText>
                )}
                {lastRefresh && (
                  <ThemedText style={[styles.accountDetail, { color: textSecondaryColor }]}>
                    Last Sync: {new Date(lastRefresh).toLocaleString()}
                  </ThemedText>
                )}
              </View>

              <View style={styles.accountActions}>
                <TouchableOpacity
                  style={[
                    styles.syncButton,
                    { backgroundColor: successColor },
                    dataLoading && { backgroundColor: textSecondaryColor }
                  ]}
                  onPress={handleManualSync}
                  disabled={dataLoading}
                >
                  {dataLoading ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <ThemedText style={styles.syncButtonText}>
                      🔄 Sync Now
                    </ThemedText>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.changeAccountButton, { backgroundColor: infoColor }]}
                  onPress={handleChangeName}
                >
                  <ThemedText style={styles.changeAccountButtonText}>
                    Change Account
                  </ThemedText>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.unlinkButton, { borderColor: errorColor }]}
                  onPress={handleUnlinkAccount}
                >
                  <ThemedText style={[styles.unlinkButtonText, { color: errorColor }]}>
                    Unlink Account
                  </ThemedText>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={[styles.noAccountCard, { backgroundColor: cardColor }]}>
              <ThemedText style={styles.noAccountText}>
                No OSRS account linked
              </ThemedText>
              <ThemedText style={[styles.noAccountSubtext, { color: textSecondaryColor }]}>
                Link your Old School RuneScape account to start tracking your skill goals
              </ThemedText>
              <TouchableOpacity
                style={[styles.linkButton, { backgroundColor: infoColor }]}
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

          <View style={[styles.infoCard, { backgroundColor: cardColor, borderColor: borderColor }]}>
            <View style={[styles.infoRow, { borderBottomColor: borderColor }]}>
              <ThemedText style={styles.infoLabel}>App Version</ThemedText>
              <ThemedText style={[styles.infoValue, { color: textSecondaryColor }]}>1.0.0</ThemedText>
            </View>

            <View style={[styles.infoRow, { borderBottomColor: borderColor }]}>
              <ThemedText style={styles.infoLabel}>Data Source</ThemedText>
              <ThemedText style={[styles.infoValue, { color: textSecondaryColor }]}>OSRS Hiscores</ThemedText>
            </View>

            <View style={[styles.infoRow, { borderBottomColor: 'transparent' }]}>
              <ThemedText style={styles.infoLabel}>Refresh Interval</ThemedText>
              <ThemedText style={[styles.infoValue, { color: textSecondaryColor }]}>2 hours</ThemedText>
            </View>
          </View>
        </View>

        {/* Progress History Section */}
        {isLinked && (
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Progress History
            </ThemedText>

            <View style={[styles.historyCard, { backgroundColor: cardColor, borderColor: osrsGoldColor }]}>
              {hasHistory ? (
                <>
                  <View style={styles.historyStats}>
                    <View style={styles.historyStat}>
                      <ThemedText style={[styles.historyStatValue, { color: osrsGoldTextColor }]}>
                        {history.length}
                      </ThemedText>
                      <ThemedText style={[styles.historyStatLabel, { color: textSecondaryColor }]}>
                        Data Points
                      </ThemedText>
                    </View>

                    <View style={styles.historyStat}>
                      <ThemedText style={[styles.historyStatValue, { color: osrsGoldTextColor }]}>
                        {(() => {
                          const overallData = getOverallProgressData();
                          const totalGain = (overallData[overallData.length - 1]?.totalLevel || 0) - (overallData[0]?.totalLevel || 0);
                          return `+${totalGain}`;
                        })()}
                      </ThemedText>
                      <ThemedText style={[styles.historyStatLabel, { color: textSecondaryColor }]}>
                        Total Levels
                      </ThemedText>
                    </View>

                    <View style={styles.historyStat}>
                      <ThemedText style={[styles.historyStatValue, { color: osrsGoldTextColor }]}>
                        {(() => {
                          if (history.length === 0) return '0 days';
                          const daysDiff = Math.floor((Date.now() - history[0].timestamp) / (1000 * 60 * 60 * 24));
                          return `${daysDiff} days`;
                        })()}
                      </ThemedText>
                      <ThemedText style={[styles.historyStatLabel, { color: textSecondaryColor }]}>
                        Tracking
                      </ThemedText>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[styles.viewHistoryButton, { backgroundColor: infoColor }]}
                    onPress={() => router.push('/history')}
                  >
                    <ThemedText style={styles.viewHistoryButtonText}>
                      View Progress Charts
                    </ThemedText>
                  </TouchableOpacity>
                </>
              ) : (
                <View style={styles.noHistorySection}>
                  <ThemedText style={styles.noHistoryText}>
                    No progress history yet
                  </ThemedText>
                  <ThemedText style={[styles.noHistorySubtext, { color: textSecondaryColor }]}>
                    Your skill progress will be tracked automatically as your stats are refreshed
                  </ThemedText>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Data Management Section */}
        {isLinked && (
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Data
            </ThemedText>

            <View style={[styles.dataCard, { backgroundColor: cardColor, borderColor: osrsGoldColor }]}>
              <ThemedText style={[styles.dataDescription, { color: osrsGoldTextColor }]}>
                Your goal data and progress history is stored locally on your device. Unlinking your account will remove all data.
              </ThemedText>
            </View>
          </View>
        )}

        {/* Debug Section */}
        {isLinked && (
          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Debug
            </ThemedText>

            <View style={[styles.debugCard, { backgroundColor: cardColor, borderColor: borderColor }]}>
              <TouchableOpacity
                style={[styles.debugButton, { backgroundColor: infoColor }]}
                onPress={() => setShowDebugModal(true)}
              >
                <ThemedText style={styles.debugButtonText}>
                  Open Debug Modal
                </ThemedText>
              </TouchableOpacity>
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
          <View style={[styles.modalHeader, { borderBottomColor: borderColor }]}>
            <TouchableOpacity
              onPress={() => {
                if (!linking) {
                  setShowLinkModal(false);
                  setTempUsername('');
                }
              }}
              style={styles.modalCancelButton}
            >
              <ThemedText style={linking ? [styles.disabledText, { color: textSecondaryColor }] : undefined}>
                Cancel
              </ThemedText>
            </TouchableOpacity>

            <ThemedText type="subtitle" style={styles.modalTitle}>
              {isLinked ? 'Change Account' : 'Link Account'}
            </ThemedText>

            <TouchableOpacity
              onPress={handleLinkAccount}
              disabled={linking || !tempUsername.trim()}
              style={[
                styles.modalSaveButton,
                { backgroundColor: infoColor },
                (linking || !tempUsername.trim()) && { backgroundColor: textSecondaryColor }
              ]}
            >
              {linking ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <ThemedText style={styles.modalSaveButtonText}>
                  {isLinked ? 'Change' : 'Link'}
                </ThemedText>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.modalContent}>
            <ThemedText style={styles.modalDescription}>
              {isLinked
                ? `Currently linked to: ${username}\n\nEnter a new username to change your linked account.`
                : 'Enter your Old School RuneScape username to link your account and start tracking your progress.'
              }
            </ThemedText>

            <View style={styles.inputContainer}>
              <ThemedText style={styles.inputLabel}>Username</ThemedText>
              <TextInput
                style={[styles.textInput, {
                  backgroundColor: cardColor,
                  borderColor: borderColor,
                  color: textColor
                }]}
                value={tempUsername}
                onChangeText={setTempUsername}
                placeholder="Enter OSRS username"
                placeholderTextColor={textSecondaryColor}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!linking}
              />
            </View>

            <ThemedText style={[styles.modalNote, { color: textSecondaryColor }]}>
              Note: We&apos;ll verify that this account exists by checking the OSRS hiscores.
            </ThemedText>
          </View>
        </ThemedView>
      </Modal>

      {/* Debug Modal */}
      <HistoryDebugModal
        visible={showDebugModal}
        onClose={() => setShowDebugModal(false)}
        history={history}
        username={username || ''}
      />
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
    opacity: 0.8,
    textAlign: 'center',
    marginBottom: 4,
  },
  accountActions: {
    gap: 12,
  },
  changeAccountButton: {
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
  },
  unlinkButtonText: {
    fontWeight: '600',
  },
  noAccountCard: {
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
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  linkButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  linkButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  infoCard: {
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  infoLabel: {
    fontSize: 16,
  },
  infoValue: {
    fontSize: 16,
  },
  historyCard: {
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
  },
  historyStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  historyStat: {
    flex: 1,
    alignItems: 'center',
  },
  historyStatValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  historyStatLabel: {
    fontSize: 14,
  },
  viewHistoryButton: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  viewHistoryButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  noHistorySection: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  noHistoryText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  noHistorySubtext: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  dataCard: {
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
  },
  dataDescription: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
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
  modalDescription: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: 20,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 15,
    fontSize: 16,
  },
  modalNote: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    opacity: 0.8,
  },
  modalSaveButton: {
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveButtonText: {
    color: '#fff',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 16,
  },
  disabledText: {
    opacity: 0.5,
  },
  syncButton: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  debugCard: {
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
  },
  debugButton: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  debugButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  debugModal: {
    margin: 0,
    justifyContent: 'flex-end',
  },
});
