import React, { useState } from 'react';
import { Brain, CheckCircle2, Eye, FastForward, Sparkles, X } from 'lucide-react';
import { ReviewQuality } from '../engine/sm2';
import { sfx } from '../engine/sfx';
import { useGame } from '../store/useGameStore';
import { RecallCard } from '../types/game';

interface RecallModalProps {
  open: boolean;
  cards: RecallCard[];
  title: string;
  onClose: () => void;
}

export const RecallModal: React.FC<RecallModalProps> = ({ open, cards, title, onClose }) => {
  const { state, dispatch, effectiveNow } = useGame();
  const [revealed, setRevealed] = useState(false);

  if (!open) return null;

  const dueCards = cards.filter((c) => {
    const rev = state.reviews[c.id];
    if (!rev) return true;
    return effectiveNow >= rev.nextReviewAt;
  });

  const activeCard = dueCards[0];

  const rate = (quality: ReviewQuality) => {
    if (!activeCard) return;
    sfx.success();
    dispatch({
      type: 'REVIEW_CARD',
      cardId: activeCard.id,
      trackId: activeCard.trackId,
      worldId: activeCard.worldId,
      quality,
    });
    setRevealed(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-xl glass-panel rounded-3xl border border-amber-500/35 overflow-hidden shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Brain className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-base font-display font-bold text-white">
                SM-2 Spaced Repetition · {title}
              </h2>
              <p className="text-[11px] text-slate-400">
                {dueCards.length} card{dueCards.length === 1 ? '' : 's'} ready for active recall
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

        <div className="p-5 space-y-4">
          {!activeCard ? (
            <div className="text-center py-8 space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
              <h3 className="text-lg font-bold text-white">All Recall Cards Fresh!</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Your SM-2 memory intervals are up to date. Come back tomorrow—or simulate +2 days to test retention early!
              </p>
              <button
                type="button"
                onClick={() => {
                  dispatch({ type: 'ADVANCE_SIM_DAYS', days: 2 });
                  sfx.click();
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-amber-300 inline-flex items-center gap-1.5"
              >
                <FastForward className="w-3.5 h-3.5" />
                Simulate +2 Days for Extra Practice
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl bg-slate-900/90 border border-slate-700/80 p-5 space-y-3">
                <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300">
                  Active Recall Prompt
                </div>
                <p className="text-sm sm:text-base font-semibold text-white leading-relaxed">
                  {activeCard.question}
                </p>
              </div>

              {!revealed ? (
                <button
                  type="button"
                  onClick={() => {
                    setRevealed(true);
                    sfx.click();
                  }}
                  className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm flex items-center justify-center gap-2"
                >
                  <Eye className="w-4 h-4" />
                  Reveal Answer & Memory Hook
                </button>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/35 p-4 space-y-2">
                    <div className="text-xs font-bold text-emerald-300">Answer</div>
                    <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                      {activeCard.answer}
                    </p>
                    <div className="pt-2 border-t border-emerald-500/20 flex items-center gap-1.5 text-xs text-amber-200">
                      <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                      <span>
                        <strong>Memory Hook:</strong> {activeCard.memoryHook}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { q: 1 as ReviewQuality, label: 'Again', sub: '1d', cls: 'bg-rose-500/20 border-rose-400/40 text-rose-200' },
                      { q: 3 as ReviewQuality, label: 'Hard', sub: 'Short', cls: 'bg-amber-500/20 border-amber-400/40 text-amber-200' },
                      { q: 4 as ReviewQuality, label: 'Good', sub: 'Normal', cls: 'bg-cyan-500/20 border-cyan-400/40 text-cyan-200' },
                      { q: 5 as ReviewQuality, label: 'Easy', sub: 'Boost', cls: 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200' },
                    ].map((btn) => (
                      <button
                        key={btn.q}
                        type="button"
                        onClick={() => rate(btn.q)}
                        className={`py-2.5 rounded-xl border text-center transition-transform active:scale-95 ${btn.cls}`}
                      >
                        <div className="text-xs font-bold">{btn.label}</div>
                        <div className="text-[10px] opacity-75">{btn.sub}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
