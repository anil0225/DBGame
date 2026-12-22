import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Pause,
  Play,
  Shield,
  SkipBack,
  SkipForward,
  Target,
  Terminal,
} from 'lucide-react';
import { resolveArtUrl } from '../data/storyCampaign';
import { TIER_LABELS } from '../data/tracksMeta';
import { sfx } from '../engine/sfx';
import { Engine3DStage } from '../scene/Engine3DStage';
import { useGame } from '../store/useGameStore';
import { TrackCurriculum, WorldDefinition } from '../types/game';
import { BossArena } from './BossArena';
import { CodeBlock } from './CodeBlock';
import { MissionRunner } from './MissionRunner';
import { SandboxPanel } from './SandboxPanel';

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

  const progress = state.worlds[world.id];
  const completedMissions = progress?.completedMissionIds || [];
  const bossDefeated = Boolean(progress?.bossDefeated);
  const nextWorld = curriculum.worlds.find((w) => w.order === world.order + 1);

  useEffect(() => {
    setStepIdx(0);
    setMissionIdx(0);
    setAutoPlay(false);
    setTab(initialTab);
  }, [world.id, initialTab]);

  useEffect(() => {
    if (!autoPlay || tab !== 'visualize') return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % world.simulatorSteps.length);
      sfx.step();
    }, 3400);
    return () => window.clearInterval(timer);
  }, [autoPlay, tab, world.simulatorSteps.length]);

  useEffect(() => {
    if (
      stepIdx === world.simulatorSteps.length - 1 &&
      !progress?.simulatorCompleted
    ) {
      dispatch({ type: 'COMPLETE_SIMULATOR', worldId: world.id });
    }
  }, [stepIdx, world.simulatorSteps.length, world.id, progress?.simulatorCompleted, dispatch]);

  const activeStep = world.simulatorSteps[stepIdx] || world.simulatorSteps[0];
  const activeMission = world.missions[missionIdx] || world.missions[0];

  const toneBadge: Record<string, string> = {
    cyan: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-200',
    purple: 'border-purple-500/40 bg-purple-500/10 text-purple-200',
    emerald: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200',
    amber: 'border-amber-500/40 bg-amber-500/10 text-amber-200',
    rose: 'border-rose-500/40 bg-rose-500/10 text-rose-200',
  };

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

      {/* 4-Stage Mastery Tab Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          {
            id: 'visualize' as const,
            label: '1. 3D Visual Lab',
            icon: Cpu,
            done: Boolean(progress?.simulatorCompleted),
          },
          {
            id: 'missions' as const,
            label: `2. Missions (${completedMissions.length}/${world.missions.length})`,
            icon: Target,
            done: completedMissions.length >= world.missions.length,
          },
          {
            id: 'sandbox' as const,
            label: '3. Live Sandbox',
            icon: Terminal,
            done: false,
          },
          {
            id: 'boss' as const,
            label: bossDefeated ? '4. Boss Cleared' : '4. Boss Arena',
            icon: Shield,
            done: bossDefeated,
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
                  : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" style={{ color: active ? curriculum.meta.theme.accentHex : undefined }} />
              <span className="truncate">{item.label}</span>
              {item.done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
            </button>
          );
        })}
      </div>

      {/* TAB 1: 3D VISUAL LAB */}
      {tab === 'visualize' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 space-y-3">
            <Engine3DStage
              archetype={world.archetype3D}
              accentColor={world.accentColor}
              stepIndex={stepIdx}
              quality={state.settings.quality3D}
              heightClass="h-64 sm:h-80"
              heroPose={stepIdx === world.simulatorSteps.length - 1 ? 'celebrate' : 'casting'}
              caption={`Step ${stepIdx + 1}/${world.simulatorSteps.length}: ${activeStep.title}`}
            />

            {/* Live Schema-7 Companion Narrator Strip */}
            <div className="glass-panel rounded-2xl p-3 flex items-center gap-3 border border-amber-400/25">
              <img
                src={resolveArtUrl('companion-schema.jpg', true)}
                alt="Schema-7"
                className="w-11 h-11 rounded-xl object-cover border border-amber-400/60 shrink-0"
              />
              <div className="min-w-0">
                <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300">
                  Schema-7 · Live Engine Telemetry Narration
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{activeStep.narrative}</p>
              </div>
            </div>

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
                  className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-950 flex items-center gap-1.5"
                  style={{ backgroundColor: curriculum.meta.theme.accentHex }}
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
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-200"
                >
                  <SkipForward className="w-4 h-4" />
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
                      idx === stepIdx ? 'w-7 bg-cyan-400' : 'w-2 bg-slate-700 hover:bg-slate-500'
                    }`}
                    title={st.title}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-3">
            <div className="glass-panel rounded-2xl p-4 space-y-3">
              <div className="text-xs font-mono uppercase tracking-wider text-cyan-300">
                Step {stepIdx + 1} of {world.simulatorSteps.length}
              </div>
              <h2 className="text-base sm:text-lg font-bold text-white">{activeStep.title}</h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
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

            <button
              type="button"
              onClick={() => {
                sfx.click();
                setTab('missions');
              }}
              className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-white flex items-center justify-center gap-2"
            >
              Proceed to Hands-On Missions
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: MISSIONS */}
      {tab === 'missions' && (
        <div className="space-y-4">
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
      )}

      {/* TAB 3: LIVE SANDBOX */}
      {tab === 'sandbox' && (
        <SandboxPanel
          trackId={world.trackId}
          initialQuery={world.sandboxPresetQuery}
          samples={curriculum.starterSamples}
          goalTip={world.sandboxGoalTip}
          sandboxLabel={curriculum.meta.sandboxLabel}
          accentHex={curriculum.meta.theme.accentHex}
        />
      )}

      {/* TAB 4: BOSS ARENA */}
      {tab === 'boss' && (
        <BossArena
          trackId={world.trackId}
          boss={world.boss}
          alreadyDefeated={bossDefeated}
          accentHex={curriculum.meta.theme.accentHex}
          onDefeat={(xp) => dispatch({ type: 'DEFEAT_BOSS', worldId: world.id, xp })}
        />
      )}
    </div>
  );
};
