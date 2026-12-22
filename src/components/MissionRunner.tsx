import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { runTrackSandbox, validateSandboxMission } from '../engine/sandboxes';
import { sfx } from '../engine/sfx';
import {
  BugFixMission,
  FillBlankMission,
  Mission,
  PredictMission,
  SandboxExecutionResult,
  SandboxQueryMission,
  TrackId,
  WireOrderMission,
} from '../types/game';
import { CodeBlock } from './CodeBlock';

interface MissionRunnerProps {
  trackId: TrackId;
  mission: Mission;
  isCompleted: boolean;
  accentHex: string;
  onComplete: (xp: number) => void;
}

export const MissionRunner: React.FC<MissionRunnerProps> = ({
  trackId,
  mission,
  isCompleted,
  accentHex,
  onComplete,
}) => {
  switch (mission.kind) {
    case 'predict':
      return <PredictView key={mission.id} mission={mission} isCompleted={isCompleted} onComplete={onComplete} />;
    case 'fill-blank':
      return <FillBlankView key={mission.id} mission={mission} isCompleted={isCompleted} onComplete={onComplete} />;
    case 'bug-fix':
      return <BugFixView key={mission.id} mission={mission} isCompleted={isCompleted} onComplete={onComplete} />;
    case 'wire-order':
      return <WireOrderView key={mission.id} mission={mission} isCompleted={isCompleted} onComplete={onComplete} />;
    case 'sandbox-query':
      return (
        <SandboxQueryView
          key={mission.id}
          trackId={trackId}
          mission={mission}
          isCompleted={isCompleted}
          accentHex={accentHex}
          onComplete={onComplete}
        />
      );
  }
};

const FeedbackBanner: React.FC<{
  status: 'idle' | 'wrong' | 'correct';
  explanation: string;
  errorMsg?: string;
  xp: number;
}> = ({ status, explanation, errorMsg, xp }) => {
  if (status === 'idle') return null;
  if (status === 'wrong') {
    return (
      <div className="rounded-xl bg-rose-500/15 border border-rose-400/40 p-3 text-xs text-rose-200 flex items-start gap-2">
        <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
        <span>{errorMsg || 'Not quite — inspect the pattern and try another option!'}</span>
      </div>
    );
  }
  return (
    <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/40 p-3 text-xs text-emerald-100 space-y-1">
      <div className="flex items-center gap-1.5 font-bold text-emerald-300">
        <CheckCircle2 className="w-4 h-4" />
        Mission Cleared! +{xp} XP
      </div>
      <p className="text-emerald-100/90 leading-relaxed">{explanation}</p>
    </div>
  );
};

