import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

export interface OSRSGoal {
  id: string;
  skill: string;
  currentLevel: number;
  targetLevel: number;
  currentXP: number;
  targetXP: number;
  targetDate?: string;
  dailyXPTarget: number;
  createdAt: string;
  isActive: boolean;
}

export interface DailyProgress {
  date: string;
  xpGained: number;
  percentage: number;
  completed: boolean;
}

const GOALS_STORAGE_KEY = 'osrs_goals_';
const PROGRESS_STORAGE_KEY = 'osrs_progress_';

// XP table for OSRS levels
const XP_TABLE = [
  0, 83, 174, 276, 388, 512, 650, 801, 969, 1154, 1358, 1584, 1833, 2107, 2411, 2746, 3115, 3523, 3973, 4470, 5018,
  5624, 6291, 7028, 7842, 8740, 9730, 10824, 12031, 13363, 14833, 16456, 18247, 20224, 22406, 24815, 27473, 30408, 33648, 37224, 41171,
  45529, 50339, 55649, 61512, 67983, 75127, 83014, 91721, 101333, 111945, 123660, 136594, 150872, 166636, 184040, 203254, 224466, 247886, 273742, 302288,
  333804, 368599, 407015, 449428, 496254, 547953, 605032, 668051, 737627, 814445, 899257, 992895, 1096278, 1210421, 1336443, 1475581, 1629200, 1798808, 1986068, 2192818,
  2421087, 2673114, 2951373, 3258594, 3597792, 3972294, 4385776, 4842295, 5346332, 5902831, 6517253, 7195629, 7944614, 8771558, 9684577, 10692629, 11805606, 13034431, 14391160, 15889109,
  17542976, 19368992, 21385073, 23611006, 26068632, 28782069, 31777943, 35085654, 38737661, 42769801, 47221641, 52136869, 57563718, 63555443, 70170840, 77474828, 85539082, 94442737, 104273167
];

