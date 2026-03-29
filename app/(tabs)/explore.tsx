import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useOSRSGoals } from '@/hooks/use-osrs-goals';
import { useOSRSData } from '@/hooks/use-osrs-data';
import { useLinkedAccount } from '@/contexts/LinkedAccountContext';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  Platform,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const SKILLS = [
  'Attack', 'Defence', 'Strength', 'Hitpoints', 'Ranged', 'Prayer', 'Magic',
  'Cooking', 'Woodcutting', 'Fletching', 'Fishing', 'Firemaking', 'Crafting',
  'Smithing', 'Mining', 'Herblore', 'Agility', 'Thieving', 'Slayer',
  'Farming', 'Runecraft', 'Hunter', 'Construction'
];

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

export default function CreateGoalScreen() {
  const insets = useSafeAreaInsets();
  const [selectedSkill, setSelectedSkill] = useState(SKILLS[0]);
  const [targetLevel, setTargetLevel] = useState('');
  const [targetDate, setTargetDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showSkillPicker, setShowSkillPicker] = useState(false);
  const [dailyXPTarget, setDailyXPTarget] = useState('');
  const [goalType, setGoalType] = useState<'date' | 'dailyXP'>('date'); // New state for goal type

  const { isLinked, username } = useLinkedAccount();
  const { data: playerData } = useOSRSData({ username: username || '' });
  const { addGoal, getXPForLevel } = useOSRSGoals(username || '');

  const currentSkillData = playerData?.skills[selectedSkill];
  const currentLevel = currentSkillData?.level || 1;
  const currentXP = currentSkillData?.xp || 0;

  const handleCreateGoal = async () => {
    if (!isLinked || !username) {
      Alert.alert('Error', 'Please link your OSRS account in Settings first');
      return;
    }

    const targetLevelNum = parseInt(targetLevel);

    if (!targetLevelNum || targetLevelNum <= currentLevel || targetLevelNum > 99) {
      Alert.alert('Error', `Target level must be between ${currentLevel + 1} and 99`);
      return;
    }

    // Calculate daily XP target based on goal type
    let finalDailyXPTarget: number;
    if (goalType === 'dailyXP' && dailyXPTarget) {
      finalDailyXPTarget = parseInt(dailyXPTarget);
      if (finalDailyXPTarget <= 0) {
        Alert.alert('Error', 'Daily XP target must be greater than 0');
        return;
      }
    } else if (goalType === 'date' && targetDate) {
      finalDailyXPTarget = calculateDailyXP();
    } else {
      finalDailyXPTarget = calculateDailyXP(); // Default calculation
    }

    try {
      await addGoal(
        selectedSkill,
        targetLevelNum,
        currentXP,
        targetDate?.toISOString(),
        finalDailyXPTarget
      );

      Alert.alert('Success', 'Goal created successfully!', [
        {
          text: 'OK',
          onPress: () => {
            setTargetLevel('');
            setTargetDate(null);
            setDailyXPTarget('');
            setGoalType('date');
            router.push('/(tabs)'); // Redirect to Goals tab (index)
          }
        }
      ]);
    } catch (err) {
      Alert.alert('Error', 'Failed to create goal');
      console.error('Goal creation error:', err);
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

    if (goalType === 'dailyXP' && dailyXPTarget) {
      return parseInt(dailyXPTarget);
    }

    const days = calculateDaysToTarget() || 30; // Default to 30 days if no date set
    return Math.ceil(xpNeeded / days);
  };

  // Calculate estimated completion date based on daily XP
  const calculateEstimatedDate = () => {
    const targetLevelNum = parseInt(targetLevel);
    const dailyXP = parseInt(dailyXPTarget);

    if (!targetLevelNum || !dailyXP) return null;

    const targetXP = getXPForLevel(targetLevelNum);
    const xpNeeded = targetXP - currentXP;
    const daysNeeded = Math.ceil(xpNeeded / dailyXP);

    const estimatedDate = new Date();
    estimatedDate.setDate(estimatedDate.getDate() + daysNeeded);
    return estimatedDate;
  };

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 20 }]}>
        <ThemedText type="title" style={styles.title}>
          Create New Goal
        </ThemedText>

        {!isLinked ? (
          <View style={styles.noAccountContainer}>
            <ThemedText type="subtitle">No Account Linked</ThemedText>
            <ThemedText style={styles.noAccountText}>
              Please link your OSRS account in Settings to create goals.
            </ThemedText>
          </View>
        ) : (
          <View style={styles.form}>
            {/* Skill Selection */}
            <View style={styles.formSection}>
              <ThemedText type="defaultSemiBold" style={styles.label}>
                Skill
              </ThemedText>

              <TouchableOpacity
                style={styles.skillSelector}
                onPress={() => setShowSkillPicker(true)}
              >
                <View style={styles.skillSelectorContent}>
                  <View style={[styles.skillIcon, { backgroundColor: SKILL_COLORS[selectedSkill] || '#007AFF' }]}>
                    <ThemedText style={styles.skillIconText}>
                      {selectedSkill.charAt(0)}
                    </ThemedText>
                  </View>
                  <ThemedText style={styles.skillSelectorText}>
                    {selectedSkill}
                  </ThemedText>
                  <ThemedText style={styles.chevron}>›</ThemedText>
                </View>
              </TouchableOpacity>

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

            {/* Goal Type Selection */}
            <View style={styles.formSection}>
              <ThemedText type="defaultSemiBold" style={styles.label}>
                Goal Type
              </ThemedText>

              <View style={styles.goalTypeContainer}>
                <TouchableOpacity
                  style={[
                    styles.goalTypeButton,
                    goalType === 'date' && styles.goalTypeButtonActive
                  ]}
                  onPress={() => setGoalType('date')}
                >
                  <ThemedText style={[
                    styles.goalTypeButtonText,
                    goalType === 'date' && styles.goalTypeButtonTextActive
                  ]}>
                    📅 Target Date
                  </ThemedText>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.goalTypeButton,
                    goalType === 'dailyXP' && styles.goalTypeButtonActive
                  ]}
                  onPress={() => setGoalType('dailyXP')}
                >
                  <ThemedText style={[
                    styles.goalTypeButtonText,
                    goalType === 'dailyXP' && styles.goalTypeButtonTextActive
                  ]}>
                    ⚡ Daily XP
                  </ThemedText>
                </TouchableOpacity>
              </View>
            </View>

            {/* Target Date Section (when date goal type is selected) */}
            {goalType === 'date' && (
              <View style={styles.formSection}>
                <ThemedText type="defaultSemiBold" style={styles.label}>
                  Target Date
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
            )}

            {/* Daily XP Target Section (when daily XP goal type is selected) */}
            {goalType === 'dailyXP' && (
              <View style={styles.formSection}>
                <ThemedText type="defaultSemiBold" style={styles.label}>
                  Daily XP Target
                </ThemedText>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 20000"
                  value={dailyXPTarget}
                  onChangeText={setDailyXPTarget}
                  keyboardType="numeric"
                />

                {dailyXPTarget && parseInt(dailyXPTarget) > 0 && targetLevel && (
                  <View style={styles.targetStats}>
                    <ThemedText style={styles.targetStatsText}>
                      Estimated completion: {calculateEstimatedDate()?.toLocaleDateString()}
                    </ThemedText>
                    <ThemedText style={styles.targetStatsText}>
                      Days needed: {Math.ceil((getXPForLevel(parseInt(targetLevel)) - currentXP) / parseInt(dailyXPTarget))}
                    </ThemedText>
                  </View>
                )}
              </View>
            )}

            {/* Goal Preview */}
            {targetLevel && parseInt(targetLevel) > currentLevel && parseInt(targetLevel) <= 99 && (
              <View style={styles.previewSection}>
                <ThemedText type="defaultSemiBold" style={styles.previewTitle}>
                  Goal Preview
                </ThemedText>
                <View style={styles.previewCard}>
                  <ThemedText style={styles.previewText}>
                    Daily XP Target: {calculateDailyXP().toLocaleString()} XP
                  </ThemedText>
                  <ThemedText style={styles.previewSubtext}>
                    {goalType === 'date' && targetDate
                      ? `Based on ${calculateDaysToTarget()} days until target date`
                      : goalType === 'dailyXP' && dailyXPTarget
                      ? `Custom daily target: ${parseInt(dailyXPTarget).toLocaleString()} XP`
                      : 'Based on 30 days (default)'}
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

        {/* Skill Picker Modal */}
        <Modal
          visible={showSkillPicker}
          animationType="slide"
          presentationStyle="pageSheet"
        >
          <ThemedView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity
                onPress={() => setShowSkillPicker(false)}
                style={styles.modalCancelButton}
              >
                <ThemedText>Cancel</ThemedText>
              </TouchableOpacity>
              <ThemedText type="defaultSemiBold">Select Skill</ThemedText>
              <View style={styles.modalCancelButton} />
            </View>

            <ScrollView style={styles.skillsList}>
              {SKILLS.map((skill) => (
                <TouchableOpacity
                  key={skill}
                  style={[
                    styles.skillOption,
                    selectedSkill === skill && styles.skillOptionSelected
                  ]}
                  onPress={() => {
                    setSelectedSkill(skill);
                    setShowSkillPicker(false);
                  }}
                >
                  <View style={[styles.skillIcon, { backgroundColor: SKILL_COLORS[skill] || '#007AFF' }]}>
                    <ThemedText style={styles.skillIconText}>
                      {skill.charAt(0)}
                    </ThemedText>
                  </View>
                  <View style={styles.skillOptionContent}>
                    <ThemedText type="defaultSemiBold" style={styles.skillOptionName}>
                      {skill}
                    </ThemedText>
                    {playerData?.skills[skill] && (
                      <ThemedText style={styles.skillOptionLevel}>
                        Level {playerData.skills[skill].level}
                      </ThemedText>
                    )}
                  </View>
                  {selectedSkill === skill && (
                    <ThemedText style={styles.checkmark}>✓</ThemedText>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </ThemedView>
        </Modal>

        {/* Date Picker Modal - Improved UI */}
        <Modal
          visible={showDatePicker}
          animationType="slide"
          presentationStyle="pageSheet"
          transparent={false}
        >
          <ThemedView style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity
                onPress={() => setShowDatePicker(false)}
                style={styles.modalCancelButton}
              >
                <ThemedText>Cancel</ThemedText>
              </TouchableOpacity>
              <ThemedText type="defaultSemiBold">Select Target Date</ThemedText>
              <TouchableOpacity
                onPress={() => {
                  setShowDatePicker(false);
                }}
                style={styles.modalCancelButton}
              >
                <ThemedText style={styles.doneButtonText}>Done</ThemedText>
              </TouchableOpacity>
            </View>

            <View style={styles.datePickerContainer}>
              <DateTimePicker
                value={targetDate || new Date()}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                minimumDate={new Date()}
                onChange={(event, selectedDate) => {
                  if (selectedDate) {
                    setTargetDate(selectedDate);
                  }
                }}
                style={styles.datePicker}
              />
            </View>
          </ThemedView>
        </Modal>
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
    paddingBottom: 40,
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
    gap: 12,
  },
  label: {
    fontSize: 16,
    marginBottom: 4,
  },
  skillSelector: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  skillSelectorContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  skillIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  skillIconText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  skillSelectorText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
  },
  chevron: {
    fontSize: 20,
    opacity: 0.5,
    transform: [{ rotate: '90deg' }],
  },
  currentStats: {
    padding: 16,
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    borderRadius: 12,
  },
  currentStatsText: {
    fontSize: 14,
    textAlign: 'center',
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 16,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  targetStats: {
    padding: 16,
    backgroundColor: 'rgba(52, 199, 89, 0.1)',
    borderRadius: 12,
    gap: 4,
  },
  targetStatsText: {
    fontSize: 14,
    textAlign: 'center',
    fontWeight: '500',
  },
  dateButton: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  dateButtonText: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '500',
  },
  dateInfo: {
    padding: 16,
    backgroundColor: 'rgba(255, 149, 0, 0.1)',
    borderRadius: 12,
    gap: 4,
  },
  dateInfoText: {
    fontSize: 14,
    textAlign: 'center',
    fontWeight: '500',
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
    fontWeight: '500',
  },
  previewSection: {
    marginTop: 8,
  },
  previewTitle: {
    fontSize: 16,
    marginBottom: 12,
  },
  previewCard: {
    padding: 20,
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    borderRadius: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 122, 255, 0.2)',
  },
  previewText: {
    fontSize: 18,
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
    paddingVertical: 18,
    borderRadius: 12,
    marginTop: 20,
    shadowColor: '#34C759',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  createButtonDisabled: {
    backgroundColor: '#ccc',
    shadowOpacity: 0,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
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
    borderBottomColor: '#e0e0e0',
  },
  modalCancelButton: {
    width: 60,
  },
  skillsList: {
    flex: 1,
    padding: 20,
  },
  skillOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  skillOptionSelected: {
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
    borderColor: '#007AFF',
  },
  skillOptionContent: {
    flex: 1,
    marginLeft: 12,
  },
  skillOptionName: {
    fontSize: 16,
  },
  skillOptionLevel: {
    fontSize: 12,
    opacity: 0.7,
    marginTop: 2,
  },
  checkmark: {
    fontSize: 18,
    color: '#007AFF',
    fontWeight: 'bold',
  },
  goalTypeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  goalTypeButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    marginRight: 8,
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  goalTypeButtonActive: {
    backgroundColor: 'rgba(52, 199, 89, 0.1)',
    borderColor: '#34C759',
  },
  goalTypeButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
  goalTypeButtonTextActive: {
    color: '#34C759',
    fontWeight: 'bold',
  },
  datePickerContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  datePicker: {
    width: '100%',
    height: 260,
  },
  doneButtonText: {
    color: '#007AFF',
    fontWeight: '500',
  },
});
