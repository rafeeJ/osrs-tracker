import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useOSRSGoals } from '@/hooks/use-osrs-goals';
import { useOSRSData } from '@/hooks/use-osrs-data';
import { useLinkedAccount } from '@/contexts/LinkedAccountContext';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useEffect } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GoalRing } from '@/components/goal-ring';
import { SkillGoalCard } from '@/components/skill-goal-card';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { loading: accountLoading, isLinked, username } = useLinkedAccount();

  const { data: playerData, loading, error, refreshData } = useOSRSData({
    username: username || '',
    refreshIntervalHours: 2, // Refresh every 2 hours for more frequent updates
  });

  const { goals, updateGoalProgress, getTodaysProgress, refreshGoals } = useOSRSGoals(username || '');

  // Refresh goals when the screen comes into focus (e.g., after creating a new goal)
  useFocusEffect(
    useCallback(() => {
      if (username && isLinked) {
        refreshGoals();
      }
    }, [username, isLinked, refreshGoals])
  );

  // Auto-update goal progress when new player data comes in
  useEffect(() => {
    if (playerData && goals.length > 0) {
      goals.forEach(goal => {
        const skillData = playerData.skills[goal.skill];
        if (skillData && skillData.xp !== goal.currentXP) {
          updateGoalProgress(goal.id, skillData.xp);
        }
      });
    }
  }, [playerData, goals, updateGoalProgress]);

  const handleAddGoal = () => {
    if (!isLinked) {
      Alert.alert('Link Account', 'Please link your OSRS account in Settings first');
      return;
    }
    Alert.alert('Add Goal', 'Switch to the "Add Goal" tab to create your first skill goal!');
  };

  const calculateOverallProgress = () => {
    if (goals.length === 0) return 0;

    const totalProgress = goals.reduce((sum, goal) => {
      const progress = getTodaysProgress(goal.id);
      return sum + (progress.percentage / 100);
    }, 0);

    return Math.min(totalProgress / goals.length, 1);
  };

  // Show loading spinner while checking for linked account
  if (accountLoading) {
    return (
      <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <ThemedText style={styles.loadingText}>Loading...</ThemedText>
        </View>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 20 }]}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refreshData}
            enabled={isLinked}
          />
        }
      >
        <ThemedText type="title" style={styles.title}>
          OSRS Goals
        </ThemedText>

        {!isLinked ? (
          <View style={styles.noAccountContainer}>
            <ThemedText type="subtitle" style={styles.noAccountTitle}>
              No Account Linked
            </ThemedText>
            <ThemedText style={styles.noAccountText}>
              Link your OSRS account in Settings to start tracking your skill goals
            </ThemedText>
          </View>
        ) : (
          <>
            {/* Overall Progress Ring */}
            <View style={styles.overallProgressContainer}>
              <GoalRing
                progress={calculateOverallProgress()}
                size={200}
                strokeWidth={16}
                title="Today's Goals"
                subtitle={`${Math.round(calculateOverallProgress() * 100)}% Complete`}
              />
            </View>

            {/* Active Goals */}
            <View style={styles.goalsSection}>
              <View style={styles.goalsSectionHeader}>
                <ThemedText type="subtitle">Active Goals</ThemedText>
                <TouchableOpacity
                  style={styles.addGoalButton}
                  onPress={handleAddGoal}
                >
                  <ThemedText style={styles.addGoalButtonText}>
                    + Add Goal
                  </ThemedText>
                </TouchableOpacity>
              </View>

              {goals.length === 0 ? (
                <View style={styles.noGoalsContainer}>
                  <ThemedText style={styles.noGoalsText}>
                    No active goals
                  </ThemedText>
                  <ThemedText style={styles.noGoalsSubtext}>
                    Set your first skill goal to start tracking your progress!
                  </ThemedText>
                </View>
              ) : (
                <View style={styles.goalsList}>
                  {goals.map((goal) => (
                    <SkillGoalCard
                      key={goal.id}
                      goal={goal}
                      currentXP={playerData?.skills[goal.skill]?.xp || 0}
                      currentLevel={playerData?.skills[goal.skill]?.level || 1}
                      todaysProgress={getTodaysProgress(goal.id)}
                    />
                  ))}
                </View>
              )}
            </View>
          </>
        )}

        {error && (
          <View style={styles.errorContainer}>
            <ThemedText style={styles.errorText}>
              Error: {error}
            </ThemedText>
          </View>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 15,
  },
  loadingText: {
    opacity: 0.7,
  },
  scrollContent: {
    padding: 20,
  },
  title: {
    textAlign: 'center',
    marginBottom: 30,
  },
  noAccountContainer: {
    alignItems: 'center',
    padding: 40,
    marginTop: 50,
  },
  noAccountTitle: {
    textAlign: 'center',
    marginBottom: 15,
  },
  noAccountText: {
    textAlign: 'center',
    opacity: 0.7,
    lineHeight: 20,
  },
  overallProgressContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  goalsSection: {
    flex: 1,
  },
  goalsSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  addGoalButton: {
    backgroundColor: '#34C759',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
  },
  addGoalButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  noGoalsContainer: {
    alignItems: 'center',
    padding: 40,
  },
  noGoalsText: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 10,
  },
  noGoalsSubtext: {
    textAlign: 'center',
    opacity: 0.7,
    lineHeight: 20,
  },
  goalsList: {
    gap: 15,
  },
  errorContainer: {
    backgroundColor: '#ffebee',
    padding: 15,
    borderRadius: 8,
    marginTop: 20,
  },
  errorText: {
    color: '#c62828',
    textAlign: 'center',
  },
});
