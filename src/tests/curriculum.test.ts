import { describe, expect, it } from 'vitest';
import { ALL_CURRICULA, ALL_WORLDS } from '../data';
import { REALM_STORIES, resolveArtUrl } from '../data/storyCampaign';
import { TRACK_LIST } from '../data/tracksMeta';
import { getToolsForWorld, WORLD_TOOLS } from '../data/worldTools';
import { createInitialPlayerState } from '../store/useGameStore';
import { applySm2Review, createInitialCardState } from '../engine/sm2';
import { encodeSyncCode, parseSnapshotInput, smartMergeStates } from '../engine/snapshot';
import { getHubUrl, getTrackUrl } from '../engine/routes';

describe('DBGame Curriculum Integrity', () => {
  it('defines all 6 database tracks with 6 worlds each (36 total)', () => {
    expect(TRACK_LIST).toHaveLength(6);
    expect(ALL_CURRICULA).toHaveLength(6);
    expect(ALL_WORLDS).toHaveLength(36);

    for (const curr of ALL_CURRICULA) {
      expect(curr.worlds).toHaveLength(6);
      expect(curr.crises.length).toBeGreaterThanOrEqual(6);
      expect(curr.starterSamples.length).toBeGreaterThanOrEqual(4);

      const tiers = new Set(curr.worlds.map((w) => w.tier));
      expect(tiers).toEqual(new Set([1, 2, 3]));
    }
  });

  it('ensures unique world IDs, mission IDs, boss IDs, and valid 3-shield bosses', () => {
    const worldIds = new Set<string>();
    const missionIds = new Set<string>();
    const bossIds = new Set<string>();

    for (const w of ALL_WORLDS) {
      expect(worldIds.has(w.id)).toBe(false);
      worldIds.add(w.id);

      expect(w.simulatorSteps.length).toBeGreaterThanOrEqual(3);
      expect(w.missions.length).toBeGreaterThanOrEqual(1);
      expect(w.recallCards.length).toBeGreaterThanOrEqual(1);
      expect(w.codex.length).toBeGreaterThanOrEqual(1);

      const tools = getToolsForWorld(w.id);
      expect(tools.length, `World ${w.id} missing earnable tools`).toBeGreaterThanOrEqual(1);
      for (const tool of tools) {
        expect(tool.unlockStepIndex).toBeGreaterThanOrEqual(0);
        expect(tool.unlockStepIndex).toBeLessThan(w.simulatorSteps.length);
      }

      expect(bossIds.has(w.boss.id)).toBe(false);
      bossIds.add(w.boss.id);
      expect(w.boss.shields).toHaveLength(3);

      for (const sh of w.boss.shields) {
        expect(sh.options.length).toBeGreaterThanOrEqual(4);
        expect(sh.correctIndex).toBeGreaterThanOrEqual(0);
        expect(sh.correctIndex).toBeLessThan(sh.options.length);
      }

      for (const m of w.missions) {
        expect(missionIds.has(m.id)).toBe(false);
        missionIds.add(m.id);
        expect(m.xp).toBeGreaterThan(0);
      }
    }
  });

  it('resolves clean relative multi-page URLs from hub and nested track pages', () => {
    expect(getTrackUrl('sql')).toBe('./sql/');
    expect(getTrackUrl('redis', 'sql')).toBe('../redis/');
    expect(getTrackUrl('sql', 'sql')).toBe('./');
    expect(getHubUrl()).toBe('./');
    expect(getHubUrl('mongodb')).toBe('../');
    expect(resolveArtUrl('realm-sql.jpg', false)).toBe('./art/realm-sql.jpg');
    expect(resolveArtUrl('realm-sql.jpg', true)).toBe('../art/realm-sql.jpg');

    for (const t of TRACK_LIST) {
      const story = REALM_STORIES[t.id];
      expect(story.openingBeats.length).toBeGreaterThanOrEqual(2);
      expect(story.bossBanter.intro.length).toBeGreaterThan(10);
      expect(story.bossBanter.onCrack.length).toBeGreaterThan(10);
      expect(story.bossBanter.onDefeat.length).toBeGreaterThan(10);
    }
  });

  it('supports SM-2 spaced repetition and checksummed DBG1 snapshot roundtrip + smart merge', () => {
    const now = Date.now();
    const card = createInitialCardState('rc-sql-1a', 'sql', 'sql-foundations', now);
    const r1 = applySm2Review(card, 4, now);
    expect(r1.repetitions).toBe(1);
    expect(r1.intervalDays).toBe(1);

    const r2 = applySm2Review(r1, 5, now);
    expect(r2.repetitions).toBe(2);
    expect(r2.intervalDays).toBe(7);

    const s1 = createInitialPlayerState();
    s1.xp = 420;
    s1.earnedTools = [WORLD_TOOLS[0].id];
    s1.worlds['sql-foundations'] = {
      simulatorCompleted: true,
      completedMissionIds: ['sql-w1-m1'],
      bossDefeated: false,
    };

    const code = encodeSyncCode(s1);
    expect(code.startsWith('DBG1:')).toBe(true);
    const parsed = parseSnapshotInput(code);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.envelope.state.xp).toBe(420);
      expect(parsed.envelope.state.earnedTools).toContain(WORLD_TOOLS[0].id);
    }

    const s2 = createInitialPlayerState();
    s2.xp = 600;
    s2.earnedTools = [WORLD_TOOLS[1].id];
    s2.worlds['sql-foundations'] = {
      simulatorCompleted: false,
      completedMissionIds: ['sql-w1-m2'],
      bossDefeated: true,
    };
    const merged = smartMergeStates(s1, s2);
    expect(merged.xp).toBe(600);
    expect(merged.earnedTools).toEqual(expect.arrayContaining([WORLD_TOOLS[0].id, WORLD_TOOLS[1].id]));
    expect(merged.worlds['sql-foundations'].simulatorCompleted).toBe(true);
    expect(merged.worlds['sql-foundations'].bossDefeated).toBe(true);
    expect(merged.worlds['sql-foundations'].completedMissionIds).toEqual(
      expect.arrayContaining(['sql-w1-m1', 'sql-w1-m2'])
    );
  });
});
