import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';

const LINKED_ACCOUNT_KEY = 'osrs_linked_account';

export interface LinkedAccount {
  username: string;
  linkedAt: string;
  lastFetched?: string;
}

interface LinkedAccountContextType {
  linkedAccount: LinkedAccount | null;
  loading: boolean;
  linkAccount: (username: string) => Promise<void>;
  unlinkAccount: () => Promise<void>;
  updateLastFetched: () => Promise<void>;
  isLinked: boolean;
  username: string | null;
}

const LinkedAccountContext = createContext<LinkedAccountContextType | undefined>(undefined);

interface LinkedAccountProviderProps {
  children: ReactNode;
}

export function LinkedAccountProvider({ children }: LinkedAccountProviderProps) {
  const [linkedAccount, setLinkedAccount] = useState<LinkedAccount | null>(null);
  const [loading, setLoading] = useState(true);

  // Load linked account from storage on mount
  useEffect(() => {
    const loadLinkedAccount = async () => {
      try {
        console.log('Loading linked account from storage...');
        const stored = await AsyncStorage.getItem(LINKED_ACCOUNT_KEY);
        console.log('Stored account data:', stored);

        if (stored) {
          const account: LinkedAccount = JSON.parse(stored);
          console.log('Parsed account:', account);
          setLinkedAccount(account);
        } else {
          console.log('No stored account found');
        }
      } catch (error) {
        console.error('Failed to load linked account:', error);
      } finally {
        setLoading(false);
      }
    };

    loadLinkedAccount();
  }, []);

  // Link a new account
  const linkAccount = useCallback(async (username: string): Promise<void> => {
    console.log('Attempting to link account:', username);

    try {
      // Verify the account exists by trying to fetch data
      const response = await fetch(`https://secure.runescape.com/m=hiscore_oldschool/index_lite.ws?player=${encodeURIComponent(username.trim())}`);
      if (!response.ok) {
        throw new Error('Player not found. Please check the username.');
      }

      const account: LinkedAccount = {
        username: username.trim(),
        linkedAt: new Date().toISOString(),
        lastFetched: new Date().toISOString(),
      };

      console.log('Saving account to storage:', account);
      await AsyncStorage.setItem(LINKED_ACCOUNT_KEY, JSON.stringify(account));
      setLinkedAccount(account);
      console.log('Account linked successfully');
    } catch (error) {
      console.error('Failed to link account:', error);
      throw error;
    }
  }, []);

  // Unlink the current account
  const unlinkAccount = useCallback(async (): Promise<void> => {
    console.log('Unlinking account...');

    try {
      await AsyncStorage.removeItem(LINKED_ACCOUNT_KEY);

      // Also clear related data including history
      const keys = await AsyncStorage.getAllKeys();
      const relatedKeys = keys.filter(key =>
        key.startsWith('osrs_goals_') ||
        key.startsWith('osrs_progress_') ||
        key.startsWith('osrs_player_') ||
        key.startsWith('osrs_history_')  // Add history cleanup
      );

      if (relatedKeys.length > 0) {
        await AsyncStorage.multiRemove(relatedKeys);
      }

      setLinkedAccount(null);
      console.log('Account unlinked successfully, including history data');
    } catch (error) {
      console.error('Failed to unlink account:', error);
      throw error;
    }
  }, []);

  // Update last fetched timestamp
  const updateLastFetched = useCallback(async (): Promise<void> => {
    if (!linkedAccount) return;

    try {
      const updatedAccount: LinkedAccount = {
        ...linkedAccount,
        lastFetched: new Date().toISOString(),
      };

      await AsyncStorage.setItem(LINKED_ACCOUNT_KEY, JSON.stringify(updatedAccount));
      setLinkedAccount(updatedAccount);
    } catch (error) {
      console.warn('Failed to update last fetched:', error);
    }
  }, [linkedAccount]);

  const value: LinkedAccountContextType = {
    linkedAccount,
    loading,
    linkAccount,
    unlinkAccount,
    updateLastFetched,
    isLinked: !!linkedAccount,
    username: linkedAccount?.username || null,
  };

  return (
    <LinkedAccountContext.Provider value={value}>
      {children}
    </LinkedAccountContext.Provider>
  );
}

export function useLinkedAccount(): LinkedAccountContextType {
  const context = useContext(LinkedAccountContext);
  if (context === undefined) {
    throw new Error('useLinkedAccount must be used within a LinkedAccountProvider');
  }
  return context;
}
