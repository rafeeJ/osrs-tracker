import React from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';
import { useThemeColor } from '@/hooks/use-theme-color';
import { HistoryEntry } from '@/hooks/use-osrs-history';

interface HistoryDebugModalProps {
  visible: boolean;
  onClose: () => void;
  history: HistoryEntry[];
  username: string;
}

export function HistoryDebugModal({ visible, onClose, history, username }: HistoryDebugModalProps) {
  // Theme colors
  const cardColor = useThemeColor({}, 'card');
  const borderColor = useThemeColor({}, 'border');
  const textSecondaryColor = useThemeColor({}, 'textSecondary');
  const errorColor = useThemeColor({}, 'error');
  const infoColor = useThemeColor({}, 'info');
  const skillProgressColor = useThemeColor({}, 'skillProgress');

  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleString();
  };

  const formatNumber = (num: number): string => {
    return num.toLocaleString();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <ThemedView style={styles.container}>
        <View style={[styles.header, { borderBottomColor: borderColor }]}>
          <ThemedText type="subtitle" style={styles.title}>
            Debug: History Records
          </ThemedText>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <ThemedText style={[styles.closeButtonText, { color: infoColor }]}>
              Close
            </ThemedText>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={[styles.infoCard, { backgroundColor: cardColor, borderColor: borderColor }]}>
            <ThemedText style={styles.infoText}>
              <ThemedText style={styles.bold}>Account:</ThemedText> {username}
            </ThemedText>
            <ThemedText style={styles.infoText}>
              <ThemedText style={styles.bold}>Total Records:</ThemedText> {history.length}
            </ThemedText>
            {history.length > 0 && (
              <>
                <ThemedText style={styles.infoText}>
                  <ThemedText style={styles.bold}>Latest Record:</ThemedText> {formatTimestamp(history[0].timestamp)}
                </ThemedText>
                <ThemedText style={styles.infoText}>
                  <ThemedText style={styles.bold}>First Record:</ThemedText> {formatTimestamp(history[history.length - 1].timestamp)}
                </ThemedText>
              </>
            )}
          </View>

          {history.length === 0 ? (
            <View style={[styles.noDataCard, { backgroundColor: cardColor }]}>
              <ThemedText style={[styles.noDataText, { color: textSecondaryColor }]}>
                No history records found
              </ThemedText>
            </View>
          ) : (
            history.map((entry, index) => (
              <View key={entry.timestamp} style={[styles.entryCard, { backgroundColor: cardColor, borderColor: borderColor }]}>
                <View style={styles.entryHeader}>
                  <ThemedText style={styles.entryIndex}>#{history.length - index}</ThemedText>
                  <ThemedText style={[styles.entryDate, { color: textSecondaryColor }]}>
                    {formatTimestamp(entry.timestamp)}
                  </ThemedText>
                </View>

                <View style={styles.entryStats}>
                  <View style={styles.statRow}>
                    <ThemedText style={styles.statLabel}>Combat Level:</ThemedText>
                    <ThemedText style={[styles.statValue, { color: skillProgressColor }]}>
                      {entry.combat_level}
                    </ThemedText>
                  </View>
                  <View style={styles.statRow}>
                    <ThemedText style={styles.statLabel}>Total Level:</ThemedText>
                    <ThemedText style={[styles.statValue, { color: skillProgressColor }]}>
                      {entry.skills.Overall?.level || 0}
                    </ThemedText>
                  </View>
                  <View style={styles.statRow}>
                    <ThemedText style={styles.statLabel}>Total XP:</ThemedText>
                    <ThemedText style={[styles.statValue, { color: skillProgressColor }]}>
                      {formatNumber(entry.skills.Overall?.xp || 0)}
                    </ThemedText>
                  </View>
                </View>

                {/* Show some key skills */}
                <View style={styles.skillsPreview}>
                  <ThemedText style={[styles.skillsTitle, { color: textSecondaryColor }]}>
                    Key Skills:
                  </ThemedText>
                  <View style={styles.skillsGrid}>
                    {['Attack', 'Defence', 'Strength', 'Hitpoints', 'Prayer', 'Magic'].map(skill => (
                      <View key={skill} style={styles.skillItem}>
                        <ThemedText style={styles.skillName}>{skill}:</ThemedText>
                        <ThemedText style={styles.skillLevel}>
                          {entry.skills[skill]?.level || 1}
                        </ThemedText>
                      </View>
                    ))}
                  </View>
                </View>

                {/* Show progress from previous entry */}
                {index < history.length - 1 && (
                  <View style={styles.progressSection}>
                    <ThemedText style={[styles.progressTitle, { color: textSecondaryColor }]}>
                      Progress from previous:
                    </ThemedText>
                    <View style={styles.progressStats}>
                      {(() => {
                        // Since history is sorted descending (latest first), the "previous" entry is the next one in the array
                        const prevEntry = history[index + 1];
                        // Use values from skills.Overall directly
                        const currentTotalLevel = entry.skills.Overall?.level || 0;
                        const currentTotalXp = entry.skills.Overall?.xp || 0;
                        const prevTotalLevel = prevEntry.skills.Overall?.level || 0;
                        const prevTotalXp = prevEntry.skills.Overall?.xp || 0;

                        const levelGain = currentTotalLevel - prevTotalLevel;
                        const xpGain = currentTotalXp - prevTotalXp;
                        const combatGain = entry.combat_level - prevEntry.combat_level;

                        return (
                          <>
                            {levelGain !== 0 && (
                              <ThemedText style={[styles.progressStat, { color: levelGain > 0 ? skillProgressColor : errorColor }]}>
                                Levels: {levelGain > 0 ? '+' : ''}{levelGain}
                              </ThemedText>
                            )}
                            {xpGain !== 0 && (
                              <ThemedText style={[styles.progressStat, { color: xpGain > 0 ? skillProgressColor : errorColor }]}>
                                XP: {xpGain > 0 ? '+' : ''}{formatNumber(xpGain)}
                              </ThemedText>
                            )}
                            {combatGain !== 0 && (
                              <ThemedText style={[styles.progressStat, { color: combatGain > 0 ? skillProgressColor : errorColor }]}>
                                Combat: {combatGain > 0 ? '+' : ''}{combatGain}
                              </ThemedText>
                            )}
                          </>
                        );
                      })()}
                    </View>
                  </View>
                )}
              </View>
            ))
          )}
        </ScrollView>
      </ThemedView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  closeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  closeButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  scrollContent: {
    padding: 16,
  },
  infoCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  infoText: {
    fontSize: 14,
    marginBottom: 4,
  },
  bold: {
    fontWeight: '600',
  },
  noDataCard: {
    padding: 24,
    borderRadius: 12,
    alignItems: 'center',
  },
  noDataText: {
    fontSize: 16,
  },
  entryCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  entryIndex: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  entryDate: {
    fontSize: 12,
  },
  entryStats: {
    marginBottom: 12,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  skillsPreview: {
    marginBottom: 12,
  },
  skillsTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  skillsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  skillItem: {
    flexDirection: 'row',
    minWidth: '30%',
  },
  skillName: {
    fontSize: 11,
    marginRight: 4,
  },
  skillLevel: {
    fontSize: 11,
    fontWeight: '600',
  },
  progressSection: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    paddingTop: 8,
  },
  progressTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  progressStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  progressStat: {
    fontSize: 12,
    fontWeight: '600',
  },
});
