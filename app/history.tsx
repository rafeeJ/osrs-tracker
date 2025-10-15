import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  Alert,
} from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { SkillProgressChart } from '@/components/skill-progress-chart';
import { useOSRSHistory } from '@/hooks/use-osrs-history';
import { useLinkedAccount } from '@/contexts/LinkedAccountContext';
import { useThemeColor } from '@/hooks/use-theme-color';

const SKILL_NAMES = [
  'Attack', 'Defence', 'Strength', 'Hitpoints', 'Ranged', 'Prayer', 'Magic',
  'Cooking', 'Woodcutting', 'Fletching', 'Fishing', 'Firemaking', 'Crafting', 'Smithing',
  'Mining', 'Herblore', 'Agility', 'Thieving', 'Slayer', 'Farming', 'Runecraft', 'Hunter', 'Construction'
];

const COMBAT_SKILLS = ['Attack', 'Defence', 'Strength', 'Hitpoints', 'Ranged', 'Prayer', 'Magic'];
const NON_COMBAT_SKILLS = SKILL_NAMES.filter(skill => !COMBAT_SKILLS.includes(skill));

export default function HistoryScreen() {
  const { username } = useLinkedAccount();
  const { getOverallProgressData, clearHistory, hasHistory, getSkillProgressData } = useOSRSHistory({ username: username || '' });

  const [showXP, setShowXP] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'combat' | 'skills'>('all');

  // Theme colors
  const cardColor = useThemeColor({}, 'card');
  const cardSecondaryColor = useThemeColor({}, 'cardSecondary');
  const borderColor = useThemeColor({}, 'border');
  const textSecondaryColor = useThemeColor({}, 'textSecondary');
  const errorColor = useThemeColor({}, 'error');
  const infoColor = useThemeColor({}, 'info');
  const skillProgressColor = useThemeColor({}, 'skillProgress');

  const overallData = getOverallProgressData();

  const handleClearHistory = () => {
    if (!username) return;

    Alert.alert(
      'Clear History',
      'Are you sure you want to clear all your progress history? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              await clearHistory(username);
              Alert.alert('Success', 'History cleared successfully');
            } catch {
              Alert.alert('Error', 'Failed to clear history');
            }
          }
        }
      ]
    );
  };

  const getSkillsToShow = () => {
    let skillsToFilter;
    switch (selectedCategory) {
      case 'combat':
        skillsToFilter = COMBAT_SKILLS;
        break;
      case 'skills':
        skillsToFilter = NON_COMBAT_SKILLS;
        break;
      default:
        skillsToFilter = SKILL_NAMES;
    }

    // Filter skills to only show those with actual progression (increases in XP or levels)
    return skillsToFilter.filter(skillName => {
      const progressData = getSkillProgressData(skillName);

      // Need at least 2 data points to show progression
      if (progressData.data.length < 2) {
        return false;
      }

      // Check if there's actual progression in XP or levels
      const firstEntry = progressData.data[0];
      const lastEntry = progressData.data[progressData.data.length - 1];

      // Show skill if either XP or level has increased
      const hasXPIncrease = lastEntry.xp > firstEntry.xp;
      const hasLevelIncrease = lastEntry.level > firstEntry.level;

      return hasXPIncrease || hasLevelIncrease;
    });
  };

  // Get available skills with data for the selected category
  const getAvailableSkillsCount = () => {
    return getSkillsToShow().length;
  };

  if (!username) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText style={[styles.noAccountText, { color: textSecondaryColor }]}>
          Please link an OSRS account to view your progress history
        </ThemedText>
      </ThemedView>
    );
  }

  if (!hasHistory) {
    return (
      <ThemedView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <ThemedText type="title" style={styles.title}>
            Progress History
          </ThemedText>

          <View style={styles.noHistoryContainer}>
            <ThemedText style={styles.noHistoryText}>
              No progress history available yet
            </ThemedText>
            <ThemedText style={[styles.noHistorySubtext, { color: textSecondaryColor }]}>
              Your skill progress will be tracked automatically as you use the app.
              Check back after your stats have been refreshed a few times!
            </ThemedText>
          </View>
        </ScrollView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <ThemedText type="title" style={styles.title}>
            Progress History
          </ThemedText>

          <TouchableOpacity
            style={[styles.clearButton, { backgroundColor: `${errorColor}20` }]}
            onPress={handleClearHistory}
          >
            <ThemedText style={[styles.clearButtonText, { color: errorColor }]}>Clear History</ThemedText>
          </TouchableOpacity>
        </View>

        {/* Summary Stats */}
        <View style={[styles.summaryCard, { backgroundColor: cardColor }]}>
          <ThemedText type="subtitle" style={styles.cardTitle}>
            Overall Progress
          </ThemedText>

          <View style={styles.summaryStats}>
            <View style={styles.statItem}>
              <ThemedText style={[styles.statLabel, { color: textSecondaryColor }]}>Tracking Since</ThemedText>
              <ThemedText style={[styles.statValue, { color: skillProgressColor }]}>
                {overallData[0]?.date || 'N/A'}
              </ThemedText>
            </View>

            <View style={styles.statItem}>
              <ThemedText style={[styles.statLabel, { color: textSecondaryColor }]}>Total Level Gain</ThemedText>
              <ThemedText style={[styles.statValue, { color: skillProgressColor }]}>
                +{(overallData[overallData.length - 1]?.totalLevel || 0) - (overallData[0]?.totalLevel || 0)}
              </ThemedText>
            </View>

            <View style={styles.statItem}>
              <ThemedText style={[styles.statLabel, { color: textSecondaryColor }]}>Combat Level Gain</ThemedText>
              <ThemedText style={[styles.statValue, { color: skillProgressColor }]}>
                +{(overallData[overallData.length - 1]?.combatLevel || 0) - (overallData[0]?.combatLevel || 0)}
              </ThemedText>
            </View>
          </View>
        </View>

        {/* Controls */}
        <View style={styles.controls}>
          <View style={[styles.toggleContainer, { backgroundColor: cardSecondaryColor }]}>
            <TouchableOpacity
              style={[
                styles.toggleButton,
                !showXP && [styles.toggleButtonActive, { backgroundColor: infoColor }]
              ]}
              onPress={() => setShowXP(false)}
            >
              <ThemedText style={[
                styles.toggleText,
                { color: !showXP ? '#fff' : textSecondaryColor }
              ]}>
                Levels
              </ThemedText>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.toggleButton,
                showXP && [styles.toggleButtonActive, { backgroundColor: infoColor }]
              ]}
              onPress={() => setShowXP(true)}
            >
              <ThemedText style={[
                styles.toggleText,
                { color: showXP ? '#fff' : textSecondaryColor }
              ]}>
                Experience
              </ThemedText>
            </TouchableOpacity>
          </View>

          <View style={[styles.categoryContainer, { backgroundColor: cardSecondaryColor }]}>
            {[
              { key: 'all', label: 'All' },
              { key: 'combat', label: 'Combat' },
              { key: 'skills', label: 'Skills' },
            ].map(({ key, label }) => (
              <TouchableOpacity
                key={key}
                style={[
                  styles.categoryButton,
                  selectedCategory === key && [styles.categoryButtonActive, { backgroundColor: infoColor }]
                ]}
                onPress={() => setSelectedCategory(key as any)}
              >
                <ThemedText style={[
                  styles.categoryText,
                  { color: selectedCategory === key ? '#fff' : textSecondaryColor }
                ]}>
                  {label}
                </ThemedText>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Skill Charts */}
        <View style={styles.chartsContainer}>
          {(() => {
            const skillsToShow = getSkillsToShow();

            if (skillsToShow.length === 0) {
              return (
                <View style={[styles.noChartsContainer, { backgroundColor: cardColor }]}>
                  <ThemedText style={styles.noChartsText}>
                    No progress data available
                  </ThemedText>
                  <ThemedText style={[styles.noChartsSubtext, { color: textSecondaryColor }]}>
                    {selectedCategory === 'all'
                      ? 'No skills have enough data points to show progression charts yet.'
                      : `No ${selectedCategory} skills have enough data points to show progression charts yet.`
                    }
                  </ThemedText>
                </View>
              );
            }

            return skillsToShow.map((skillName) => (
              <SkillProgressChart
                key={skillName}
                skillName={skillName}
                username={username}
                showXP={showXP}
              />
            ));
          })()}
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  clearButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(244, 67, 54, 0.1)',
  },
  clearButtonText: {
    color: '#F44336',
    fontSize: 12,
    fontWeight: '600',
  },
  summaryCard: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    marginBottom: 20,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    opacity: 0.7,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  controls: {
    marginBottom: 20,
  },
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 8,
    padding: 2,
    marginBottom: 12,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  toggleButtonActive: {
    backgroundColor: '#007AFF',
  },
  toggleText: {
    textAlign: 'center',
    fontSize: 14,
    opacity: 0.7,
  },
  toggleTextActive: {
    opacity: 1,
    fontWeight: '600',
  },
  categoryContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 8,
    padding: 2,
  },
  categoryButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  categoryButtonActive: {
    backgroundColor: '#007AFF',
  },
  categoryText: {
    textAlign: 'center',
    fontSize: 14,
    opacity: 0.7,
  },
  categoryTextActive: {
    opacity: 1,
    fontWeight: '600',
  },
  chartsContainer: {
    marginTop: 8,
  },
  noAccountText: {
    textAlign: 'center',
    fontSize: 16,
    opacity: 0.7,
    marginTop: 100,
  },
  noHistoryContainer: {
    alignItems: 'center',
    marginTop: 100,
  },
  noHistoryText: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
  },
  noHistorySubtext: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 20,
  },
  noChartsContainer: {
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    marginTop: 16,
  },
  noChartsText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  noChartsSubtext: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 20,
  },
});
