import React from 'react';
import { ArrowRight, CheckCircle2, Lock, Sparkles, Wrench, X } from 'lucide-react';
import { getToolsForTrack } from '../data/worldTools';
import { sfx } from '../engine/sfx';
import { useGame } from '../store/useGameStore';
import { TrackCurriculum } from '../types/game';
import { renderToolIcon } from './ToolbeltBar';

interface ArsenalModalProps {
  open: boolean;
  curriculum: TrackCurriculum;
  onJumpToWorld: (worldId: string) => void;
  onClose: () => void;
}

export const ArsenalModal: React.FC<ArsenalModalProps> = ({
  open,
  curriculum,
  onJumpToWorld,
  onClose,
}) => {
  const { state } = useGame();
  if (!open) return null;

  const trackTools = getToolsForTrack(curriculum.meta.id);
  const earnedCount = trackTools.filter((t) => state.earnedTools.includes(t.id)).length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/88 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-3xl max-h-[86vh] glass-panel rounded-3xl border border-amber-400/40 flex flex-col overflow-hidden shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <Wrench className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-base font-display font-bold text-white">
                Toolbelt Arsenal · {curriculum.meta.shortName}
              </h2>
              <p className="text-[11px] text-slate-400">
                Learn in each World’s 3D Lab to forge tools ({earnedCount}/{trackTools.length} forged) and wield them in Missions & Boss Arenas!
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

        <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
          {trackTools.map((tool) => {
            const earned = state.earnedTools.includes(tool.id);
            const world = curriculum.worlds.find((w) => w.id === tool.worldId);
            return (
              <div
                key={tool.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                  earned
                    ? 'bg-slate-900/90 border-amber-400/40'
                    : 'bg-slate-950/75 border-slate-800/90 opacity-85'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                          earned ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40' : 'bg-slate-900 text-slate-500 border border-slate-800'
                        }`}
                      >
                        {earned ? renderToolIcon(tool.icon, 'w-4 h-4') : <Lock className="w-4 h-4" />}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-white">{tool.name}</div>
                        <div className="text-[10px] font-mono text-slate-400">
                          World {world?.order}: {world?.name}
                        </div>
                      </div>
                    </div>
                    {earned && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[10px] font-bold flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-3 h-3" />
                        Forged
                      </span>
                    )}
                  </div>

                  {earned ? (
                    <>
                      <p className="text-xs text-slate-300 leading-relaxed">{tool.beginnerRule}</p>
                      <div className="rounded-lg bg-[#070b14] border border-slate-800 px-2.5 py-1.5 font-mono-code text-[11px] text-cyan-200 overflow-x-auto">
                        {tool.formulaOrSyntax}
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-slate-400">
                      <strong className="text-amber-300">How to earn:</strong> Complete Step {tool.unlockStepIndex + 1} in{' '}
                      <em>{world?.name}</em>’s 3D Learn Lab to unlock this tool (+30 XP) and wield it against{' '}
                      <span className="text-rose-300">{tool.countersBossShieldCategory}</span> challenges!
                    </p>
                  )}
                </div>

                {!earned && world && (
                  <button
                    type="button"
                    onClick={() => {
                      sfx.click();
                      onJumpToWorld(world.id);
                      onClose();
                    }}
                    className="w-full py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Go Learn & Forge Tool
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