export function useOSRSGoals(username: string) {
  const [goals, setGoals] = useState<OSRSGoal[]>([]);
  const [progressData, setProgressData] = useState<Record<string, DailyProgress[]>>({});

  const getStorageKey = useCallback((key: string) => `${key}${username}`, [username]);

  // Load goals from storage
  const loadGoals = useCallback(async () => {
    if (!username) return;

    try {
      const stored = await AsyncStorage.getItem(getStorageKey(GOALS_STORAGE_KEY));
      if (stored) {
        setGoals(JSON.parse(stored));
      }
    } catch (error) {
      console.warn('Failed to load goals:', error);
    }
  }, [username, getStorageKey]);

  const loadProgress = useCallback(async () => {
    if (!username) return;

    try {
      const stored = await AsyncStorage.getItem(getStorageKey(PROGRESS_STORAGE_KEY));
      if (stored) {
        setProgressData(JSON.parse(stored));
      }
    } catch (error) {
      console.warn('Failed to load progress:', error);
    }
  }, [username, getStorageKey]);

  useEffect(() => {
    loadGoals();
    loadProgress();
  }, [loadGoals, loadProgress]);

  // Save goals to storage
  const saveGoals = useCallback(async (newGoals: OSRSGoal[]) => {
    try {
      await AsyncStorage.setItem(getStorageKey(GOALS_STORAGE_KEY), JSON.stringify(newGoals));
      setGoals(newGoals);
    } catch (error) {
      console.warn('Failed to save goals:', error);
    }
  }, [getStorageKey]);

  // Save progress to storage
  const saveProgress = useCallback(async (newProgress: Record<string, DailyProgress[]>) => {
    try {
      await AsyncStorage.setItem(getStorageKey(PROGRESS_STORAGE_KEY), JSON.stringify(newProgress));
      setProgressData(newProgress);
    } catch (error) {
      console.warn('Failed to save progress:', error);
    }
  }, [getStorageKey]);

  // Calculate XP needed for a level
  const getXPForLevel = useCallback((level: number): number => {
    if (level <= 0) return 0;
    if (level > 99) return XP_TABLE[98]; // Cap at level 99
    return XP_TABLE[level - 1];
  }, []);

  // Calculate level from XP
  const getLevelFromXP = useCallback((xp: number): number => {
    for (let i = XP_TABLE.length - 1; i >= 0; i--) {
      if (xp >= XP_TABLE[i]) {
        return i + 1;
      }
    }
    return 1;
  }, []);

  // Calculate daily XP target
  const calculateDailyXPTarget = useCallback((targetXP: number, currentXP: number, targetDate?: string): number => {
    const xpNeeded = targetXP - currentXP;

    if (!targetDate) {
      // If no target date, assume 30 days
      return Math.ceil(xpNeeded / 30);
    }

    const target = new Date(targetDate);
    const now = new Date();
    const daysLeft = Math.max(1, Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));

    return Math.ceil(xpNeeded / daysLeft);
  }, []);

  // Add a new goal
  const addGoal = useCallback(async (skill: string, targetLevel: number, currentXP: number, targetDate?: string, customDailyXPTarget?: number) => {
    const currentLevel = getLevelFromXP(currentXP);
    const targetXP = getXPForLevel(targetLevel);
    const dailyXPTarget = customDailyXPTarget || calculateDailyXPTarget(targetXP, currentXP, targetDate);

    const newGoal: OSRSGoal = {
      id: Date.now().toString(),
      skill,
      currentLevel,
      targetLevel,
      currentXP,
      targetXP,
      targetDate,
      dailyXPTarget,
      createdAt: new Date().toISOString(),
      isActive: true,
    };

    const updatedGoals = [...goals, newGoal];
    await saveGoals(updatedGoals);
  }, [goals, getLevelFromXP, getXPForLevel, calculateDailyXPTarget, saveGoals]);

  // Update goal progress with new XP
  const updateGoalProgress = useCallback(async (goalId: string, newXP: number) => {
    const goal = goals.find(g => g.id === goalId);
    if (!goal) return;

    const today = new Date().toISOString().split('T')[0];
    const xpGained = Math.max(0, newXP - goal.currentXP);

    // Update daily progress
    const goalProgress = progressData[goalId] || [];
    const todayProgress = goalProgress.find(p => p.date === today);

    const dailyProgress: DailyProgress = {
      date: today,
      xpGained,
      percentage: Math.min(100, (xpGained / goal.dailyXPTarget) * 100),
      completed: xpGained >= goal.dailyXPTarget,
    };

    let updatedProgress;
    if (todayProgress) {
      updatedProgress = goalProgress.map(p => p.date === today ? dailyProgress : p);
    } else {
      updatedProgress = [...goalProgress, dailyProgress];
    }

    const newProgressData = {
      ...progressData,
      [goalId]: updatedProgress,
    };

    await saveProgress(newProgressData);

    // Update goal's current XP and level
    const updatedGoals = goals.map(g =>
      g.id === goalId
        ? {
            ...g,
            currentXP: newXP,
            currentLevel: getLevelFromXP(newXP),
            isActive: newXP < g.targetXP
          }
        : g
    );

    await saveGoals(updatedGoals);
  }, [goals, progressData, saveProgress, saveGoals, getLevelFromXP]);

  // Get today's progress for a goal
  const getTodaysProgress = useCallback((goalId: string): DailyProgress => {
    const today = new Date().toISOString().split('T')[0];
    const goalProgress = progressData[goalId] || [];
    const todayProgress = goalProgress.find(p => p.date === today);

    return todayProgress || {
      date: today,
      xpGained: 0,
      percentage: 0,
      completed: false,
    };
  }, [progressData]);

  // Remove a goal
  const removeGoal = useCallback(async (goalId: string) => {
    const updatedGoals = goals.filter(g => g.id !== goalId);
    await saveGoals(updatedGoals);

    // Also remove progress data
    const updatedProgress = { ...progressData };
    delete updatedProgress[goalId];
    await saveProgress(updatedProgress);
  }, [goals, progressData, saveGoals, saveProgress]);

  // Refresh function to reload goals and progress from storage
  const refreshGoals = useCallback(async () => {
    await loadGoals();
    await loadProgress();
  }, [loadGoals, loadProgress]);

  return {
    goals: goals.filter(g => g.isActive),
    allGoals: goals,
    progressData,
    addGoal,
    updateGoalProgress,
    getTodaysProgress,
    removeGoal,
    refreshGoals,
    getXPForLevel,
    getLevelFromXP,
  };
}
