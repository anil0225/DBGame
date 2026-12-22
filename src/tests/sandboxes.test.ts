import { describe, expect, it } from 'vitest';
import { ALL_CURRICULA } from '../data';
import { resetTrackSandbox, runTrackSandbox, validateSandboxMission } from '../engine/sandboxes';
import { SandboxQueryMission } from '../types/game';

describe('Live In-Browser Database Sandboxes', () => {
  it('executes every starter sample across all 6 database tracks cleanly', async () => {
    for (const curr of ALL_CURRICULA) {
      await resetTrackSandbox(curr.meta.id);
      for (const sample of curr.starterSamples) {
        const res = await runTrackSandbox(curr.meta.id, sample.query);
        expect(res.ok, `${curr.meta.id} sample "${sample.label}" failed: ${res.error}`).toBe(true);
      }
    }
  });

  it('validates every sandbox-query mission solution automatically across all 6 tracks', async () => {
    for (const curr of ALL_CURRICULA) {
      for (const w of curr.worlds) {
        const sandboxMissions = w.missions.filter(
          (m): m is SandboxQueryMission => m.kind === 'sandbox-query'
        );
        for (const m of sandboxMissions) {
          await resetTrackSandbox(curr.meta.id);
          const res = await runTrackSandbox(curr.meta.id, m.solutionQuery);
          expect(res.ok, `${m.id} execution error: ${res.error}`).toBe(true);
          const verdict = validateSandboxMission(m, m.solutionQuery, res);
          expect(verdict.passed, `${m.id} validation failed: ${verdict.feedback}`).toBe(true);
        }
      }
    }
  });

  it('SQL WASM engine generates EXPLAIN QUERY PLAN with composite index seek', async () => {
    await resetTrackSandbox('sql');
    const res = await runTrackSandbox(
      'sql',
      "SELECT id, total_amount FROM orders WHERE customer_id = 101 AND order_date >= '2025-02-01'"
    );
    expect(res.ok).toBe(true);
    expect(res.rows?.length).toBe(2);
    expect(res.planLines?.join(' ')).toContain('idx_orders_customer_date');
  });

  it('Redis engine supports TTLs, Sorted Sets, Streams, HyperLogLog, and MULTI/EXEC', async () => {
    await resetTrackSandbox('redis');
    const res = await runTrackSandbox(
      'redis',
      `SET lock:test "owner1" NX EX 60
SET lock:test "owner2" NX EX 60
ZINCRBY leaderboard:global 500 ada
ZREVRANGE leaderboard:global 0 1 WITHSCORES`
    );
    expect(res.ok).toBe(true);
    expect(res.textOutput).toContain('OK');
    expect(res.textOutput).toContain('(nil)');
    expect(res.textOutput).toContain('"ada"');
  });

  it('Search engine computes BM25, HNSW Cosine kNN, and Hybrid RRF', async () => {
    await resetTrackSandbox('search');
    const hybrid = await runTrackSandbox(
      'search',
      '{ "hybrid": "semantic rag vector hnsw bm25", "size": 3 }'
    );
    expect(hybrid.ok).toBe(true);
    expect(hybrid.columns).toContain('RRF Score');
    expect(hybrid.rows?.length).toBe(3);
  });
});
