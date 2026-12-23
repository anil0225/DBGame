import React, { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { applySm2Review, createInitialCardState, getEffectiveNow, ReviewQuality } from '../engine/sm2';
import { sfx } from '../engine/sfx';
import { smartMergeStates } from '../engine/snapshot';
import { PlayerState, TrackId } from '../types/game';

const STORAGE_KEY = 'dbgame_player_state_v1';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createInitialPlayerState(): PlayerState {
  return {
    version: 1,
    xp: 0,
    streakDays: 1,
    lastActiveDate: todayIso(),
    worlds: {},
    earnedTools: [],
    reviews: {},
    crisisHighScores: {},
    sandboxRuns: 0,
    settings: {
      soundEnabled: true,
      freeRoam: true,
      quality3D: 'ultra',
      simulatedDaysOffset: 0,
    },
  };
}

function loadState(): PlayerState {
  if (typeof window === 'undefined') return createInitialPlayerState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialPlayerState();
    const parsed = JSON.parse(raw) as Partial<PlayerState>;
    const base = createInitialPlayerState();
    return {
      ...base,
      ...parsed,
      settings: {
        ...base.settings,
        ...(parsed.settings || {}),
      },
      worlds: parsed.worlds || {},
      earnedTools: Array.isArray(parsed.earnedTools) ? parsed.earnedTools : [],
      reviews: parsed.reviews || {},
      crisisHighScores: parsed.crisisHighScores || {},
    };
  } catch {
    return createInitialPlayerState();
  }
}

export type GameAction =
  | { type: 'COMPLETE_SIMULATOR'; worldId: string }
  | { type: 'EARN_TOOL'; toolId: string; xp?: number }
  | { type: 'ENABLE_VETERAN_BYPASS'; worldId: string }
  | { type: 'COMPLETE_MISSION'; worldId: string; missionId: string; xp: number; totalMissions: number }
  | { type: 'DEFEAT_BOSS'; worldId: string; xp: number }
  | { type: 'RECORD_SANDBOX_RUN'; bonusXp?: number }
  | { type: 'REVIEW_CARD'; cardId: string; trackId: TrackId; worldId: string; quality: ReviewQuality }
  | { type: 'AWARD_CRISIS_XP'; trackId: TrackId; xp: number; score: number }
  | { type: 'TOGGLE_SOUND' }
  | { type: 'TOGGLE_QUALITY_3D' }
  | { type: 'ADVANCE_SIM_DAYS'; days: number }
  | { type: 'MERGE_SNAPSHOT'; incoming: PlayerState }
  | { type: 'REPLACE_SNAPSHOT'; incoming: PlayerState }
  | { type: 'RESET_PROGRESS' };

function touchStreak(state: PlayerState): { streakDays: number; lastActiveDate: string } {
  const today = todayIso();
  if (state.lastActiveDate === today) {
    return { streakDays: state.streakDays, lastActiveDate: today };
  }
  const prev = new Date(state.lastActiveDate).getTime();
  const curr = new Date(today).getTime();
  const diffDays = Math.round((curr - prev) / (24 * 60 * 60 * 1000));
  if (diffDays === 1) {
    return { streakDays: state.streakDays + 1, lastActiveDate: today };
  }
  return { streakDays: 1, lastActiveDate: today };
}