/* ---------------- 1. PREDICT ---------------- */
const PredictView: React.FC<{
  mission: PredictMission;
  isCompleted: boolean;
  onComplete: (xp: number) => void;
}> = ({ mission, isCompleted, onComplete }) => {
  const [selected, setSelected] = useState<number | null>(null);
  const [status, setStatus] = useState<'idle' | 'wrong' | 'correct'>(isCompleted ? 'correct' : 'idle');

  const check = (idx: number) => {
    setSelected(idx);
    if (idx === mission.correctIndex) {
      setStatus('correct');
      sfx.success();
      onComplete(mission.xp);
    } else {
      setStatus('wrong');
      sfx.error();
    }
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-200 leading-relaxed">{mission.prompt}</p>
      <CodeBlock code={mission.code} />
      <div className="space-y-2">
        {mission.options.map((opt, idx) => {
          const isRight = status === 'correct' && idx === mission.correctIndex;
          const isWrong = status === 'wrong' && idx === selected;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => check(idx)}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-all flex items-start gap-2.5 ${
                isRight
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                  : isWrong
                    ? 'bg-rose-500/20 border-rose-400 text-rose-100'
                    : 'bg-slate-900/75 border-slate-700/80 hover:border-cyan-400/60 hover:bg-slate-800/80 text-slate-200'
              }`}
            >
              <span className="w-5 h-5 rounded-md bg-slate-800 border border-slate-700 flex items-center justify-center text-[11px] font-mono shrink-0 mt-0.5">
                {String.fromCharCode(65 + idx)}
              </span>
              <span>{opt}</span>
            </button>
          );
        })}
      </div>
      <FeedbackBanner status={status} explanation={mission.explanation} xp={mission.xp} />
    </div>
  );
};

/* ---------------- 2. FILL BLANK ---------------- */
const FillBlankView: React.FC<{
  mission: FillBlankMission;
  isCompleted: boolean;
  onComplete: (xp: number) => void;
}> = ({ mission, isCompleted, onComplete }) => {
  const [filled, setFilled] = useState<(string | null)[]>(() =>
    isCompleted ? mission.blanks.map((b) => b.answer) : mission.blanks.map(() => null)
  );
  const [activeBlank, setActiveBlank] = useState(0);
  const [status, setStatus] = useState<'idle' | 'wrong' | 'correct'>(isCompleted ? 'correct' : 'idle');

  const pickToken = (token: string) => {
    sfx.click();
    const next = [...filled];
    next[activeBlank] = token;
    setFilled(next);
    setStatus('idle');
    const nextEmpty = next.findIndex((v) => v === null);
    if (nextEmpty >= 0) setActiveBlank(nextEmpty);
  };

  const verify = () => {
    const ok = mission.blanks.every(
      (b, idx) => (filled[idx] || '').trim().toLowerCase() === b.answer.toLowerCase()
    );
    if (ok) {
      setStatus('correct');
      sfx.success();
      onComplete(mission.xp);
    } else {
      setStatus('wrong');
      sfx.error();
    }
  };

  const renderedTemplate = mission.codeTemplate.replace(/\{\{(\d+)\}\}/g, (_, i) => {
    const idx = Number(i);
    return filled[idx] ? `[ ${filled[idx]} ]` : `[ __#${idx + 1}__ ]`;
  });

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-200 leading-relaxed">{mission.prompt}</p>
      <CodeBlock code={renderedTemplate} title="Click a blank slot, then pick a token" />

      <div className="flex flex-wrap gap-2">
        {mission.blanks.map((b, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setActiveBlank(i)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
              activeBlank === i
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                : 'bg-slate-900 border-slate-700 text-slate-300'
            }`}
          >
            Slot #{i + 1}: <strong>{filled[i] || 'empty'}</strong>
            <span className="text-[10px] text-slate-400 ml-1.5">({b.hint})</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        {mission.tokenBank.map((tok) => (
          <button
            key={tok}
            type="button"
            onClick={() => pickToken(tok)}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-mono text-cyan-200 transition-transform active:scale-95"
          >
            {tok}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={verify}
          className="px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-bold flex items-center gap-1.5"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Check Answer
        </button>
        <button
          type="button"
          onClick={() => {
            setFilled(mission.blanks.map(() => null));
            setActiveBlank(0);
            setStatus('idle');
          }}
          className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs flex items-center gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>
      <FeedbackBanner status={status} explanation={mission.explanation} xp={mission.xp} />
    </div>
  );
};

/* ---------------- 3. BUG FIX ---------------- */
const BugFixView: React.FC<{
  mission: BugFixMission;
  isCompleted: boolean;
  onComplete: (xp: number) => void;
}> = ({ mission, isCompleted, onComplete }) => {
  const [selected, setSelected] = useState<number | null>(null);
  const [status, setStatus] = useState<'idle' | 'wrong' | 'correct'>(isCompleted ? 'correct' : 'idle');

  const check = (idx: number) => {
    setSelected(idx);
    if (mission.fixes[idx].isCorrect) {
      setStatus('correct');
      sfx.success();
      onComplete(mission.xp);
    } else {
      setStatus('wrong');
      sfx.error();
    }
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-200 leading-relaxed">{mission.prompt}</p>
      <CodeBlock
        code={mission.codeLines.join('\n')}
        activeLines={[mission.bugLineIndex + 1]}
        title={`Bug highlighted on Line ${mission.bugLineIndex + 1}`}
      />
      <div className="space-y-2">
        {mission.fixes.map((fix, idx) => {
          const isRight = status === 'correct' && fix.isCorrect;
          const isWrong = status === 'wrong' && idx === selected;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => check(idx)}
              className={`w-full text-left p-3 rounded-xl border transition-all space-y-1 ${
                isRight
                  ? 'bg-emerald-500/20 border-emerald-400'
                  : isWrong
                    ? 'bg-rose-500/20 border-rose-400'
                    : 'bg-slate-900/80 border-slate-700/80 hover:border-cyan-400/60'
              }`}
            >
              <div className="text-xs font-semibold text-slate-200">{fix.label}</div>
              <div className="text-xs font-mono-code text-cyan-300 break-all">{fix.code}</div>
            </button>
          );
        })}
      </div>
      <FeedbackBanner status={status} explanation={mission.explanation} xp={mission.xp} />
    </div>
  );
};

/* ---------------- 4. WIRE ORDER ---------------- */
const WireOrderView: React.FC<{
  mission: WireOrderMission;
  isCompleted: boolean;
  onComplete: (xp: number) => void;
}> = ({ mission, isCompleted, onComplete }) => {
  const [order, setOrder] = useState(() =>
    isCompleted
      ? mission.correctOrder
      : [...mission.items.map((i) => i.id)].reverse()
  );
  const [status, setStatus] = useState<'idle' | 'wrong' | 'correct'>(isCompleted ? 'correct' : 'idle');

  const move = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= order.length) return;
    sfx.click();
    const copy = [...order];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setOrder(copy);
    setStatus('idle');
  };

  const verify = () => {
    const ok = order.every((id, idx) => id === mission.correctOrder[idx]);
    if (ok) {
      setStatus('correct');
      sfx.success();
      onComplete(mission.xp);
    } else {
      setStatus('wrong');
      sfx.error();
    }
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-200 leading-relaxed">{mission.prompt}</p>
      <div className="space-y-2">
        {order.map((id, idx) => {
          const item = mission.items.find((i) => i.id === id)!;
          return (
            <div
              key={id}
              className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-slate-900/85 border border-slate-700/80"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-6 h-6 rounded-lg bg-slate-800 border border-slate-700 text-xs font-mono text-cyan-300 flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-semibold text-white truncate">{item.label}</div>
                  <div className="text-[11px] text-slate-400 truncate">{item.detail}</div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => move(idx, -1)}
                  disabled={idx === 0}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-200"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => move(idx, 1)}
                  disabled={idx === order.length - 1}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-200"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <button
        type="button"
        onClick={verify}
        className="px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-bold flex items-center gap-1.5"
      >
        <Sparkles className="w-3.5 h-3.5" />
        Verify Sequence
      </button>
      <FeedbackBanner status={status} explanation={mission.explanation} xp={mission.xp} />
    </div>
  );
};

/* ---------------- 5. LIVE SANDBOX QUERY ---------------- */
const SandboxQueryView: React.FC<{
  trackId: TrackId;
  mission: SandboxQueryMission;
  isCompleted: boolean;
  accentHex: string;
  onComplete: (xp: number) => void;
}> = ({ trackId, mission, isCompleted, accentHex, onComplete }) => {
  const [query, setQuery] = useState(mission.starterQuery);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SandboxExecutionResult | null>(null);
  const [status, setStatus] = useState<'idle' | 'wrong' | 'correct'>(isCompleted ? 'correct' : 'idle');
  const [errorMsg, setErrorMsg] = useState<string | undefined>(undefined);
  const [showHint, setShowHint] = useState(false);

  const runAndVerify = async () => {
    setRunning(true);
    sfx.run();
    const res = await runTrackSandbox(trackId, query);
    setResult(res);
    setRunning(false);
    const verdict = validateSandboxMission(mission, query, res);
    if (verdict.passed) {
      setStatus('correct');
      setErrorMsg(undefined);
      sfx.success();
      onComplete(mission.xp);
    } else {
      setStatus('wrong');
      setErrorMsg(verdict.feedback);
      sfx.error();
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-emerald-500/15 text-emerald-300 border border-emerald-400/35">
          Live In-Browser Execution
        </span>
      </div>
      <p className="text-sm text-slate-200 leading-relaxed">{mission.prompt}</p>

      <textarea
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        rows={5}
        spellCheck={false}
        className="w-full rounded-xl bg-[#070b14] border border-slate-700/80 focus:border-cyan-400/70 focus:outline-none p-3 font-mono-code text-xs sm:text-sm text-cyan-100 leading-relaxed"
      />

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={runAndVerify}
          disabled={running}
          className="px-4 py-2 rounded-xl text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-transform active:scale-95"
          style={{ backgroundColor: accentHex }}
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          {running ? 'Running...' : 'Run & Verify Query'}
        </button>
        <button
          type="button"
          onClick={() => setShowHint((v) => !v)}
          className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold flex items-center gap-1"
        >
          <Lightbulb className="w-3.5 h-3.5" />
          {showHint ? 'Hide Hint' : 'Hint'}
        </button>
        <button
          type="button"
          onClick={() => {
            setQuery(mission.solutionQuery);
            sfx.click();
          }}
          className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs"
        >
          Load Solution
        </button>
      </div>

      {showHint && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 p-3 text-xs text-amber-200">
          {mission.hint}
        </div>
      )}

      {result && result.ok && (
        <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-3 space-y-2">
          {result.planLines && result.planLines.length > 0 && (
            <div className="text-[11px] font-mono text-indigo-300 space-y-0.5">
              {result.planLines.map((p, i) => (
                <div key={i}>Plan: {p}</div>
              ))}
            </div>
          )}
          {result.columns && result.rows ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px] font-mono-code">
                <thead className="text-slate-400 border-b border-slate-800">
                  <tr>
                    {result.columns.map((c) => (
                      <th key={c} className="pr-3 py-1">{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50 text-slate-200">
                  {result.rows.slice(0, 6).map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="pr-3 py-1 whitespace-nowrap">
                          {cell === null ? 'NULL' : String(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <pre className="text-[11px] font-mono-code text-emerald-200 overflow-x-auto">
              {result.textOutput}
            </pre>
          )}
        </div>
      )}

      <FeedbackBanner status={status} explanation={mission.explanation} errorMsg={errorMsg} xp={mission.xp} />
    </div>
  );
};
