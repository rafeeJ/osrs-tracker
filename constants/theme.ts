/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

const tintColorLight = '#0a7ea4';
const tintColorDark = '#fff';

export const Colors = {
  light: {
    text: '#11181C',
    textSecondary: '#687076',
    textMuted: '#9BA1A6',
    background: '#fff',
    backgroundSecondary: '#f8f9fa',
    backgroundTertiary: '#e9ecef',
    tint: tintColorLight,
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: tintColorLight,
    border: '#e0e0e0',
    card: '#ffffff',
    cardSecondary: 'rgba(0, 122, 255, 0.1)',
    success: '#34c759',
    warning: '#ffcc00',
    error: '#FF3B30',
    info: '#007AFF',
    // OSRS specific colors
    osrsGold: '#ffd700',
    osrsGoldText: '#b8860b',
    skillProgress: '#4CAF50',
    experienceBar: '#007AFF',
    chartLine: '#007AFF',
    chartBackground: 'rgba(0, 0, 0, 0.02)',
  },
  dark: {
    text: '#ECEDEE',
    textSecondary: '#9BA1A6',
    textMuted: '#687076',
    background: '#151718',
    backgroundSecondary: '#1c1f20',
    backgroundTertiary: '#2a2d2e',
    tint: tintColorDark,
    icon: '#9BA1A6',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: tintColorDark,
    border: '#2a2d2e',
    card: '#1c1f20',
    cardSecondary: 'rgba(0, 122, 255, 0.2)',
    success: '#32d74b',
    warning: '#ffd60a',
    error: '#ff453a',
    info: '#0a84ff',
    // OSRS specific colors
    osrsGold: '#ffd700',
    osrsGoldText: '#ffd700',
    skillProgress: '#32d74b',
    experienceBar: '#0a84ff',
    chartLine: '#0a84ff',
    chartBackground: 'rgba(255, 255, 255, 0.05)',
  },
};