function reducer(state: PlayerState, action: GameAction): PlayerState {
  const now = getEffectiveNow(state);
  switch (action.type) {
    case 'COMPLETE_SIMULATOR': {
      const existing = state.worlds[action.worldId] || {
        simulatorCompleted: false,
        completedMissionIds: [],
        bossDefeated: false,
      };
      if (existing.simulatorCompleted) return state;
      return {
        ...state,
        ...touchStreak(state),
        xp: state.xp + 40,
        worlds: {
          ...state.worlds,
          [action.worldId]: {
            ...existing,
            simulatorCompleted: true,
          },
        },
      };
    }

    case 'EARN_TOOL': {
      if (state.earnedTools.includes(action.toolId)) return state;
      return {
        ...state,
        ...touchStreak(state),
        xp: state.xp + (action.xp ?? 30),
        earnedTools: [...state.earnedTools, action.toolId],
      };
    }

    case 'ENABLE_VETERAN_BYPASS': {
      const existing = state.worlds[action.worldId] || {
        simulatorCompleted: false,
        completedMissionIds: [],
        bossDefeated: false,
      };
      return {
        ...state,
        worlds: {
          ...state.worlds,
          [action.worldId]: {
            ...existing,
            veteranBypass: true,
          },
        },
      };
    }

    case 'COMPLETE_MISSION': {
      const existing = state.worlds[action.worldId] || {
        simulatorCompleted: false,
        completedMissionIds: [],
        bossDefeated: false,
      };
      if (existing.completedMissionIds.includes(action.missionId)) {
        return state;
      }
      const nextCompleted = [...existing.completedMissionIds, action.missionId];
      const becameMastered =
        !existing.masteredAt &&
        nextCompleted.length >= action.totalMissions &&
        existing.bossDefeated;
      return {
        ...state,
        ...touchStreak(state),
        xp: state.xp + action.xp,
        worlds: {
          ...state.worlds,
          [action.worldId]: {
            ...existing,
            completedMissionIds: nextCompleted,
            masteredAt: becameMastered ? now : existing.masteredAt,
          },
        },
      };
    }

    case 'DEFEAT_BOSS': {
      const existing = state.worlds[action.worldId] || {
        simulatorCompleted: false,
        completedMissionIds: [],
        bossDefeated: false,
      };
      if (existing.bossDefeated) return state;
      return {
        ...state,
        ...touchStreak(state),
        xp: state.xp + action.xp,
        worlds: {
          ...state.worlds,
          [action.worldId]: {
            ...existing,
            bossDefeated: true,
            masteredAt: existing.masteredAt || now,
          },
        },
      };
    }

    case 'RECORD_SANDBOX_RUN': {
      return {
        ...state,
        ...touchStreak(state),
        sandboxRuns: state.sandboxRuns + 1,
        xp: state.xp + (action.bonusXp || 0),
      };
    }

    case 'REVIEW_CARD': {
      const prev =
        state.reviews[action.cardId] ||
        createInitialCardState(action.cardId, action.trackId, action.worldId, now);
      const updated = applySm2Review(prev, action.quality, now);
      return {
        ...state,
        ...touchStreak(state),
        xp: state.xp + (action.quality >= 4 ? 20 : 10),
        reviews: {
          ...state.reviews,
          [action.cardId]: updated,
        },
      };
    }

    case 'AWARD_CRISIS_XP': {
      const prevHigh = state.crisisHighScores[action.trackId] || 0;
      return {
        ...state,
        ...touchStreak(state),
        xp: state.xp + action.xp,
        crisisHighScores: {
          ...state.crisisHighScores,
          [action.trackId]: Math.max(prevHigh, action.score),
        },
      };
    }

    case 'TOGGLE_SOUND': {
      const next = !state.settings.soundEnabled;
      sfx.setEnabled(next);
      return {
        ...state,
        settings: { ...state.settings, soundEnabled: next },
      };
    }

    case 'TOGGLE_QUALITY_3D': {
      return {
        ...state,
        settings: {
          ...state.settings,
          quality3D: state.settings.quality3D === 'ultra' ? 'lite' : 'ultra',
        },
      };
    }

    case 'ADVANCE_SIM_DAYS': {
      return {
        ...state,
        settings: {
          ...state.settings,
          simulatedDaysOffset: Math.max(0, state.settings.simulatedDaysOffset + action.days),
        },
      };
    }

    case 'MERGE_SNAPSHOT':
      return smartMergeStates(state, action.incoming);

    case 'REPLACE_SNAPSHOT':
      return action.incoming;

    case 'RESET_PROGRESS':
      return createInitialPlayerState();

    default:
      return state;
  }
}

export function getPlayerLevel(xp: number): { level: number; title: string; progressPct: number; nextXp: number } {
  const level = Math.floor(xp / 300) + 1;
  const currentFloor = (level - 1) * 300;
  const progressPct = Math.min(100, Math.round(((xp - currentFloor) / 300) * 100));
  const titles = [
    'Schema Apprentice',
    'Query Crafter',
    'Index Tactician',
    'Replication Engineer',
    'Storage Internals Specialist',
    'Distributed Data Architect',
    'Principal Database Sovereign',
  ];
  const title = titles[Math.min(titles.length - 1, Math.floor((level - 1) / 2))];
  return { level, title, progressPct, nextXp: level * 300 };
}

interface GameContextValue {
  state: PlayerState;
  dispatch: React.Dispatch<GameAction>;
  effectiveNow: number;
}

const GameContext = createContext<GameContextValue | null>(null);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);

  useEffect(() => {
    sfx.setEnabled(state.settings.soundEnabled);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const effectiveNow = useMemo(() => getEffectiveNow(state), [state]);

  const value = useMemo(
    () => ({ state, dispatch, effectiveNow }),
    [state, effectiveNow]
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
};

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
