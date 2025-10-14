import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';
import { GoalRing } from './goal-ring';
import { OSRSGoal, DailyProgress } from '@/hooks/use-osrs-goals';

interface SkillGoalCardProps {
  goal: OSRSGoal;
  currentXP: number;
  currentLevel: number;
  todaysProgress: DailyProgress;
  onPress?: () => void;
}

const SKILL_COLORS: Record<string, string> = {
  Attack: '#CC6600',
  Defence: '#6699FF',
  Strength: '#009900',
  Hitpoints: '#CC0000',
  Ranged: '#99CC00',
  Prayer: '#FFCC99',
  Magic: '#6600CC',
  Cooking: '#CC6699',
  Woodcutting: '#66CC00',
  Fletching: '#006600',
  Fishing: '#6699CC',
  Firemaking: '#FF9933',
  Crafting: '#CC9966',
  Smithing: '#666633',
  Mining: '#666666',
  Herblore: '#00CC00',
  Agility: '#3366CC',
  Thieving: '#663399',
  Slayer: '#333333',
  Farming: '#669900',
  Runecraft: '#CCCC00',
  Hunter: '#996633',
  Construction: '#999966',
  Overall: '#CCCC00',
};

export function SkillGoalCard({ goal, currentXP, currentLevel, todaysProgress, onPress }: SkillGoalCardProps) {
  const skillColor = SKILL_COLORS[goal.skill] || '#007AFF';
  const overallProgress = Math.min(1, (currentXP - goal.currentXP) / (goal.targetXP - goal.currentXP));
  const daysLeft = goal.targetDate
    ? Math.max(0, Math.ceil((new Date(goal.targetDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)))
    : null;

  const formatXP = (xp: number) => {
    if (xp >= 1000000) {
      return `${(xp / 1000000).toFixed(1)}M`;
    }
    if (xp >= 1000) {
      return `${(xp / 1000).toFixed(1)}K`;
    }
    return xp.toString();
  };

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
      <ThemedView style={styles.card}>
        <View style={styles.header}>
          <View style={styles.skillInfo}>
            <View style={[styles.skillIcon, { backgroundColor: skillColor }]}>
              <ThemedText style={styles.skillIconText}>
                {goal.skill.charAt(0)}
              </ThemedText>
            </View>
            <View style={styles.skillDetails}>
              <ThemedText type="defaultSemiBold" style={styles.skillName}>
                {goal.skill}
              </ThemedText>
              <ThemedText style={styles.levelText}>
                Level {currentLevel} → {goal.targetLevel}
              </ThemedText>
            </View>
          </View>

          <View style={styles.progressRing}>
            <GoalRing
              progress={todaysProgress.percentage / 100}
              size={60}
              strokeWidth={6}
              title={`${Math.round(todaysProgress.percentage)}%`}
              subtitle="Today"
              color={skillColor}
            />
          </View>
        </View>

        <View style={styles.content}>
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <ThemedText style={styles.statLabel}>Daily Goal</ThemedText>
              <ThemedText type="defaultSemiBold" style={styles.statValue}>
                {formatXP(goal.dailyXPTarget)} XP
              </ThemedText>
            </View>

            <View style={styles.stat}>
              <ThemedText style={styles.statLabel}>Today's Gain</ThemedText>
              <ThemedText
                type="defaultSemiBold"
                style={[
                  styles.statValue,
                  { color: todaysProgress.completed ? '#34C759' : undefined }
                ]}
              >
                {formatXP(todaysProgress.xpGained)} XP
              </ThemedText>
            </View>

            <View style={styles.stat}>
              <ThemedText style={styles.statLabel}>Progress</ThemedText>
              <ThemedText type="defaultSemiBold" style={styles.statValue}>
                {Math.round(overallProgress * 100)}%
              </ThemedText>
            </View>
          </View>

          {/* Overall Progress Bar */}
          <View style={styles.progressBarContainer}>
            <View style={styles.progressBarBackground}>
              <View
                style={[
                  styles.progressBar,
                  {
                    width: `${overallProgress * 100}%`,
                    backgroundColor: skillColor,
                  }
                ]}
              />
            </View>
            <ThemedText style={styles.progressText}>
              {formatXP(currentXP - goal.currentXP)} / {formatXP(goal.targetXP - goal.currentXP)} XP
            </ThemedText>
          </View>

          {daysLeft !== null && (
            <View style={styles.footer}>
              <ThemedText style={styles.timeLeft}>
                {daysLeft === 0
                  ? 'Due today!'
                  : daysLeft === 1
                    ? '1 day left'
                    : `${daysLeft} days left`}
              </ThemedText>
              {goal.targetDate && (
                <ThemedText style={styles.targetDate}>
                  Target: {new Date(goal.targetDate).toLocaleDateString()}
                </ThemedText>
              )}
            </View>
          )}
        </View>
      </ThemedView>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  skillInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  skillIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  skillIconText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  skillDetails: {
    flex: 1,
  },
  skillName: {
    fontSize: 16,
    marginBottom: 2,
  },
  levelText: {
    fontSize: 14,
    opacity: 0.7,
  },
  progressRing: {
    marginLeft: 12,
  },
  content: {
    gap: 12,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  stat: {
    alignItems: 'center',
    flex: 1,
  },
  statLabel: {
    fontSize: 12,
    opacity: 0.7,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 14,
  },
  progressBarContainer: {
    gap: 8,
  },
  progressBarBackground: {
    height: 8,
    backgroundColor: 'rgba(0, 122, 255, 0.2)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    textAlign: 'center',
    opacity: 0.7,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  timeLeft: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FF9500',
  },
  targetDate: {
    fontSize: 12,
    opacity: 0.7,
  },
});
