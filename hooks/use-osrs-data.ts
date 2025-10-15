import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { useOSRSHistory } from './use-osrs-history';

interface PlayerStats {
  username: string;
  combat_level: number;
  skills: Record<string, { level: number; xp: number; rank: number }>;
  lastUpdated: number;
}

interface UseOSRSDataOptions {
  refreshIntervalHours?: number;
  username?: string;
}

const CACHE_KEY_PREFIX = 'osrs_player_';
const DEFAULT_REFRESH_INTERVAL_HOURS = 6; // 6 hours default

// OSRS skill names in the order they appear in hiscores
const SKILL_NAMES = [
  'Overall', 'Attack', 'Defence', 'Strength', 'Hitpoints', 'Ranged', 'Prayer', 'Magic',
  'Cooking', 'Woodcutting', 'Fletching', 'Fishing', 'Firemaking', 'Crafting', 'Smithing',
  'Mining', 'Herblore', 'Agility', 'Thieving', 'Slayer', 'Farming', 'Runecraft', 'Hunter', 'Construction'
];

export function useOSRSData({ refreshIntervalHours = DEFAULT_REFRESH_INTERVAL_HOURS, username }: UseOSRSDataOptions = {}) {
  const [data, setData] = useState<PlayerStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<number | null>(null);

  // Add history tracking
  const { addHistoryEntry } = useOSRSHistory({ username });

  const getCacheKey = useCallback((playerName: string) => `${CACHE_KEY_PREFIX}${playerName.toLowerCase()}`, []);

  const isDataStale = useCallback((lastUpdated: number): boolean => {
    const now = Date.now();
    const refreshIntervalMs = refreshIntervalHours * 60 * 60 * 1000;
    return (now - lastUpdated) > refreshIntervalMs;
  }, [refreshIntervalHours]);

  const loadFromCache = useCallback(async (playerName: string): Promise<PlayerStats | null> => {
    try {
      const cacheKey = getCacheKey(playerName);
      const cached = await AsyncStorage.getItem(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (err) {
      console.warn('Failed to load from cache:', err);
    }
    return null;
  }, [getCacheKey]);

  const saveToCache = useCallback(async (playerName: string, playerData: PlayerStats): Promise<void> => {
    try {
      const cacheKey = getCacheKey(playerName);
      await AsyncStorage.setItem(cacheKey, JSON.stringify(playerData));
    } catch (err) {
      console.warn('Failed to save to cache:', err);
    }
  }, [getCacheKey]);

  const fetchPlayerData = useCallback(async (playerName: string, forceRefresh = false): Promise<{ success: boolean; error?: string }> => {
    if (!playerName) return { success: false, error: 'No username provided' };

    setLoading(true);
    setError(null);

    try {
      // First, try to load from cache
      const cachedData = await loadFromCache(playerName);

      if (cachedData && !forceRefresh && !isDataStale(cachedData.lastUpdated)) {
        setData(cachedData);
        setLastRefresh(cachedData.lastUpdated);
        setLoading(false);
        console.log('Loaded data from cache for', playerName);
        return { success: true };
      }

      // If cache is stale or force refresh, fetch new data
      const response = await fetch(`https://secure.runescape.com/m=hiscore_oldschool/index_lite.ws?player=${encodeURIComponent(playerName)}`);

      if (!response.ok) {
        let errorMessage: string;
        if (response.status === 404) {
          errorMessage = `Player "${playerName}" not found`;
        } else if (response.status === 504) {
          errorMessage = 'OSRS Hiscores service is temporarily unavailable (Gateway Timeout). Please try again later.';
        } else if (response.status === 503) {
          errorMessage = 'OSRS Hiscores service is currently unavailable. Please try again later.';
        } else if (response.status >= 500) {
          errorMessage = `OSRS Hiscores server error (${response.status}). Please try again later.`;
        } else if (response.status === 429) {
          errorMessage = 'Too many requests. Please wait a moment before trying again.';
        } else {
          errorMessage = `Failed to fetch player data: HTTP ${response.status}`;
        }
        console.log('Hiscores fetch error:', response.status, await response.text());
        throw new Error(errorMessage);
      }

      const rawData = await response.text();

      // Parse the OSRS hiscores format
      const parsedData = parseOSRSHiscores(rawData, playerName);

      const playerData: PlayerStats = {
        ...parsedData,
        lastUpdated: Date.now(),
      };

      await saveToCache(playerName, playerData);

      // Add to history when we fetch new data
      await addHistoryEntry(playerName, {
        combat_level: playerData.combat_level,
        total_level: playerData.skills.Overall?.level || 0,
        total_xp: playerData.skills.Overall?.xp || 0,
        skills: playerData.skills,
      });

      setData(playerData);
      setLastRefresh(playerData.lastUpdated);

      return { success: true };

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      console.error('Failed to fetch player data:', err);

      // If we have cached data, use it even if stale
      const cachedData = await loadFromCache(playerName);
      if (cachedData) {
        setData(cachedData);
        setLastRefresh(cachedData.lastUpdated);
      }

      return { success: false, error: errorMessage };
    } finally {
      setLoading(false);
    }
  }, [loadFromCache, saveToCache, isDataStale, addHistoryEntry]);

  const refreshData = useCallback(async (): Promise<{ success: boolean; error?: string }> => {
    if (!username) {
      return { success: false, error: 'No username provided' };
    }

    return await fetchPlayerData(username, true);
  }, [username, fetchPlayerData]);

  useEffect(() => {
    if (username) {
      fetchPlayerData(username);
    }
  }, [username, fetchPlayerData]);

  return {
    data,
    loading,
    error,
    lastRefresh,
    refreshData,
    isStale: data ? isDataStale(data.lastUpdated) : false,
  };
}

// Parse OSRS hiscores CSV format
function parseOSRSHiscores(rawData: string, username: string): Omit<PlayerStats, 'lastUpdated'> {
  const entries = rawData.trim().split('\n');

  if (entries.length < SKILL_NAMES.length) {
    throw new Error('Invalid hiscores data format');
  }

  const skills: Record<string, { level: number; xp: number; rank: number }> = {};

  // Parse each skill entry
  entries.slice(0, SKILL_NAMES.length).forEach((entry, index) => {
    const [rank, level, xp] = entry.split(',').map(val => parseInt(val, 10) || 0);
    const skillName = SKILL_NAMES[index];

    skills[skillName] = { level, xp, rank };
  });

  // Calculate combat level (simplified formula)
  const attack = skills.Attack?.level || 1;
  const defence = skills.Defence?.level || 1;
  const strength = skills.Strength?.level || 1;
  const hitpoints = skills.Hitpoints?.level || 10;
  const prayer = skills.Prayer?.level || 1;
  const ranged = skills.Ranged?.level || 1;
  const magic = skills.Magic?.level || 1;

  const combatLevel = Math.floor(
    (defence + hitpoints + Math.floor(prayer / 2)) * 0.25 +
    Math.max(attack + strength, Math.max(ranged, magic)) * 0.325
  );

  return {
    username,
    combat_level: combatLevel,
    skills,
  };
}
