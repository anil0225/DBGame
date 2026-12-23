import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Play,
  Shield,
  Siren,
  Sparkles,
  Terminal,
  Trophy,
  Wrench,
} from 'lucide-react';
import { REALM_STORIES, resolveArtUrl } from '../data/storyCampaign';
import { TIER_LABELS } from '../data/tracksMeta';
import { getToolsForTrack, getToolsForWorld } from '../data/worldTools';
import { getShareableTrackPath } from '../engine/routes';
import { sfx } from '../engine/sfx';
import { Engine3DStage } from '../scene/Engine3DStage';
import { useGame } from '../store/useGameStore';
import { Tier, TrackCurriculum } from '../types/game';

interface TrackLandingHeroProps {
  curriculum: TrackCurriculum;
  onSelectWorld: (worldId: string, tab?: 'visualize' | 'missions' | 'sandbox' | 'boss') => void;
  onOpenSandbox: () => void;
  onOpenCrisis: () => void;
  onOpenStory: () => void;
  onOpenArsenal: () => void;
}

export const TrackLandingHero: React.FC<TrackLandingHeroProps> = ({
  curriculum,
  onSelectWorld,
  onOpenSandbox,
  onOpenCrisis,
  onOpenStory,
  onOpenArsenal,
}) => {
  const { state } = useGame();
  const { meta, worlds } = curriculum;
  const story = REALM_STORIES[meta.id];
  const [copiedLink, setCopiedLink] = useState(false);

  const trackTools = getToolsForTrack(meta.id);
  const earnedTrackToolCount = trackTools.filter((t) => state.earnedTools.includes(t.id)).length;

  const bannerUrl = resolveArtUrl(story.bannerArtFile, true);
  const heroUrl = resolveArtUrl('hero-architect.jpg', true);
  const droneUrl = resolveArtUrl('companion-schema.jpg', true);

  const bossesCleared = worlds.filter((w) => state.worlds[w.id]?.bossDefeated).length;
  const totalMissions = worlds.reduce((acc, w) => acc + w.missions.length, 0);
  const completedMissions = worlds.reduce(
    (acc, w) => acc + (state.worlds[w.id]?.completedMissionIds.length || 0),
    0
  );
  const progressPct = Math.round(
    ((bossesCleared + completedMissions) / Math.max(1, worlds.length + totalMissions)) * 100
  );

  const nextUnmasteredWorld =
    worlds.find((w) => !state.worlds[w.id]?.bossDefeated) || worlds[0];

  const handleCopyDirectLink = () => {
    const shareUrl = getShareableTrackPath(meta.id);
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopiedLink(true);
    sfx.click();
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 py-6 space-y-8">
      {/* Dedicated Per-DB Cinematic Hero with Bespoke Environment Backdrop + Live 3D Characters */}
      <section className="relative rounded-3xl overflow-hidden border border-slate-700/80 shadow-2xl">
        {/* Atmospheric AAA Concept Art Backdrop */}
        <img
          src={bannerUrl}
          alt={story.citadelName}
          className="absolute inset-0 w-full h-full object-cover opacity-35 scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#060914] via-[#060914]/90 to-[#060914]/65" />

        <div className="relative p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2.5 py-1 rounded-full text-xs font-mono font-semibold border ${meta.theme.badgeClass}`}>
                {story.chapterBadge}
              </span>
              <span className="px-2.5 py-1 rounded-full text-xs font-mono bg-slate-950/85 border border-slate-700 text-slate-200">
                {meta.sandboxBadge}
              </span>
              <button
                type="button"
                onClick={handleCopyDirectLink}
                className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono bg-slate-950/85 border border-slate-700 hover:border-cyan-400/60 text-slate-200 transition-colors"
                title="Copy dedicated landing page link for this database"
              >
                {copiedLink ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                {copiedLink ? 'Link Copied!' : `/${meta.slug}/`}
              </button>
            </div>

            <div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold tracking-tight text-white leading-tight drop-shadow">
                {meta.name}
              </h1>
              <p className="text-xs sm:text-sm font-mono text-amber-300 mt-1">
                {story.chapterTitle} — {story.crisisThreat}
              </p>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed max-w-2xl">
              {meta.description}
            </p>

            {/* Narrative Character Briefing Strip */}
            <div className="rounded-2xl bg-slate-950/75 border border-slate-700/80 backdrop-blur-md p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex -space-x-2 shrink-0">
                  <img
                    src={heroUrl}
                    alt="Kael"
                    className="w-10 h-10 rounded-xl object-cover border-2 border-cyan-400 shadow"
                  />
                  <img
                    src={droneUrl}
                    alt="Schema-7"
                    className="w-10 h-10 rounded-xl object-cover border-2 border-amber-400 shadow"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-amber-300">
                    Schema-7 · Live Tactical Guide
                  </div>
                  <p className="text-xs text-slate-200 line-clamp-2">{story.companionQuip}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  onOpenStory();
                }}
                className="px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-amber-200 text-xs font-bold flex items-center gap-1.5 shrink-0"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Story
              </button>
            </div>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  onSelectWorld(nextUnmasteredWorld.id, 'visualize');
                }}
                className="px-5 py-3 rounded-xl text-slate-950 font-bold text-sm flex items-center gap-2 transition-transform active:scale-95 shadow-lg"
                style={{ backgroundColor: meta.theme.accentHex }}
              >
                <Play className="w-4 h-4 fill-current" />
                {progressPct > 0 ? `Continue: World ${nextUnmasteredWorld.order}` : 'Start Mastery Campaign'}
              </button>

              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  onOpenSandbox();
                }}
                className="px-4 py-3 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-white font-semibold text-sm flex items-center gap-2"
              >
                <Terminal className="w-4 h-4" style={{ color: meta.theme.accentHex }} />
                Open Live Sandbox
              </button>

              <button
                type="button"
                onClick={() => {
                  sfx.click();
                  onOpenCrisis();
                }}
                className="px-4 py-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 font-semibold text-sm flex items-center gap-2"
              >
                <Siren className="w-4 h-4" />
                60s Crisis Blitz
              </button>
            </div>

            {/* Mastery Progress Strip */}
            <div className="pt-1 max-w-md space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-medium">Realm Mastery Progress</span>
                <span className="font-mono font-bold text-white">
                  {progressPct}% · {bossesCleared}/{worlds.length} Bosses Defeated
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-950/90 border border-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${progressPct}%`,
                    backgroundColor: meta.theme.accentHex,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Right: Live 3D Engine Diorama with Kael + Schema-7 */}
          <div className="lg:col-span-5">
            <Engine3DStage
              archetype={worlds[0].archetype3D}
              accentColor={meta.theme.accentHex}
              stepIndex={1}
              quality={state.settings.quality3D}
              heightClass="h-64 sm:h-80"
              caption={`${meta.shortName} 3D Engine · Kael & Schema-7`}
            />
          </div>
        </div>
      </section>

      {/* 3-Step Beginner "Learn -> Earn Tools -> Wield" Guide Banner */}
      <section className="glass-panel rounded-2xl p-4 sm:p-5 border border-amber-400/25 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 w-full">
          <div className="rounded-xl bg-slate-900/85 border border-slate-800 p-3 flex items-start gap-2.5">
            <span className="w-6 h-6 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 text-xs font-mono font-bold flex items-center justify-center shrink-0">
              1
            </span>
            <div>
              <div className="text-xs font-bold text-white">Learn in 3D Visual Lab</div>
              <p className="text-[11px] text-slate-400">
                Step through animated internals with Schema-7 — zero prior experience required.
              </p>
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/85 border border-amber-400/30 p-3 flex items-start gap-2.5">
            <span className="w-6 h-6 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-mono font-bold flex items-center justify-center shrink-0">
              2
            </span>
            <div>
              <div className="text-xs font-bold text-amber-200">Earn & Forge DB Tools</div>
              <p className="text-[11px] text-slate-400">
                Every concept forges a real Tool ({earnedTrackToolCount}/{trackTools.length} forged) into your Toolbelt.
              </p>
            </div>
          </div>
          <div className="rounded-xl bg-slate-900/85 border border-emerald-400/25 p-3 flex items-start gap-2.5">
            <span className="w-6 h-6 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-mono font-bold flex items-center justify-center shrink-0">
              3
            </span>
            <div>
              <div className="text-xs font-bold text-emerald-200">Wield in Questions & Bosses</div>
              <p className="text-[11px] text-slate-400">
                Click earned tools to recall patterns, inject queries, and counter 3D Boss Shields!
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            sfx.click();
            onOpenArsenal();
          }}
          className="px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 text-amber-200 text-xs font-bold flex items-center gap-2 shrink-0"
        >
          <Wrench className="w-4 h-4" />
          View Toolbelt ({earnedTrackToolCount}/{trackTools.length})
        </button>
      </section>

      {/* Basics -> Advanced Mastery Tiered Roadmap */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-display font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5" style={{ color: meta.theme.accentHex }} />
              Basics to Advanced Mastery Campaign
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              All 6 Worlds are open to explore — follow Tier 1 → Tier 3 or jump straight into any 3D Lab, Live Sandbox, or 3D Boss Duel.
            </p>
          </div>
        </div>

        {([1, 2, 3] as Tier[]).map((tier) => {
          const tierWorlds = worlds.filter((w) => w.tier === tier);
          return (
            <div key={tier} className="space-y-3">
              <div className="flex items-center gap-3">
                <span className={`px-3 py-1 rounded-full text-xs font-mono font-bold border ${TIER_LABELS[tier].badge}`}>
                  {TIER_LABELS[tier].name}
                </span>
                <span className="text-xs text-slate-400">{TIER_LABELS[tier].subtitle}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {tierWorlds.map((w) => {
                  const prog = state.worlds[w.id];
                  const doneMissions = prog?.completedMissionIds.length || 0;
                  const bossDone = Boolean(prog?.bossDefeated);
                  const wTools = getToolsForWorld(w.id);
                  const earnedWTools = wTools.filter((t) => state.earnedTools.includes(t.id)).length;

                  return (
                    <div
                      key={w.id}
                      className="glass-panel rounded-2xl p-4 sm:p-5 hover:border-slate-500/80 transition-all flex flex-col justify-between gap-4 group"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-7 h-7 rounded-xl text-xs font-mono font-bold flex items-center justify-center text-slate-950 shrink-0"
                              style={{ backgroundColor: w.accentColor }}
                            >
                              {w.order}
                            </span>
                            <div>
                              <h3 className="text-base font-display font-bold text-white group-hover:text-cyan-200 transition-colors">
                                {w.name}
                              </h3>
                              <p className="text-[11px] text-slate-400">{w.subtitle}</p>
                            </div>
                          </div>
                          {bossDone && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 flex items-center gap-1 shrink-0">
                              <Trophy className="w-3 h-3" />
                              Mastered
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed">{w.summary}</p>

                        <div className="flex flex-wrap gap-2 text-[11px] font-mono">
                          <span className={`px-2 py-0.5 rounded-md border ${earnedWTools >= wTools.length ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' : 'bg-amber-500/10 border-amber-400/35 text-amber-200'}`}>
                            {earnedWTools >= wTools.length ? '✓ ' : '⚒ '}Tools {earnedWTools}/{wTools.length}
                          </span>
                          <span className={`px-2 py-0.5 rounded-md border ${doneMissions >= w.missions.length ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' : 'bg-slate-900 border-slate-800 text-slate-400'}`}>
                            Missions {doneMissions}/{w.missions.length}
                          </span>
                          <span className={`px-2 py-0.5 rounded-md border ${bossDone ? 'bg-amber-500/15 border-amber-400/40 text-amber-300' : 'bg-slate-900 border-slate-800 text-rose-300'}`}>
                            3D Boss: {w.boss.name}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-800/80">
                        <button
                          type="button"
                          onClick={() => {
                            sfx.click();
                            onSelectWorld(w.id, 'visualize');
                          }}
                          className="flex-1 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white flex items-center justify-center gap-1.5"
                        >
                          <Cpu className="w-3.5 h-3.5" style={{ color: w.accentColor }} />
                          Enter World
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sfx.click();
                            onSelectWorld(w.id, 'sandbox');
                          }}
                          className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1"
                        >
                          <Terminal className="w-3.5 h-3.5" />
                          Lab
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sfx.click();
                            onSelectWorld(w.id, 'boss');
                          }}
                          className="px-3 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-xs font-semibold text-rose-200 flex items-center gap-1"
                        >
                          {bossDone ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Shield className="w-3.5 h-3.5" />}
                          Duel Boss
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};
