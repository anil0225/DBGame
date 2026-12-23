import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Lock,
  Pause,
  Play,
  Shield,
  SkipBack,
  SkipForward,
  Sparkles,
  Target,
  Terminal,
  Wrench,
} from 'lucide-react';
import { resolveArtUrl } from '../data/storyCampaign';
import { TIER_LABELS } from '../data/tracksMeta';
import { getToolsForWorld } from '../data/worldTools';
import { sfx } from '../engine/sfx';
import { Engine3DStage } from '../scene/Engine3DStage';
import { useGame } from '../store/useGameStore';
import { TrackCurriculum, WorldDefinition } from '../types/game';
import { BossArena } from './BossArena';
import { CodeBlock } from './CodeBlock';
import { MissionRunner } from './MissionRunner';
import { SandboxPanel } from './SandboxPanel';
import { renderToolIcon, ToolbeltBar } from './ToolbeltBar';

interface WorldWorkspaceProps {
  curriculum: TrackCurriculum;
  world: WorldDefinition;
  initialTab?: 'visualize' | 'missions' | 'sandbox' | 'boss';
  onBack: () => void;
  onSelectWorld: (worldId: string) => void;
}

type WorkspaceTab = 'visualize' | 'missions' | 'sandbox' | 'boss';

export const WorldWorkspace: React.FC<WorldWorkspaceProps> = ({
  curriculum,
  world,
  initialTab = 'visualize',
  onBack,
  onSelectWorld,
}) => {
  const { state, dispatch } = useGame();
  const [tab, setTab] = useState<WorkspaceTab>(initialTab);
  const [stepIdx, setStepIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [missionIdx, setMissionIdx] = useState(0);
  const [newlyForgedToast, setNewlyForgedToast] = useState<string | null>(null);
  const [injectedSnippet, setInjectedSnippet] = useState<{ text: string; seq: number } | null>(null);

  const worldTools = useMemo(() => getToolsForWorld(world.id), [world.id]);
  const progress = state.worlds[world.id];
  const completedMissions = progress?.completedMissionIds || [];
  const bossDefeated = Boolean(progress?.bossDefeated);
  const nextWorld = curriculum.worlds.find((w) => w.order === world.order + 1);

  const earnedWorldTools = worldTools.filter((t) => state.earnedTools.includes(t.id));
  const allToolsForged = worldTools.length > 0 && earnedWorldTools.length >= worldTools.length;
  const challengesUnlocked = allToolsForged || Boolean(progress?.veteranBypass) || bossDefeated;

  useEffect(() => {
    setStepIdx(0);
    setMissionIdx(0);
    setAutoPlay(false);
    setTab(initialTab);
    setNewlyForgedToast(null);
  }, [world.id, initialTab]);

  useEffect(() => {
    if (!autoPlay || tab !== 'visualize') return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % world.simulatorSteps.length);
      sfx.step();
    }, 3400);
    return () => window.clearInterval(timer);
  }, [autoPlay, tab, world.simulatorSteps.length]);

  // Learn-to-Earn trigger: reaching a learning step in Step 1 forges its associated Tool!
  useEffect(() => {
    if (tab !== 'visualize') return;
    const toForge = worldTools.filter(
      (t) => t.unlockStepIndex <= stepIdx && !state.earnedTools.includes(t.id)
    );
    if (toForge.length > 0) {
      toForge.forEach((t) => {
        dispatch({ type: 'EARN_TOOL', toolId: t.id, xp: 30 });
      });
      sfx.success();
      setNewlyForgedToast(toForge.map((t) => t.name).join(' & '));
      const id = window.setTimeout(() => setNewlyForgedToast(null), 3200);
      return () => window.clearTimeout(id);
    }
  }, [tab, stepIdx, worldTools, state.earnedTools, dispatch]);

  useEffect(() => {
    if (
      tab === 'visualize' &&
      stepIdx === world.simulatorSteps.length - 1 &&
      !progress?.simulatorCompleted
    ) {
      dispatch({ type: 'COMPLETE_SIMULATOR', worldId: world.id });
    }
  }, [tab, stepIdx, world.simulatorSteps.length, world.id, progress?.simulatorCompleted, dispatch]);

  const activeStep = world.simulatorSteps[stepIdx] || world.simulatorSteps[0];
  const activeMission = world.missions[missionIdx] || world.missions[0];

  const toneBadge: Record<string, string> = {
    cyan: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-200',
    purple: 'border-purple-500/40 bg-purple-500/10 text-purple-200',
    emerald: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200',
    amber: 'border-amber-500/40 bg-amber-500/10 text-amber-200',
    rose: 'border-rose-500/40 bg-rose-500/10 text-rose-200',
  };

  const renderLearnFirstGate = (targetName: string) => (
    <div className="glass-panel-accent rounded-3xl p-6 sm:p-8 text-center space-y-5 max-w-2xl mx-auto">
      <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-400/45 flex items-center justify-center mx-auto">
        <Wrench className="w-7 h-7 text-amber-300" />
      </div>
      <div className="space-y-1.5">
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-amber-500/15 border border-amber-400/35 text-amber-300">
          Learn to Earn · Beginner Mastery Loop
        </span>
        <h2 className="text-xl sm:text-2xl font-display font-bold text-white">
          Forge Your Tools Before Entering {targetName}
        </h2>
        <p className="text-xs sm:text-sm text-slate-300 max-w-lg mx-auto leading-relaxed">
          Step through the interactive 3D Visual Lab first to learn this world’s core patterns and{' '}
          <strong className="text-amber-200">forge {worldTools.length} Database Tool{worldTools.length === 1 ? '' : 's'}</strong>.
          You’ll equip them directly in your Toolbelt to solve {targetName} with confidence!
        </p>
      </div>

      {/* Tools Waiting to be Forged */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
        {worldTools.map((tool) => {
          const isEarned = state.earnedTools.includes(tool.id);
          return (
            <div
              key={tool.id}
              className={`rounded-2xl border p-3 flex items-center gap-3 ${
                isEarned
                  ? 'bg-emerald-500/10 border-emerald-400/40'
                  : 'bg-slate-900/90 border-slate-700/80'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  isEarned ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-amber-300'
                }`}
              >
                {isEarned ? <CheckCircle2 className="w-4 h-4" /> : renderToolIcon(tool.icon, 'w-4 h-4')}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate">{tool.name}</div>
                <div className="text-[11px] text-slate-400 truncate">
                  {isEarned ? 'Forged & Equipped ✓' : `Unlock at Lab Step ${tool.unlockStepIndex + 1} (+30 XP)`}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
        <button
          type="button"
          onClick={() => {
            sfx.click();
            setTab('visualize');
          }}
          className="px-6 py-3 rounded-xl text-slate-950 font-bold text-sm flex items-center gap-2 shadow-lg transition-transform active:scale-95"
          style={{ backgroundColor: curriculum.meta.theme.accentHex }}
        >
          <Sparkles className="w-4 h-4" />
          Step 1: Learn & Forge Tools
          <ArrowRight className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => {
            sfx.click();
            dispatch({ type: 'ENABLE_VETERAN_BYPASS', worldId: world.id });
          }}
          className="px-4 py-2.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-xs text-slate-400 hover:text-slate-200"
        >
          I already know this — Veteran Skip
        </button>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-5 py-5 space-y-5">
      {/* World Header */}
      <div className="glass-panel-accent rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              sfx.click();
              onBack();
            }}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 shrink-0"
            title="Back to Realm Roadmap"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${TIER_LABELS[world.tier].badge}`}>
                {TIER_LABELS[world.tier].name}
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                World {world.order} of {curriculum.worlds.length}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/15 text-amber-300 border border-amber-400/35">
                Tools: {earnedWorldTools.length}/{worldTools.length} Forged
              </span>
            </div>
            <h1 className="text-lg sm:text-2xl font-display font-bold text-white mt-1">
              {world.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5">{world.summary}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => dispatch({ type: 'TOGGLE_QUALITY_3D' })}
            className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-[11px] font-mono text-slate-300 hover:border-slate-500"
          >
            3D: {state.settings.quality3D.toUpperCase()}
          </button>
          {nextWorld && (
            <button
              type="button"
              onClick={() => {
                sfx.click();
                onSelectWorld(nextWorld.id);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-cyan-300"
            >
              Next World
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 4-Stage Learn -> Earn -> Wield Tab Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          {
            id: 'visualize' as const,
            label: `1. Learn & Forge (${earnedWorldTools.length}/${worldTools.length})`,
            icon: Cpu,
            done: allToolsForged,
            locked: false,
          },
          {
            id: 'missions' as const,
            label: `2. Missions (${completedMissions.length}/${world.missions.length})`,
            icon: Target,
            done: completedMissions.length >= world.missions.length,
            locked: !challengesUnlocked,
          },
          {
            id: 'sandbox' as const,
            label: '3. Live Sandbox',
            icon: Terminal,
            done: false,
            locked: false,
          },
          {
            id: 'boss' as const,
            label: bossDefeated ? '4. Boss Cleared' : '4. 3D Boss Duel',
            icon: Shield,
            done: bossDefeated,
            locked: !challengesUnlocked,
          },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                sfx.click();
                setTab(item.id);
              }}
              className={`px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                active
                  ? 'bg-slate-800/95 border-cyan-400 text-white shadow-lg'
                  : item.locked
                    ? 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-amber-400/50'
                    : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
            >
              {item.locked ? (
                <Lock className="w-3.5 h-3.5 text-amber-400/80 shrink-0" />
              ) : (
                <Icon className="w-4 h-4 shrink-0" style={{ color: active ? curriculum.meta.theme.accentHex : undefined }} />
              )}
              <span className="truncate">{item.label}</span>
              {item.done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
            </button>
          );
        })}
      </div>

      {/* Tool Forged Toast Banner */}
      {newlyForgedToast && (
        <div className="rounded-2xl bg-gradient-to-r from-amber-500/20 via-emerald-500/15 to-cyan-500/20 border border-amber-400/60 px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-amber-100">
            <Sparkles className="w-5 h-5 text-amber-300 shrink-0 animate-spin" />
            <span>
              <strong className="text-amber-300">TOOL FORGED & EQUIPPED!</strong> You acquired{' '}
              <strong className="text-white">{newlyForgedToast}</strong> (+30 XP) — now ready to wield in Missions, Sandbox & Boss Combat!
            </span>
          </div>
          {allToolsForged && (
            <button
              type="button"
              onClick={() => {
                sfx.click();
                setTab('missions');
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-bold shrink-0"
            >
              Use in Missions →
            </button>
          )}
        </div>
      )}

      {/* TAB 1: LEARN & FORGE TOOLS (3D LAB) */}
      {tab === 'visualize' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 space-y-3">
            <Engine3DStage
              archetype={world.archetype3D}
              accentColor={world.accentColor}
              stepIndex={stepIdx}
              quality={state.settings.quality3D}
              heightClass="h-64 sm:h-80"
              heroPose={newlyForgedToast || stepIdx === world.simulatorSteps.length - 1 ? 'celebrate' : 'casting'}
              caption={`Step ${stepIdx + 1}/${world.simulatorSteps.length}: ${activeStep.title}`}
            />

            {/* Stepper Controls */}
            <div className="glass-panel rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setStepIdx((p) => Math.max(0, p - 1));
                    sfx.step();
                  }}
                  disabled={stepIdx === 0}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-200"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAutoPlay((v) => !v);
                    sfx.click();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-white flex items-center gap-1.5"
                >
                  {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                  {autoPlay ? 'Pause' : 'Auto-Step'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStepIdx((p) => Math.min(world.simulatorSteps.length - 1, p + 1));
                    sfx.step();
                  }}
                  disabled={stepIdx === world.simulatorSteps.length - 1}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-slate-950 disabled:opacity-35 flex items-center gap-1"
                  style={{ backgroundColor: curriculum.meta.theme.accentHex }}
                >
                  Next Lesson Step
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                {world.simulatorSteps.map((st, idx) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setStepIdx(idx);
                      sfx.step();
                    }}
                    className={`h-2 rounded-full transition-all ${
                      idx === stepIdx ? 'w-7 bg-cyan-400' : idx < stepIdx ? 'w-2.5 bg-emerald-400/70' : 'w-2 bg-slate-700 hover:bg-slate-500'
                    }`}
                    title={st.title}
                  />
                ))}
              </div>
            </div>

            {/* Forgeable World Tools Deck (Learn-to-Earn Progression!) */}
            <div className="glass-panel rounded-2xl p-4 space-y-3 border border-amber-400/25">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-amber-300" />
                  <h3 className="text-xs sm:text-sm font-bold text-white">
                    Learn-to-Earn Tool Forge ({earnedWorldTools.length}/{worldTools.length} Acquired)
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-amber-300">
                  Step through the 3D Lab to forge & equip!
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {worldTools.map((tool) => {
                  const isEarned = state.earnedTools.includes(tool.id);
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => {
                        setStepIdx(tool.unlockStepIndex);
                        sfx.step();
                      }}
                      className={`text-left rounded-xl border p-3 transition-all space-y-1.5 ${
                        isEarned
                          ? 'bg-emerald-500/10 border-emerald-400/45'
                          : 'bg-slate-900/90 border-slate-700/80 hover:border-amber-400/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={isEarned ? 'text-emerald-300' : 'text-amber-300'}>
                            {renderToolIcon(tool.icon, 'w-4 h-4')}
                          </span>
                          <span className="text-xs font-bold text-white truncate">{tool.name}</span>
                        </div>
                        {isEarned ? (
                          <span className="text-[10px] font-mono font-bold text-emerald-300 shrink-0">
                            Forged ✓
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono text-amber-300 shrink-0">
                            Step {tool.unlockStepIndex + 1} →
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        {isEarned ? tool.beginnerRule : `Reach Step ${tool.unlockStepIndex + 1} to unlock: ${tool.tagline}`}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3">
            {/* Live Schema-7 Companion Narrator */}
            <div className="glass-panel rounded-2xl p-4 space-y-3">
              <div className="flex items-center gap-3">
                <img
                  src={resolveArtUrl('companion-schema.jpg', true)}
                  alt="Schema-7"
                  className="w-11 h-11 rounded-xl object-cover border border-amber-400/60 shrink-0"
                />
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                    Lesson Step {stepIdx + 1} of {world.simulatorSteps.length} · Schema-7 Guide
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-white">{activeStep.title}</h2>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                {activeStep.narrative}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {activeStep.metrics.map((m) => (
                  <div
                    key={m.label}
                    className={`rounded-xl border px-3 py-2 ${toneBadge[m.tone || 'cyan']}`}
                  >
                    <div className="text-[10px] font-mono uppercase opacity-75">{m.label}</div>
                    <div className="text-xs font-bold mt-0.5">{m.value}</div>
                  </div>
                ))}
              </div>
            </div>

            <CodeBlock
              code={world.simulatorCode}
              activeLines={activeStep.activeLines}
              title="Execution Trace"
            />

            {allToolsForged ? (
              <button
                type="button"
                onClick={() => {
                  sfx.success();
                  setTab('missions');
                }}
                className="w-full py-3 rounded-xl text-slate-950 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-95"
                style={{ backgroundColor: curriculum.meta.theme.accentHex }}
              >
                <Sparkles className="w-4 h-4" />
                All Tools Forged! Wield Them in Missions
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  const nextLocked = worldTools.find((t) => !state.earnedTools.includes(t.id));
                  setStepIdx(
                    nextLocked ? nextLocked.unlockStepIndex : Math.min(world.simulatorSteps.length - 1, stepIdx + 1)
                  );
                  sfx.step();
                }}
                className="w-full py-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-xs sm:text-sm font-bold text-amber-200 flex items-center justify-center gap-2"
              >
                <Wrench className="w-4 h-4" />
                Continue Learning to Forge Remaining Tool ({earnedWorldTools.length}/{worldTools.length})
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: WIELD TOOLS IN MISSIONS */}
      {tab === 'missions' && (
        !challengesUnlocked ? (
          renderLearnFirstGate('Missions')
        ) : (
          <div className="space-y-4">
            <ToolbeltBar
              worldTools={worldTools}
              earnedToolIds={state.earnedTools}
              accentHex={curriculum.meta.theme.accentHex}
              contextLabel="Missions"
              onGoLearn={() => setTab('visualize')}
            />

            <div className="flex flex-wrap gap-2">
              {world.missions.map((m, idx) => {
                const done = completedMissions.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMissionIdx(idx);
                      sfx.click();
                    }}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                      idx === missionIdx
                        ? 'bg-cyan-500/20 border-cyan-400 text-white'
                        : done
                          ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                          : 'bg-slate-900/80 border-slate-700 text-slate-300'
                    }`}
                  >
                    {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                    <span>
                      M{idx + 1}: {m.title}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="glass-panel rounded-2xl p-4 sm:p-5">
              <MissionRunner
                trackId={world.trackId}
                mission={activeMission}
                isCompleted={completedMissions.includes(activeMission.id)}
                accentHex={curriculum.meta.theme.accentHex}
                onComplete={(xp) =>
                  dispatch({
                    type: 'COMPLETE_MISSION',
                    worldId: world.id,
                    missionId: activeMission.id,
                    xp,
                    totalMissions: world.missions.length,
                  })
                }
              />
            </div>
          </div>
        )
      )}

      {/* TAB 3: LIVE SANDBOX WITH TOOLBELT PATTERN INJECTOR */}
      {tab === 'sandbox' && (
        <div className="space-y-4">
          <ToolbeltBar
            worldTools={worldTools}
            earnedToolIds={state.earnedTools}
            accentHex={curriculum.meta.theme.accentHex}
            contextLabel="Live Sandbox"
            onGoLearn={() => setTab('visualize')}
            onInsertSnippet={(snippet) =>
              setInjectedSnippet((prev) => ({ text: snippet, seq: (prev?.seq || 0) + 1 }))
            }
          />
          <SandboxPanel
            trackId={world.trackId}
            initialQuery={world.sandboxPresetQuery}
            samples={curriculum.starterSamples}
            goalTip={world.sandboxGoalTip}
            sandboxLabel={curriculum.meta.sandboxLabel}
            accentHex={curriculum.meta.theme.accentHex}
            injectedQuery={injectedSnippet}
          />
        </div>
      )}

      {/* TAB 4: 3D BOSS DUEL */}
      {tab === 'boss' && (
        !challengesUnlocked ? (
          renderLearnFirstGate('the 3D Boss Arena')
        ) : (
          <BossArena
            trackId={world.trackId}
            worldId={world.id}
            boss={world.boss}
            alreadyDefeated={bossDefeated}
            accentHex={curriculum.meta.theme.accentHex}
            onDefeat={(xp) => dispatch({ type: 'DEFEAT_BOSS', worldId: world.id, xp })}
            onGoLearn={() => setTab('visualize')}
          />
        )
      )}
    </div>
  );
};
