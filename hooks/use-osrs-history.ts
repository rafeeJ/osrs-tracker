import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';

export interface HistoryEntry {
  timestamp: number;
  combat_level: number;
  skills: Record<string, { level: number; xp: number; rank: number }>;
}

export interface SkillProgressData {
  skill: string;
  data: {
    timestamp: number;
    level: number;
    xp: number;
    date: string;
  }[];
}

interface UseOSRSHistoryOptions {
  username?: string;
}

const HISTORY_KEY_PREFIX = 'osrs_history_';
const MAX_HISTORY_ENTRIES = 1000; // Keep last 1000 entries to prevent storage bloat

export function useOSRSHistory({ username }: UseOSRSHistoryOptions = {}) {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const getHistoryKey = useCallback((playerName: string) =>
    `${HISTORY_KEY_PREFIX}${playerName.toLowerCase()}`, []);

  // Load history from storage
  const loadHistory = useCallback(async (playerName: string): Promise<HistoryEntry[]> => {
    try {
      const historyKey = getHistoryKey(playerName);
      const stored = await AsyncStorage.getItem(historyKey);
      if (stored) {
        const entries: HistoryEntry[] = JSON.parse(stored);
        // Sort by timestamp descending (latest first) for display purposes
        return entries.sort((a, b) => b.timestamp - a.timestamp);
      }
    } catch (error) {
      console.warn('Failed to load history:', error);
    }
    return [];
  }, [getHistoryKey]);

  // Save history to storage
  const saveHistory = useCallback(async (playerName: string, entries: HistoryEntry[]): Promise<void> => {
    try {
      const historyKey = getHistoryKey(playerName);
      // Keep only the latest entries to prevent storage bloat
      const trimmedEntries = entries.slice(-MAX_HISTORY_ENTRIES);
      await AsyncStorage.setItem(historyKey, JSON.stringify(trimmedEntries));
      console.log('Saved history for', playerName);
    } catch (error) {
      console.warn('Failed to save history:', error);
    }
  }, [getHistoryKey]);

  // Add a new history entry
  const addHistoryEntry = useCallback(async (
    playerName: string,
    playerData: {
      combat_level: number;
      total_level: number; // Keep for backward compatibility during transition
      total_xp: number;    // Keep for backward compatibility during transition
      skills: Record<string, { level: number; xp: number; rank: number }>;
    }
  ): Promise<void> => {
    try {
      const currentHistory = await loadHistory(playerName);
      const timestamp = Date.now();

      // Get the most recent entry (first in array since we sort descending)
      const lastEntry = currentHistory[0];

      // Always add if no history exists
      if (!lastEntry) {
        const newEntry: HistoryEntry = {
          timestamp,
          combat_level: playerData.combat_level,
          skills: { ...playerData.skills },
        };

        const updatedHistory = [newEntry];
        await saveHistory(playerName, updatedHistory);

        if (playerName.toLowerCase() === username?.toLowerCase()) {
          setHistory(updatedHistory);
        }
        return;
      }

      // Check time since last entry (minimum 1 hour between entries to avoid spam)
      const timeSinceLastEntry = timestamp - lastEntry.timestamp;
      const oneHour = 60 * 60 * 1000; // 1 hour in milliseconds

      // Check for any meaningful changes
      const hasLevelChange = lastEntry.skills.Overall.level !== playerData.skills.Overall.level;
      const hasCombatChange = lastEntry.combat_level !== playerData.combat_level;
      const hasXpChange = lastEntry.skills.Overall.xp !== playerData.skills.Overall.xp;
      const hasAnySkillLevelChange = Object.keys(playerData.skills).some(skill =>
        lastEntry.skills[skill]?.level !== playerData.skills[skill]?.level
      );

      // Add entry if:
      // 1. At least 1 hour has passed since last entry, OR
      // 2. Any level has changed, OR
      // 3. Combat level has changed, OR
      // 4. Any XP has changed (even small amounts)
      const shouldAddEntry =
        timeSinceLastEntry >= oneHour ||
        hasLevelChange ||
        hasCombatChange ||
        hasXpChange ||
        hasAnySkillLevelChange;

      if (shouldAddEntry) {
        const newEntry: HistoryEntry = {
          timestamp,
          combat_level: playerData.combat_level,
          skills: { ...playerData.skills },
        };

        // Add new entry at the beginning (latest first)
        const updatedHistory = [newEntry, ...currentHistory];
        await saveHistory(playerName, updatedHistory);

        if (playerName.toLowerCase() === username?.toLowerCase()) {
          setHistory(updatedHistory);
        }
      }
    } catch (error) {
      console.warn('Failed to add history entry:', error);
    }
  }, [loadHistory, saveHistory, username]);

  // Get skill progression data for charts
  const getSkillProgressData = useCallback((skillName: string): SkillProgressData => {
    // For charts, we need data in chronological order (oldest first)
    const sortedHistory = [...history].sort((a, b) => a.timestamp - b.timestamp);
    const data = sortedHistory.map(entry => ({
      timestamp: entry.timestamp,
      level: entry.skills[skillName]?.level || 1,
      xp: entry.skills[skillName]?.xp || 0,
      date: new Date(entry.timestamp).toLocaleDateString(),
    }));

    return {
      skill: skillName,
      data,
    };
  }, [history]);

  // Get overall progress data
  const getOverallProgressData = useCallback(() => {
    // For charts, we need data in chronological order (oldest first)
    const sortedHistory = [...history].sort((a, b) => a.timestamp - b.timestamp);
    return sortedHistory.map(entry => ({
      timestamp: entry.timestamp,
      totalLevel: entry.skills.Overall.level,
      totalXp: entry.skills.Overall.xp,
      combatLevel: entry.combat_level,
      date: new Date(entry.timestamp).toLocaleDateString(),
    }));
  }, [history]);

  // Clear history for a player
  const clearHistory = useCallback(async (playerName: string): Promise<void> => {
    try {
      const historyKey = getHistoryKey(playerName);
      await AsyncStorage.removeItem(historyKey);

      if (playerName.toLowerCase() === username?.toLowerCase()) {
        setHistory([]);
      }
    } catch (error) {
      console.warn('Failed to clear history:', error);
    }
  }, [getHistoryKey, username]);

  // Load history when username changes
  useEffect(() => {
    if (username) {
      setLoading(true);
      loadHistory(username)
        .then(setHistory)
        .finally(() => setLoading(false));
    } else {
      setHistory([]);
    }
  }, [username, loadHistory]);

  return {
    history,
    loading,
    addHistoryEntry,
    getSkillProgressData,
    getOverallProgressData,
    clearHistory,
    hasHistory: history.length > 0,
  };
}
