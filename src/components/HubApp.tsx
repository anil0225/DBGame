import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Brain,
  Check,
  Copy,
  Cpu,
  Database,
  Layers,
  Shield,
  Sparkles,
  Terminal,
  Trophy,
} from 'lucide-react';
import { ALL_CURRICULA, ALL_RECALL_CARDS } from '../data';
import { REALM_STORIES, resolveArtUrl } from '../data/storyCampaign';
import { getShareableTrackPath, getTrackUrl } from '../engine/routes';
import { sfx } from '../engine/sfx';
import { Engine3DStage } from '../scene/Engine3DStage';
import { GameProvider, getPlayerLevel, useGame } from '../store/useGameStore';
import { TrackId } from '../types/game';
import { RecallModal } from './RecallModal';
import { SnapshotModal } from './SnapshotModal';
import { TopBar } from './TopBar';

const HubShell: React.FC = () => {
  const { state, effectiveNow } = useGame();
  const [showSnapshot, setShowSnapshot] = useState(false);
  const [showRecall, setShowRecall] = useState(false);
  const [copiedId, setCopiedId] = useState<TrackId | null>(null);

  const lvl = getPlayerLevel(state.xp);

  const dueRecallCount = useMemo(
    () =>
      ALL_RECALL_CARDS.filter((c) => {
        const rev = state.reviews[c.id];
        return !rev || effectiveNow >= rev.nextReviewAt;
      }).length,
    [state.reviews, effectiveNow]
  );

  const totalWorlds = ALL_CURRICULA.reduce((s, c) => s + c.worlds.length, 0);
  const masteredWorlds = ALL_CURRICULA.reduce(
    (s, c) => s + c.worlds.filter((w) => state.worlds[w.id]?.bossDefeated).length,
    0
  );

  const handleCopyLink = (e: React.MouseEvent, id: TrackId) => {
    e.preventDefault();
    e.stopPropagation();
    const url = getShareableTrackPath(id);
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedId(id);
    sfx.click();
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  return (
    <div className="min-h-screen db-grid-bg text-slate-100 flex flex-col">
      <TopBar
        dueRecallCount={dueRecallCount}
        onOpenRecall={() => setShowRecall(true)}
        onOpenSnapshot={() => setShowSnapshot(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-5 py-8 space-y-10">
        {/* Hero Portal */}
        <section className="glass-panel-accent rounded-3xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-xs font-mono text-cyan-200">
              <Database className="w-3.5 h-3.5" />
              6 Databases · 36 Mastery Worlds · 6 Live In-Browser Sandboxes
            </div>

            <h1 className="text-3xl sm:text-5xl font-display font-bold tracking-tight text-white leading-[1.1]">
              Master Every Database Engine{' '}
              <span className="bg-gradient-to-r from-cyan-400 via-violet-400 to-emerald-400 bg-clip-text text-transparent">
                From Basics to Internals
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              Step into the boots of <strong className="text-white">Kael, the Data Sovereign</strong> alongside your AI familiar{' '}
              <strong className="text-amber-300">Schema-7</strong>. Six primordial Data Citadels are under siege by the Entropy Cascade—reclaim every database from foundational syntax to storage-engine internals, with{' '}
              <strong className="text-cyan-300">dedicated landing pages, bespoke 3D Boss Arenas, and real in-browser sandboxes</strong>.
            </p>

            {/* Hero & Companion Cast Strip */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-slate-900/90 border border-slate-700/80">
                <img
                  src={resolveArtUrl('hero-architect.jpg', false)}
                  alt="Kael, the Data Sovereign"
                  className="w-11 h-11 rounded-xl object-cover border border-cyan-400/70"
                />
                <div>
                  <div className="text-xs font-bold text-white">Kael · Data Sovereign</div>
                  <div className="text-[10px] font-mono text-cyan-300">Playable 3D Hero</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-slate-900/90 border border-slate-700/80">
                <img
                  src={resolveArtUrl('companion-schema.jpg', false)}
                  alt="Schema-7 AI Familiar"
                  className="w-11 h-11 rounded-xl object-cover border border-amber-400/70"
                />
                <div>
                  <div className="text-xs font-bold text-white">Schema-7 · AI Familiar</div>
                  <div className="text-[10px] font-mono text-amber-300">Live 3D Tactical Drone</div>
                </div>
              </div>
            </div>

            {/* Unified Global Progress Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3">
                <div className="text-[10px] font-mono uppercase text-slate-400">Architect Rank</div>
                <div className="text-sm font-bold text-cyan-300 mt-0.5">Lv.{lvl.level}</div>
                <div className="text-[11px] text-slate-400 truncate">{lvl.title}</div>
              </div>
              <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3">
                <div className="text-[10px] font-mono uppercase text-slate-400">Total XP</div>
                <div className="text-sm font-bold text-amber-300 mt-0.5 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  {state.xp}
                </div>
                <div className="text-[11px] text-slate-400">Shared across all 6 DBs</div>
              </div>
              <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3">
                <div className="text-[10px] font-mono uppercase text-slate-400">Bosses Cleared</div>
                <div className="text-sm font-bold text-emerald-300 mt-0.5 flex items-center gap-1">
                  <Trophy className="w-3.5 h-3.5" />
                  {masteredWorlds} / {totalWorlds}
                </div>
                <div className="text-[11px] text-slate-400">Worlds mastered</div>
              </div>
              <button
                type="button"
                onClick={() => setShowRecall(true)}
                className="rounded-2xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-400/35 p-3 text-left transition-colors"
              >
                <div className="text-[10px] font-mono uppercase text-amber-300">Global Recall</div>
                <div className="text-sm font-bold text-white mt-0.5 flex items-center gap-1">
                  <Brain className="w-3.5 h-3.5 text-amber-300" />
                  {dueRecallCount} due
                </div>
                <div className="text-[11px] text-amber-200/80">SM-2 review deck</div>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <Engine3DStage
              archetype="hash-ring"
              accentColor="#22d3ee"
              stepIndex={0}
              quality={state.settings.quality3D}
              heightClass="h-64 sm:h-72"
              caption="Multi-Database Architecture Hub · Drag to orbit"
            />
          </div>
        </section>

        {/* Dedicated Landing Page Cards for All 6 Databases */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-2xl font-display font-bold text-white">
                Choose Your Database Realm
              </h2>
              <p className="text-xs sm:text-sm text-slate-400">
                Every realm opens at its own dedicated URL (<code className="font-mono text-cyan-300">/sql/</code>,{' '}
                <code className="font-mono text-rose-300">/redis/</code>,{' '}
                <code className="font-mono text-emerald-300">/mongodb/</code>,{' '}
                <code className="font-mono text-amber-300">/nosql/</code>,{' '}
                <code className="font-mono text-violet-300">/graph/</code>,{' '}
                <code className="font-mono text-sky-300">/search/</code>) so you can bookmark or share each database independently.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {ALL_CURRICULA.map((curr) => {
              const { meta, worlds } = curr;
              const bossesDone = worlds.filter((w) => state.worlds[w.id]?.bossDefeated).length;
              const totalM = worlds.reduce((s, w) => s + w.missions.length, 0);
              const doneM = worlds.reduce(
                (s, w) => s + (state.worlds[w.id]?.completedMissionIds.length || 0),
                0
              );
              const pct = Math.round(((bossesDone + doneM) / Math.max(1, worlds.length + totalM)) * 100);
              const href = getTrackUrl(meta.id);
              const story = REALM_STORIES[meta.id];
              const bannerSrc = resolveArtUrl(story.bannerArtFile, false);

              return (
                <a
                  key={meta.id}
                  href={href}
                  className="glass-panel rounded-3xl flex flex-col justify-between border border-slate-800 hover:border-slate-500 transition-all hover:-translate-y-1 group relative overflow-hidden"
                >
                  {/* Bespoke AAA Realm Environment Banner */}
                  <div className="relative h-36 w-full overflow-hidden bg-slate-950">
                    <img
                      src={bannerSrc}
                      alt={story.citadelName}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0b1122] via-[#0b1122]/35 to-transparent" />
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold border backdrop-blur-md bg-slate-950/75 ${meta.theme.badgeClass}`}>
                        {meta.category}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleCopyLink(e, meta.id)}
                        className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-950/85 border border-slate-700 hover:border-cyan-400/60 text-[10px] font-mono text-slate-200 z-10 backdrop-blur-md"
                        title={`Copy direct link for ${meta.name}`}
                      >
                        {copiedId === meta.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />/{meta.slug}/
                          </>
                        )}
                      </button>
                    </div>
                    <div className="absolute bottom-2.5 left-4 right-4">
                      <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300 drop-shadow">
                        {story.chapterBadge}
                      </div>
                    </div>
                  </div>

                  <div className="p-5 pt-3 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div>
                      <h3 className="text-xl font-display font-bold text-white group-hover:text-cyan-200 transition-colors flex items-center justify-between">
                        <span>{meta.name}</span>
                        <ArrowUpRight className="w-5 h-5 text-slate-400 group-hover:text-white transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">{story.chapterTitle}</p>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{meta.description}</p>

                    <div className="flex flex-wrap gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] font-mono text-slate-300 flex items-center gap-1">
                        <Terminal className="w-3 h-3" style={{ color: meta.theme.accentHex }} />
                        {meta.sandboxBadge}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] font-mono text-slate-300 flex items-center gap-1">
                        <Shield className="w-3 h-3 text-rose-400" />
                        {worlds.length} 3D Bosses
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] font-mono text-slate-300 flex items-center gap-1">
                        <Cpu className="w-3 h-3 text-indigo-400" />
                        Bloom 3D Sims
                      </span>
                    </div>
                  </div>

                  {/* Progress & CTA */}
                  <div className="space-y-2.5 pt-3 border-t border-slate-800/80">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-slate-400">
                        {bossesDone}/{worlds.length} Bosses · {doneM}/{totalM} Missions
                      </span>
                      <span className="font-bold text-white">{pct}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: meta.theme.accentHex }}
                      />
                    </div>
                    <div
                      className="w-full py-2 rounded-xl text-center text-xs font-bold text-slate-950 transition-opacity group-hover:opacity-95"
                      style={{ backgroundColor: meta.theme.accentHex }}
                    >
                      Open {meta.shortName} Landing Page →
                    </div>
                  </div>
                  </div>
                </a>
              );
            })}
          </div>
        </section>

        {/* Quick Polyglot Comparison Guide */}
        <section className="glass-panel rounded-3xl p-5 sm:p-7 space-y-4">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg sm:text-xl font-display font-bold text-white">
              When to Pick Which Database (Quick Polyglot Compass)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800 font-mono">
                <tr>
                  <th className="py-2 pr-4">Realm</th>
                  <th className="py-2 pr-4">Core Superpower</th>
                  <th className="py-2 pr-4">Storage / Engine</th>
                  <th className="py-2 pr-4">Direct Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-slate-300">
                <tr>
                  <td className="py-2.5 pr-4 font-bold text-cyan-300">SQL / Postgres</td>
                  <td className="py-2.5 pr-4">ACID transactions, complex JOINs, window analytics, strict integrity</td>
                  <td className="py-2.5 pr-4 font-mono text-[11px]">B-Tree + MVCC + WAL</td>
                  <td className="py-2.5"><a href={getTrackUrl('sql')} className="font-mono text-cyan-400 hover:underline">/sql/</a></td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-bold text-rose-300">Redis</td>
                  <td className="py-2.5 pr-4">Sub-ms caching, rate limits, leaderboards, locks, lightweight Streams</td>
                  <td className="py-2.5 pr-4 font-mono text-[11px]">In-Memory Dict + Skiplist + AOF</td>
                  <td className="py-2.5"><a href={getTrackUrl('redis')} className="font-mono text-rose-400 hover:underline">/redis/</a></td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-bold text-emerald-300">MongoDB</td>
                  <td className="py-2.5 pr-4">Flexible nested aggregates, catalogs, CMS, real-time aggregation pipelines</td>
                  <td className="py-2.5 pr-4 font-mono text-[11px]">WiredTiger B-Tree + BSON</td>
                  <td className="py-2.5"><a href={getTrackUrl('mongodb')} className="font-mono text-emerald-400 hover:underline">/mongodb/</a></td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-bold text-amber-300">DynamoDB / Cassandra</td>
                  <td className="py-2.5 pr-4">Predictable &lt;5ms scale to petabytes, massive sequential write ingest</td>
                  <td className="py-2.5 pr-4 font-mono text-[11px]">Consistent Hash Ring + LSM-Tree</td>
                  <td className="py-2.5"><a href={getTrackUrl('nosql')} className="font-mono text-amber-400 hover:underline">/nosql/</a></td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-bold text-violet-300">Neo4j / Graph</td>
                  <td className="py-2.5 pr-4">Deep multi-hop traversals, fraud rings, recommendations, GraphRAG</td>
                  <td className="py-2.5 pr-4 font-mono text-[11px]">Index-Free Adjacency Pointers</td>
                  <td className="py-2.5"><a href={getTrackUrl('graph')} className="font-mono text-violet-400 hover:underline">/graph/</a></td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 font-bold text-sky-300">Search & Vector</td>
                  <td className="py-2.5 pr-4">Full-text BM25 relevance, semantic vector similarity & Hybrid RAG</td>
                  <td className="py-2.5 pr-4 font-mono text-[11px]">Inverted Index + HNSW Graphs</td>
                  <td className="py-2.5"><a href={getTrackUrl('search')} className="font-mono text-sky-400 hover:underline">/search/</a></td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 bg-slate-950/75 py-5 px-4 text-center text-xs text-slate-500">
        DBGame — Multi-Database Mastery Arcade · 100% Static for GitHub Pages · Local-First Progress Sync
      </footer>

      <RecallModal
        open={showRecall}
        cards={ALL_RECALL_CARDS}
        title="All 6 Databases"
        onClose={() => setShowRecall(false)}
      />
      <SnapshotModal open={showSnapshot} onClose={() => setShowSnapshot(false)} />
    </div>
  );
};

export const HubApp: React.FC = () => (
  <GameProvider>
    <HubShell />
  </GameProvider>
);
