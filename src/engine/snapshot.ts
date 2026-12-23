import { PlayerState, TrackId, WorldProgress } from '../types/game';

export interface SnapshotEnvelope {
  schema: 'dbgame-snapshot';
  version: number;
  exportedAt: string;
  checksum: string;
  state: PlayerState;
}

function fnv1aHash(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function createSnapshotEnvelope(state: PlayerState): SnapshotEnvelope {
  const serialized = JSON.stringify(state);
  return {
    schema: 'dbgame-snapshot',
    version: 1,
    exportedAt: new Date().toISOString(),
    checksum: fnv1aHash(serialized),
    state,
  };
}

export function encodeSyncCode(state: PlayerState): string {
  const env = createSnapshotEnvelope(state);
  const raw = JSON.stringify(env);
  const bytes = new TextEncoder().encode(raw);
  let bin = '';
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return `DBG1:${btoa(bin)}`;
}

export function parseSnapshotInput(input: string): {
  ok: true;
  envelope: SnapshotEnvelope;
} | {
  ok: false;
  error: string;
} {
  try {
    let jsonText = input.trim();
    if (jsonText.startsWith('DBG1:')) {
      const b64 = jsonText.slice(5).trim();
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      jsonText = new TextDecoder().decode(bytes);
    }
    const parsed = JSON.parse(jsonText) as SnapshotEnvelope;
    if (parsed.schema !== 'dbgame-snapshot' || !parsed.state) {
      return { ok: false, error: 'Not a valid DBGame snapshot file or DBG1 sync code.' };
    }
    const expected = fnv1aHash(JSON.stringify(parsed.state));
    if (parsed.checksum && parsed.checksum !== expected) {
      return { ok: false, error: 'Snapshot checksum mismatch — data may be truncated.' };
    }
    return { ok: true, envelope: parsed };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to parse snapshot.',
    };
  }
}

export function smartMergeStates(local: PlayerState, incoming: PlayerState): PlayerState {
  const worlds: Record<string, WorldProgress> = { ...local.worlds };
  for (const [wid, inc] of Object.entries(incoming.worlds)) {
    const loc = worlds[wid];
    if (!loc) {
      worlds[wid] = inc;
      continue;
    }
    const mergedMissions = Array.from(
      new Set([...loc.completedMissionIds, ...inc.completedMissionIds])
    );
    worlds[wid] = {
      simulatorCompleted: loc.simulatorCompleted || inc.simulatorCompleted,
      completedMissionIds: mergedMissions,
      bossDefeated: loc.bossDefeated || inc.bossDefeated,
      masteredAt:
        loc.masteredAt && inc.masteredAt
          ? Math.min(loc.masteredAt, inc.masteredAt)
          : loc.masteredAt || inc.masteredAt,
    };
  }

  const reviews = { ...local.reviews };
  for (const [cid, inc] of Object.entries(incoming.reviews)) {
    const loc = reviews[cid];
    if (!loc || inc.lastReviewedAt > loc.lastReviewedAt) {
      reviews[cid] = inc;
    }
  }

  const crisisHighScores: Partial<Record<TrackId, number>> = { ...local.crisisHighScores };
  for (const [tid, score] of Object.entries(incoming.crisisHighScores)) {
    const key = tid as TrackId;
    crisisHighScores[key] = Math.max(crisisHighScores[key] || 0, score || 0);
  }

  return {
    ...local,
    xp: Math.max(local.xp, incoming.xp),
    streakDays: Math.max(local.streakDays, incoming.streakDays),
    lastActiveDate:
      incoming.lastActiveDate > local.lastActiveDate
        ? incoming.lastActiveDate
        : local.lastActiveDate,
    worlds,
    earnedTools: Array.from(
      new Set([...(local.earnedTools || []), ...(incoming.earnedTools || [])])
    ),
    reviews,
    crisisHighScores,
    sandboxRuns: Math.max(local.sandboxRuns, incoming.sandboxRuns),
  };
}
