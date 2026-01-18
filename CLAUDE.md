# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

OSRS Tracker is a React Native mobile app (iOS, Android, Web) built with Expo that allows users to link their Old School RuneScape account, set skill level goals, and track daily progress. It integrates with the official OSRS Hiscores API.

## Commands

```bash
npm start          # Start Expo dev server
npm run ios        # Run on iOS simulator
npm run android    # Run on Android emulator
npm run web        # Run web version
npm run lint       # Run ESLint
```

Requires Node.js 20 (see .nvmrc).

## Architecture

### Routing
Uses Expo Router (file-based routing). All screens are in `app/`:
- `_layout.tsx` - Root layout with providers (LinkedAccountProvider)
- `(tabs)/` - Bottom tab navigation (Goals, Stats, Explore, Settings)
- `history.tsx` - Stacked screen for progress history

### Data Flow
```
LinkedAccountContext (global account state)
    ↓
useOSRSData (fetches from OSRS Hiscores API, caches to AsyncStorage)
    ↓
useOSRSGoals (goal CRUD, daily tracking)
    ↓
useOSRSHistory (historical skill progression)
```

### Key Directories
- `hooks/` - Data management (`use-osrs-data.ts`, `use-osrs-goals.ts`, `use-osrs-history.ts`)
- `contexts/` - React Context providers (`LinkedAccountContext.tsx`)
- `components/` - UI components (goal-ring, skill-goal-card, skill-progress-chart)
- `constants/theme.ts` - Color theme definitions

### External API
OSRS Hiscores: `https://secure.runescape.com/m=hiscore_oldschool/index_lite.ws`
- Returns CSV format (rank,level,xp per line)
- Used for player data fetching and account verification

### Storage (AsyncStorage)
- `osrs_linked_account` - Linked account info
- `osrs_player_[username]` - Cached player stats
- `osrs_goals_[username]` - User's skill goals
- `osrs_progress_[username]` - Daily progress per goal
- `osrs_history_[username]` - Historical entries (max 1000)

## TypeScript

Uses path alias `@/*` mapping to project root. Strict mode enabled.
