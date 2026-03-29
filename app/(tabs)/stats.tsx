import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useLinkedAccount } from '@/contexts/LinkedAccountContext';
import { useOSRSData } from '@/hooks/use-osrs-data';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const SKILL_CATEGORIES = {
  Combat: ['Attack', 'Strength', 'Defence', 'Ranged', 'Prayer', 'Magic', 'Hitpoints'],
  Artisan: ['Runecraft', 'Crafting', 'Fletching', 'Smithing', 'Cooking', 'Firemaking', 'Construction'],
  Support: ['Mining', 'Fishing', 'Woodcutting', 'Farming', 'Hunter'],
  Other: ['Agility', 'Herblore', 'Thieving', 'Slayer'],
};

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
};

interface SkillStatCardProps {
  skillName: string;
  level: number;
  xp: number;
  rank: number;
  color: string;
}

function SkillStatCard({ skillName, level, xp, rank, color }: SkillStatCardProps) {
  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    }
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`;
    }
    return num.toLocaleString();
  };

  const formatRank = (rank: number) => {
    if (rank === -1) return 'Unranked';
    return `#${formatNumber(rank)}`;
  };

  return (
    <View style={styles.skillCard}>
      <View style={styles.skillHeader}>
        <View style={[styles.skillIcon, { backgroundColor: color }]}>
          <ThemedText style={styles.skillIconText}>
            {skillName.charAt(0)}
          </ThemedText>
        </View>
        <View style={styles.skillInfo}>
          <ThemedText type="defaultSemiBold" style={styles.skillName}>
            {skillName}
          </ThemedText>
        </View>
        <View style={styles.skillStats}>
          <ThemedText type="title" style={[styles.skillLevel, { color }]}>
            {level}
          </ThemedText>
          <ThemedText style={styles.skillXP}>
            {formatNumber(xp)} XP
          </ThemedText>
        </View>
      </View>

      {/* XP Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressBarBackground}>
          <View
            style={[
              styles.progressBar,
              {
                width: `${Math.min(100, (level / 99) * 100)}%`,
                backgroundColor: color,
              }
            ]}
          />
        </View>
        <ThemedText style={styles.progressText}>
          Level {level} / 99
        </ThemedText>
      </View>
    </View>
  );
}

export default function CurrentStatsScreen() {
  const insets = useSafeAreaInsets();
  const [selectedCategory, setSelectedCategory] = useState<keyof typeof SKILL_CATEGORIES>('Combat');
  const { isLinked, username } = useLinkedAccount();
  const { data: playerData, loading, error, refreshData } = useOSRSData({
    username: username || '',
    refreshIntervalHours: 2,
  });

  const calculateTotalLevel = () => {
    if (!playerData) return 0;
    // Use the Overall skill level which contains the correct total level from OSRS API
    return playerData.skills.Overall?.level || 0;
  };

  const calculateTotalXP = () => {
    if (!playerData) return 0;
    return playerData.skills.Overall?.xp || 0;
  };

  if (!isLinked) {
    return (
      <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.noAccountContainer}>
          <ThemedText type="subtitle">No Account Linked</ThemedText>
          <ThemedText style={styles.noAccountText}>
            Please link your OSRS account on the home screen to view your stats.
          </ThemedText>
        </View>
      </ThemedView>
    );
  }

  if (loading && !playerData) {
    return (
      <ThemedView style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <ThemedText style={styles.loadingText}>Loading stats...</ThemedText>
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
          />
        }
      >
        <ThemedText type="title" style={styles.title}>
          Current Stats
        </ThemedText>

        {/* Player Summary */}
        {playerData && (
          <View style={styles.summaryContainer}>
            <ThemedText type="defaultSemiBold" style={styles.playerName}>
              {username}
            </ThemedText>

            <View style={styles.summaryStats}>
              <View style={styles.summaryItem}>
                <ThemedText type="defaultSemiBold" style={styles.summaryValue}>
                  {playerData.combat_level}
                </ThemedText>
                <ThemedText style={styles.summaryLabel}>Combat</ThemedText>
              </View>

              <View style={styles.summaryItem}>
                <ThemedText type="defaultSemiBold" style={styles.summaryValue}>
                  {calculateTotalLevel()}
                </ThemedText>
                <ThemedText style={styles.summaryLabel}>Total Level</ThemedText>
              </View>

              <View style={styles.summaryItem}>
                <ThemedText type="defaultSemiBold" style={styles.summaryValue}>
                  {(calculateTotalXP() / 1000000).toFixed(1)}M
                </ThemedText>
                <ThemedText style={styles.summaryLabel}>Total XP</ThemedText>
              </View>
            </View>
          </View>
        )}

        {/* Category Selector */}
        <View style={styles.categoryContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {Object.keys(SKILL_CATEGORIES).map((category) => (
              <TouchableOpacity
                key={category}
                style={[
                  styles.categoryButton,
                  selectedCategory === category && styles.categoryButtonActive
                ]}
                onPress={() => setSelectedCategory(category as keyof typeof SKILL_CATEGORIES)}
              >
                <ThemedText
                  style={[
                    styles.categoryButtonText,
                    selectedCategory === category && styles.categoryButtonTextActive
                  ]}
                >
                  {category}
                </ThemedText>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Skills List */}
        {playerData && (
          <View style={styles.skillsContainer}>
            {SKILL_CATEGORIES[selectedCategory].map((skillName) => {
              const skillData = playerData.skills[skillName];
              if (!skillData) return null;

              return (
                <SkillStatCard
                  key={skillName}
                  skillName={skillName}
                  level={skillData.level}
                  xp={skillData.xp}
                  rank={skillData.rank}
                  color={SKILL_COLORS[skillName] || '#007AFF'}
                />
              );
            })}
          </View>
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
  scrollContent: {
    padding: 20,
  },
  title: {
    textAlign: 'center',
    marginBottom: 20,
  },
  noAccountContainer: {
    alignItems: 'center',
    padding: 40,
    marginTop: 50,
  },
  noAccountText: {
    textAlign: 'center',
    opacity: 0.7,
    marginTop: 15,
    lineHeight: 20,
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
  summaryContainer: {
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    alignItems: 'center',
  },
  playerName: {
    fontSize: 20,
    marginBottom: 15,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 24,
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 12,
    opacity: 0.7,
  },
  categoryContainer: {
    marginBottom: 20,
  },
  categoryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginRight: 10,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
  },
  categoryButtonActive: {
    backgroundColor: '#007AFF',
  },
  categoryButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  categoryButtonTextActive: {
    color: '#fff',
  },
  skillsContainer: {
    gap: 12,
  },
  skillCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  skillHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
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
  skillInfo: {
    flex: 1,
  },
  skillName: {
    fontSize: 16,
    marginBottom: 2,
  },
  skillRank: {
    fontSize: 12,
    opacity: 0.7,
  },
  skillStats: {
    alignItems: 'flex-end',
  },
  skillLevel: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  skillXP: {
    fontSize: 12,
    opacity: 0.7,
  },
  progressContainer: {
    gap: 6,
  },
  progressBarBackground: {
    height: 6,
    backgroundColor: 'rgba(0, 122, 255, 0.2)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 11,
    textAlign: 'center',
    opacity: 0.6,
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
