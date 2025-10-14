import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useOSRSGoals } from '@/hooks/use-osrs-goals';
import { useOSRSData } from '@/hooks/use-osrs-data';
import { useLinkedAccount } from '@/contexts/LinkedAccountContext';
import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Picker } from '@react-native-picker/picker';

const SKILLS = [
  'Attack', 'Defence', 'Strength', 'Hitpoints', 'Ranged', 'Prayer', 'Magic',
  'Cooking', 'Woodcutting', 'Fletching', 'Fishing', 'Firemaking', 'Crafting',
  'Smithing', 'Mining', 'Herblore', 'Agility', 'Thieving', 'Slayer',
  'Farming', 'Runecraft', 'Hunter', 'Construction'
];

export default function CreateGoalScreen() {
  const [selectedSkill, setSelectedSkill] = useState(SKILLS[0]);
  const [targetLevel, setTargetLevel] = useState('');
  const [targetDate, setTargetDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const { isLinked, username } = useLinkedAccount();
  const { data: playerData } = useOSRSData({ username: username || '' });
  const { addGoal, getXPForLevel } = useOSRSGoals(username || '');

  const currentSkillData = playerData?.skills[selectedSkill];
  const currentLevel = currentSkillData?.level || 1;
  const currentXP = currentSkillData?.xp || 0;

  const handleCreateGoal = async () => {
    if (!isLinked || !username) {
      Alert.alert('Error', 'Please link your OSRS account first');
      return;
    }

    const targetLevelNum = parseInt(targetLevel);

    if (!targetLevelNum || targetLevelNum <= currentLevel || targetLevelNum > 99) {
      Alert.alert('Error', `Target level must be between ${currentLevel + 1} and 99`);
      return;
    }

    try {
      await addGoal(
        selectedSkill,
        targetLevelNum,
        currentXP,
        targetDate?.toISOString()
      );

      Alert.alert('Success', 'Goal created successfully!', [
        {
          text: 'OK',
          onPress: () => {
            setTargetLevel('');
            setTargetDate(null);
          }
        }
      ]);
    } catch (error) {
      Alert.alert('Error', 'Failed to create goal');
    }
  };

  const calculateDaysToTarget = () => {
    if (!targetDate) return null;
    const now = new Date();
    const diffTime = targetDate.getTime() - now.getTime();
    const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, daysLeft);
  };

  const calculateDailyXP = () => {
    const targetLevelNum = parseInt(targetLevel);
    if (!targetLevelNum) return 0;

    const targetXP = getXPForLevel(targetLevelNum);
    const xpNeeded = targetXP - currentXP;
    const days = calculateDaysToTarget() || 30; // Default to 30 days if no date set

    return Math.ceil(xpNeeded / days);
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <ThemedText type="title" style={styles.title}>
          Create New Goal
        </ThemedText>

        {!isLinked ? (
          <View style={styles.noAccountContainer}>
            <ThemedText type="subtitle">No Account Linked</ThemedText>
            <ThemedText style={styles.noAccountText}>
              Please link your OSRS account on the home screen to create goals.
            </ThemedText>
          </View>
        ) : (
          <View style={styles.form}>
            {/* Skill Selection */}
            <View style={styles.formSection}>
              <ThemedText type="defaultSemiBold" style={styles.label}>
                Skill
              </ThemedText>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={selectedSkill}
                  onValueChange={setSelectedSkill}
                  style={styles.picker}
                >
                  {SKILLS.map(skill => (
                    <Picker.Item key={skill} label={skill} value={skill} />
                  ))}
                </Picker>
              </View>

              {currentSkillData && (
                <View style={styles.currentStats}>
                  <ThemedText style={styles.currentStatsText}>
                    Current: Level {currentLevel} ({currentXP.toLocaleString()} XP)
                  </ThemedText>
                </View>
              )}
            </View>

            {/* Target Level */}
            <View style={styles.formSection}>
              <ThemedText type="defaultSemiBold" style={styles.label}>
                Target Level
              </ThemedText>
              <TextInput
                style={styles.input}
                placeholder={`${currentLevel + 1} - 99`}
                value={targetLevel}
                onChangeText={setTargetLevel}
                keyboardType="numeric"
                maxLength={2}
              />

              {targetLevel && parseInt(targetLevel) > currentLevel && parseInt(targetLevel) <= 99 && (
                <View style={styles.targetStats}>
                  <ThemedText style={styles.targetStatsText}>
                    Target XP: {getXPForLevel(parseInt(targetLevel)).toLocaleString()}
                  </ThemedText>
                  <ThemedText style={styles.targetStatsText}>
                    XP Needed: {(getXPForLevel(parseInt(targetLevel)) - currentXP).toLocaleString()}
                  </ThemedText>
                </View>
              )}
            </View>

            {/* Target Date (Optional) */}
            <View style={styles.formSection}>
              <ThemedText type="defaultSemiBold" style={styles.label}>
                Target Date (Optional)
              </ThemedText>

              <TouchableOpacity
                style={styles.dateButton}
                onPress={() => setShowDatePicker(true)}
              >
                <ThemedText style={styles.dateButtonText}>
                  {targetDate
                    ? targetDate.toLocaleDateString()
                    : 'Select target date'
                  }
                </ThemedText>
              </TouchableOpacity>

              {targetDate && (
                <View style={styles.dateInfo}>
                  <ThemedText style={styles.dateInfoText}>
                    Days to target: {calculateDaysToTarget()}
                  </ThemedText>
                  {targetDate < new Date() && (
                    <ThemedText style={[styles.dateInfoText, styles.overdue]}>
                      ⚠️ Target date is in the past
                    </ThemedText>
                  )}
                </View>
              )}

              {targetDate && (
                <TouchableOpacity
                  style={styles.clearDateButton}
                  onPress={() => setTargetDate(null)}
                >
                  <ThemedText style={styles.clearDateText}>Clear Date</ThemedText>
                </TouchableOpacity>
              )}
            </View>

            {/* Daily XP Preview */}
            {targetLevel && parseInt(targetLevel) > currentLevel && parseInt(targetLevel) <= 99 && (
              <View style={styles.previewSection}>
                <ThemedText type="defaultSemiBold" style={styles.previewTitle}>
                  Daily Goal Preview
                </ThemedText>
                <View style={styles.previewCard}>
                  <ThemedText style={styles.previewText}>
                    Daily XP Target: {calculateDailyXP().toLocaleString()} XP
                  </ThemedText>
                  <ThemedText style={styles.previewSubtext}>
                    {targetDate
                      ? `Based on ${calculateDaysToTarget()} days until target date`
                      : 'Based on 30 days (no target date set)'
                    }
                  </ThemedText>
                </View>
              </View>
            )}

            {/* Create Goal Button */}
            <TouchableOpacity
              style={[
                styles.createButton,
                (!targetLevel || parseInt(targetLevel) <= currentLevel || parseInt(targetLevel) > 99) && styles.createButtonDisabled
              ]}
              onPress={handleCreateGoal}
              disabled={!targetLevel || parseInt(targetLevel) <= currentLevel || parseInt(targetLevel) > 99}
            >
              <ThemedText style={styles.createButtonText}>
                Create Goal
              </ThemedText>
            </TouchableOpacity>
          </View>
        )}

        {/* Date Picker Modal */}
        {showDatePicker && (
          <DateTimePicker
            value={targetDate || new Date()}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            minimumDate={new Date()}
            onChange={(event, selectedDate) => {
              setShowDatePicker(Platform.OS === 'ios');
              if (selectedDate) {
                setTargetDate(selectedDate);
              }
            }}
          />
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
    marginBottom: 30,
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
  form: {
    gap: 24,
  },
  formSection: {
    gap: 8,
  },
  label: {
    fontSize: 16,
    marginBottom: 8,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  picker: {
    height: 50,
  },
  currentStats: {
    padding: 12,
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    borderRadius: 8,
  },
  currentStatsText: {
    fontSize: 14,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  targetStats: {
    padding: 12,
    backgroundColor: 'rgba(52, 199, 89, 0.1)',
    borderRadius: 8,
    gap: 4,
  },
  targetStatsText: {
    fontSize: 14,
    textAlign: 'center',
  },
  dateButton: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#fff',
  },
  dateButtonText: {
    fontSize: 16,
    color: '#007AFF',
  },
  dateInfo: {
    padding: 12,
    backgroundColor: 'rgba(255, 149, 0, 0.1)',
    borderRadius: 8,
    gap: 4,
  },
  dateInfoText: {
    fontSize: 14,
    textAlign: 'center',
  },
  overdue: {
    color: '#FF3B30',
  },
  clearDateButton: {
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  clearDateText: {
    color: '#FF3B30',
    fontSize: 14,
  },
  previewSection: {
    marginTop: 8,
  },
  previewTitle: {
    fontSize: 16,
    marginBottom: 12,
  },
  previewCard: {
    padding: 16,
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    borderRadius: 12,
    gap: 4,
  },
  previewText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  previewSubtext: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
  },
  createButton: {
    backgroundColor: '#34C759',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 16,
  },
  createButtonDisabled: {
    backgroundColor: '#ccc',
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});
