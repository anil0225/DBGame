import { CardReviewState, PlayerState, TrackId } from '../types/game';

export const MS_PER_DAY = 24 * 60 * 60 * 1000;

export type ReviewQuality = 1 | 3 | 4 | 5;

export function getEffectiveNow(state: PlayerState): number {
  return Date.now() + (state.settings.simulatedDaysOffset || 0) * MS_PER_DAY;
}

export function createInitialCardState(
  cardId: string,
  trackId: TrackId,
  worldId: string,
  now: number
): CardReviewState {
  return {
    cardId,
    trackId,
    worldId,
    repetitions: 0,
    intervalDays: 0,
    easeFactor: 2.5,
    nextReviewAt: now,
    lastReviewedAt: 0,
  };
}

export function applySm2Review(
  prev: CardReviewState,
  quality: ReviewQuality,
  now: number
): CardReviewState {
  let { repetitions, intervalDays, easeFactor } = prev;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (repetitions === 0) {
      intervalDays = quality === 5 ? 3 : 1;
    } else if (repetitions === 1) {
      intervalDays = quality === 5 ? 7 : 5;
    } else {
      const bonus = quality === 5 ? 1.25 : quality === 3 ? 0.85 : 1.0;
      intervalDays = Math.max(1, Math.round(intervalDays * easeFactor * bonus));
    }
    repetitions += 1;
  }

  easeFactor =
    easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (easeFactor < 1.3) easeFactor = 1.3;
  if (easeFactor > 3.0) easeFactor = 3.0;

  return {
    ...prev,
    repetitions,
    intervalDays,
    easeFactor: Number(easeFactor.toFixed(2)),
    lastReviewedAt: now,
    nextReviewAt: now + intervalDays * MS_PER_DAY,
  };
}

export interface WorldMemoryHealth {
  status: 'unstarted' | 'active' | 'fresh' | 'drifting' | 'fading';
  freshness: number;
  dueCount: number;
}

export function computeWorldHealth(
  worldId: string,
  cardIds: string[],
  state: PlayerState,
  now: number
): WorldMemoryHealth {
  const prog = state.worlds[worldId];
  if (!prog) {
    return { status: 'unstarted', freshness: 0, dueCount: 0 };
  }
  if (!prog.masteredAt) {
    return { status: 'active', freshness: 0.75, dueCount: 0 };
  }

  let dueCount = 0;
  let freshnessSum = 0;

  for (const cardId of cardIds) {
    const rev = state.reviews[cardId];
    const dueAt = rev ? rev.nextReviewAt : prog.masteredAt + MS_PER_DAY;
    if (now >= dueAt) {
      dueCount += 1;
      const overdueDays = (now - dueAt) / MS_PER_DAY;
      freshnessSum += Math.max(0.15, Math.exp(-overdueDays / 5));
    } else {
      freshnessSum += 1;
    }
  }

  const freshness = cardIds.length > 0 ? freshnessSum / cardIds.length : 1;
  if (freshness >= 0.85) return { status: 'fresh', freshness, dueCount };
  if (freshness >= 0.5) return { status: 'drifting', freshness, dueCount };
  return { status: 'fading', freshness, dueCount };
}
