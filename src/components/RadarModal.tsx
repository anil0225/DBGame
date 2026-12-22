import React from 'react';
import { ArrowRight, Radar, Trophy, X } from 'lucide-react';
import { computeWorldHealth } from '../engine/sm2';
import { useGame } from '../store/useGameStore';
import { TrackCurriculum } from '../types/game';

interface RadarModalProps {
  open: boolean;
  curriculum: TrackCurriculum;
  onJumpToWorld: (worldId: string) => void;
  onClose: () => void;
}

export const RadarModal: React.FC<RadarModalProps> = ({
  open,
  curriculum,
  onJumpToWorld,
  onClose,
}) => {
  const { state, effectiveNow } = useGame();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-2xl max-h-[86vh] glass-panel rounded-3xl border border-cyan-500/35 flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Radar className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="text-base font-display font-bold text-white">
                Mastery Radar · {curriculum.meta.shortName}
              </h2>
              <p className="text-[11px] text-slate-400">
                Track completion, boss victories, and SM-2 memory freshness per world
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-3">
          {curriculum.worlds.map((w) => {
            const prog = state.worlds[w.id];
            const missionsDone = prog?.completedMissionIds.length || 0;
            const bossDone = Boolean(prog?.bossDefeated);
            const pct = Math.round(
              ((missionsDone + (bossDone ? 1 : 0)) / (w.missions.length + 1)) * 100
            );
            const health = computeWorldHealth(
              w.id,
              w.recallCards.map((c) => c.id),
              state,
              effectiveNow
            );

            return (
              <div
                key={w.id}
                className="rounded-2xl bg-slate-900/85 border border-slate-800 p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      {w.order}. {w.name}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Missions {missionsDone}/{w.missions.length} · Boss:{' '}
                      {bossDone ? 'Defeated' : 'Alive'} · Memory: {health.status}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {bossDone && <Trophy className="w-4 h-4 text-amber-300" />}
                    <span className="text-xs font-mono font-bold text-cyan-300">{pct}%</span>
                    <button
                      type="button"
                      onClick={() => {
                        onJumpToWorld(w.id);
                        onClose();
                      }}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="h-1.5 rounded-full bg-slate-950 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${pct}%`, backgroundColor: w.accentColor }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
