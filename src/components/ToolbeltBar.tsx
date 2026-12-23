import React, { useState } from 'react';
import {
  Compass,
  Cpu,
  Flame,
  KeyRound,
  Layers,
  Lock,
  Radar,
  Shield,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import { sfx } from '../engine/sfx';
import { WorldTool } from '../types/game';

export function renderToolIcon(icon: WorldTool['icon'], className = 'w-4 h-4') {
  switch (icon) {
    case 'compass':
      return <Compass className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'key':
      return <KeyRound className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'radar':
      return <Radar className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
  }
}

interface ToolbeltBarProps {
  worldTools: WorldTool[];
  earnedToolIds: string[];
  accentHex: string;
  contextLabel: string;
  activeBossCategory?: 'Correctness' | 'Edge Cases' | 'Scale & Internals';
  onGoLearn: () => void;
  onInsertSnippet?: (snippet: string) => void;
}

/**
 * Interactive Equipped Toolbelt displayed above Missions, Live Sandbox, and 3D Boss Arena.
 * Clicking any forged tool activates its Beginner Rule, Formula, and (in Sandbox) Insert Pattern button!
 */
export const ToolbeltBar: React.FC<ToolbeltBarProps> = ({
  worldTools,
  earnedToolIds,
  accentHex,
  contextLabel,
  activeBossCategory,
  onGoLearn,
  onInsertSnippet,
}) => {
  const [selectedToolId, setSelectedToolId] = useState<string | null>(null);

  const earnedInWorld = worldTools.filter((t) => earnedToolIds.includes(t.id));
  const selectedTool = worldTools.find((t) => t.id === selectedToolId) || null;

  return (
    <div className="glass-panel rounded-2xl p-3.5 border border-amber-400/30 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Wrench className="w-4 h-4 text-amber-300" />
          <span className="text-xs font-bold text-white">
            Equipped Toolbelt ({earnedInWorld.length}/{worldTools.length} Forged)
          </span>
          <span className="text-[11px] text-slate-400 hidden sm:inline">
            — Click an earned tool to wield it in {contextLabel}
          </span>
        </div>
        {earnedInWorld.length < worldTools.length && (
          <button
            type="button"
            onClick={() => {
              sfx.click();
              onGoLearn();
            }}
            className="text-[11px] font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-2"
          >
            Forge missing tools in Step 1 →
          </button>
        )}
      </div>

      {/* Tool Buttons */}
      <div className="flex flex-wrap gap-2">
        {worldTools.map((tool) => {
          const isEarned = earnedToolIds.includes(tool.id);
          const isSelected = selectedToolId === tool.id;
          const isBossCounter =
            Boolean(activeBossCategory) &&
            isEarned &&
            tool.countersBossShieldCategory === activeBossCategory;

          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => {
                if (!isEarned) {
                  sfx.error();
                  onGoLearn();
                  return;
                }
                sfx.step();
                setSelectedToolId((cur) => (cur === tool.id ? null : tool.id));
              }}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-all ${
                !isEarned
                  ? 'bg-slate-950/70 border-slate-800 text-slate-500 hover:border-amber-400/40'
                  : isSelected
                    ? 'bg-amber-500/20 border-amber-400 text-amber-100 shadow-lg'
                    : isBossCounter
                      ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-100 animate-pulse'
                      : 'bg-slate-900/90 border-slate-700 hover:border-cyan-400/60 text-slate-100'
              }`}
              title={isEarned ? `Wield ${tool.name}` : `Complete Step 1 (3D Lab) to forge ${tool.name}`}
            >
              {isEarned ? (
                <span style={{ color: isSelected ? '#fcd34d' : accentHex }}>
                  {renderToolIcon(tool.icon, 'w-3.5 h-3.5')}
                </span>
              ) : (
                <Lock className="w-3.5 h-3.5 text-slate-500" />
              )}
              <span>{tool.name}</span>
              {isBossCounter && (
                <span className="px-1.5 py-0.2 rounded bg-emerald-400/25 text-[9px] font-mono uppercase text-emerald-200">
                  Counter!
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Wielded Tool Card */}
      {selectedTool && (
        <div className="rounded-xl bg-slate-950/90 border border-amber-400/40 p-3.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span className="text-xs font-bold text-amber-200">
                Wielding {selectedTool.name}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                Counters: {selectedTool.countersBossShieldCategory}
              </span>
            </div>
            {onInsertSnippet && selectedTool.sandboxSnippet && (
              <button
                type="button"
                onClick={() => {
                  sfx.success();
                  onInsertSnippet(selectedTool.sandboxSnippet!);
                }}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-950 transition-transform active:scale-95"
                style={{ backgroundColor: accentHex }}
              >
                Insert Pattern into Editor
              </button>
            )}
          </div>
          <p className="text-xs text-slate-200 leading-relaxed">{selectedTool.beginnerRule}</p>
          <div className="rounded-lg bg-[#070b14] border border-slate-800 px-3 py-2 font-mono-code text-[11px] text-cyan-200 overflow-x-auto whitespace-pre">
            {selectedTool.formulaOrSyntax}
          </div>
        </div>
      )}
    </div>
  );
};
