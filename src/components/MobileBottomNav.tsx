import React from 'react';
import { BookOpen, Brain, Compass, Siren, Terminal } from 'lucide-react';

interface MobileBottomNavProps {
  activeTab: 'landing' | 'sandbox';
  dueRecallCount: number;
  onSelectLanding: () => void;
  onSelectSandbox: () => void;
  onOpenCrisis: () => void;
  onOpenRecall: () => void;
  onOpenCodex: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  dueRecallCount,
  onSelectLanding,
  onSelectSandbox,
  onOpenCrisis,
  onOpenRecall,
  onOpenCodex,
}) => {
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-800/90 bg-slate-950/95 backdrop-blur-md pb-safe">
      <div className="grid grid-cols-5 h-14">
        <button
          type="button"
          onClick={onSelectLanding}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
            activeTab === 'landing' ? 'text-cyan-300' : 'text-slate-400'
          }`}
        >
          <Compass className="w-4 h-4" />
          Path
        </button>
        <button
          type="button"
          onClick={onSelectSandbox}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
            activeTab === 'sandbox' ? 'text-cyan-300' : 'text-slate-400'
          }`}
        >
          <Terminal className="w-4 h-4" />
          Sandbox
        </button>
        <button
          type="button"
          onClick={onOpenCrisis}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-rose-300"
        >
          <Siren className="w-4 h-4" />
          Crisis
        </button>
        <button
          type="button"
          onClick={onOpenRecall}
          className="relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-amber-300"
        >
          <Brain className="w-4 h-4" />
          Recall
          {dueRecallCount > 0 && (
            <span className="absolute top-1.5 right-4 px-1 rounded-full bg-amber-400 text-slate-950 text-[9px] font-bold">
              {dueRecallCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={onOpenCodex}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-emerald-300"
        >
          <BookOpen className="w-4 h-4" />
          Codex
        </button>
      </div>
    </nav>
  );
};
