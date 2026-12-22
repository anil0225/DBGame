import React, { useEffect, useState } from 'react';
import { Flame, RotateCcw, Siren, Timer, Trophy, X } from 'lucide-react';
import { sfx } from '../engine/sfx';
import { useGame } from '../store/useGameStore';
import { CrisisIncident, TrackId } from '../types/game';

interface CrisisBlitzModalProps {
  open: boolean;
  trackId: TrackId;
  trackName: string;
  incidents: CrisisIncident[];
  onClose: () => void;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const CrisisBlitzModal: React.FC<CrisisBlitzModalProps> = ({
  open,
  trackId,
  trackName,
  incidents,
  onClose,
}) => {
  const { state, dispatch } = useGame();
  const [deck, setDeck] = useState<CrisisIncident[]>([]);
  const [idx, setIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(1);
  const [resolved, setResolved] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; note: string } | null>(null);
  const [finished, setFinished] = useState(false);

  const startNewRun = () => {
    setDeck(shuffle(incidents));
    setIdx(0);
    setTimeLeft(60);
    setScore(0);
    setCombo(1);
    setResolved(0);
    setFeedback(null);
    setFinished(false);
    sfx.unlock();
  };

  useEffect(() => {
    if (open) startNewRun();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, trackId]);

  useEffect(() => {
    if (!open || finished) return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setFinished(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, finished]);

  if (!open) return null;

  const current = deck[idx] || incidents[0];
  const highScore = state.crisisHighScores[trackId] || 0;

  const handleAnswer = (optIdx: number) => {
    if (finished || feedback) return;
    if (optIdx === current.correctIndex) {
      const pts = 100 * combo;
      const nextScore = score + pts;
      setScore(nextScore);
      setCombo((c) => Math.min(5, c + 1));
      setResolved((r) => r + 1);
      setFeedback({ ok: true, note: current.resolutionNote });
      dispatch({
        type: 'AWARD_CRISIS_XP',
        trackId,
        xp: Math.round(pts / 4),
        score: nextScore,
      });
      sfx.success();
    } else {
      setCombo(1);
      setTimeLeft((t) => Math.max(1, t - 5));
      setFeedback({ ok: false, note: current.resolutionNote });
      sfx.error();
    }

    window.setTimeout(() => {
      setFeedback(null);
      if (idx + 1 >= deck.length) {
        setDeck(shuffle(incidents));
        setIdx(0);
      } else {
        setIdx((i) => i + 1);
      }
    }, 1250);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-2xl glass-panel rounded-3xl border border-rose-500/40 overflow-hidden shadow-2xl">
        <div className="px-5 py-4 bg-gradient-to-r from-rose-950/80 to-slate-900 border-b border-rose-500/30 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Siren className="w-5 h-5 text-rose-400 animate-pulse" />
            <div>
              <h2 className="text-base font-display font-bold text-white">
                60s Production Crisis Blitz · {trackName}
              </h2>
              <p className="text-[11px] text-rose-200/80">
                Triage live outages fast. Wrong answers cost -5s! High Score: {highScore}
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

        {/* HUD Bar */}
        <div className="px-5 py-3 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <div className="flex items-center gap-4">
            <span className={`flex items-center gap-1 font-bold ${timeLeft <= 12 ? 'text-rose-400' : 'text-cyan-300'}`}>
              <Timer className="w-4 h-4" />
              {timeLeft}s
            </span>
            <span className="text-amber-300 font-bold">Score: {score}</span>
            <span className="flex items-center gap-1 text-orange-300 font-bold">
              <Flame className="w-3.5 h-3.5" />
              {combo}x Combo
            </span>
          </div>
          <span className="text-emerald-300">Resolved: {resolved}</span>
        </div>

        <div className="p-5">
          {finished ? (
            <div className="text-center space-y-4 py-6">
              <Trophy className="w-12 h-12 text-amber-300 mx-auto" />
              <h3 className="text-2xl font-display font-bold text-white">Shift Complete!</h3>
              <p className="text-sm text-slate-300">
                You resolved <strong className="text-emerald-300">{resolved}</strong> production incidents with a final score of{' '}
                <strong className="text-amber-300">{score}</strong> (Best: {Math.max(highScore, score)}).
              </p>
              <div className="flex justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={startNewRun}
                  className="px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-sm font-bold flex items-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  Run Another Shift
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold"
                >
                  Return
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl bg-slate-900/90 border border-rose-500/30 p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-rose-500 text-white text-[10px] font-bold">
                    {current.severity}
                  </span>
                  <span className="text-xs font-mono text-amber-300">{current.metricAlert}</span>
                </div>
                <h3 className="text-base font-bold text-white">{current.title}</h3>
                <p className="text-xs sm:text-sm text-slate-300">{current.symptom}</p>
              </div>

              <div className="space-y-2">
                {current.options.map((opt, i) => (
                  <button
                    key={i}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => handleAnswer(i)}
                    className="w-full text-left px-4 py-3 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 hover:border-rose-400/70 text-xs sm:text-sm text-slate-200 transition-colors"
                  >
                    <span className="font-mono text-slate-400 mr-2">{String.fromCharCode(65 + i)}.</span>
                    {opt}
                  </button>
                ))}
              </div>

              {feedback && (
                <div
                  className={`rounded-xl p-3 text-xs border ${
                    feedback.ok
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-100'
                      : 'bg-rose-500/15 border-rose-400/40 text-rose-100'
                  }`}
                >
                  <strong>{feedback.ok ? 'Mitigated! ' : 'Incident Escalated (-5s)! '}</strong>
                  {feedback.note}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
