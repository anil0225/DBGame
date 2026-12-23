import React, { useEffect, useState } from 'react';
import { CheckCircle2, Cpu, Play, RotateCcw, Sparkles, Terminal, XCircle } from 'lucide-react';
import { resetTrackSandbox, runTrackSandbox } from '../engine/sandboxes';
import { SQL_SCHEMA_SUMMARY } from '../engine/sandboxes/sqlSandbox';
import { sfx } from '../engine/sfx';
import { useGame } from '../store/useGameStore';
import { SandboxExecutionResult, TrackId } from '../types/game';

interface SandboxPanelProps {
  trackId: TrackId;
  initialQuery: string;
  samples?: { label: string; query: string }[];
  goalTip?: string;
  sandboxLabel: string;
  accentHex: string;
  injectedQuery?: { text: string; seq: number } | null;
}

export const SandboxPanel: React.FC<SandboxPanelProps> = ({
  trackId,
  initialQuery,
  samples = [],
  goalTip,
  sandboxLabel,
  accentHex,
  injectedQuery,
}) => {
  const { dispatch } = useGame();
  const [query, setQuery] = useState(initialQuery);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SandboxExecutionResult | null>(null);

  useEffect(() => {
    if (injectedQuery && injectedQuery.seq > 0) {
      setQuery(injectedQuery.text);
    }
  }, [injectedQuery]);

  const handleRun = async () => {
    setRunning(true);
    sfx.run();
    const res = await runTrackSandbox(trackId, query);
    setResult(res);
    setRunning(false);
    if (res.ok) {
      dispatch({ type: 'RECORD_SANDBOX_RUN', bonusXp: 5 });
    } else {
      sfx.error();
    }
  };

  const handleReset = async () => {
    await resetTrackSandbox(trackId);
    setResult(null);
    sfx.click();
  };

  return (
    <div className="space-y-4">
      <div className="glass-panel rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4" style={{ color: accentHex }} />
            <h3 className="text-sm font-bold text-white">{sandboxLabel}</h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-400/30">
              100% In-Browser · Zero Backend
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-xs text-slate-300 border border-slate-700"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Seed Data
            </button>
            <button
              type="button"
              onClick={handleRun}
              disabled={running}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold text-slate-950 transition-transform active:scale-95 disabled:opacity-60"
              style={{ backgroundColor: accentHex }}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {running ? 'Running...' : 'Run Query'}
            </button>
          </div>
        </div>

        {goalTip && (
          <div className="text-xs text-slate-300 bg-slate-900/80 border border-slate-800 rounded-xl px-3 py-2 flex items-start gap-2">
            <Sparkles className="w-3.5 h-3.5 mt-0.5 shrink-0 text-amber-300" />
            <span>{goalTip}</span>
          </div>
        )}

        {samples.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {samples.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => {
                  setQuery(s.query);
                  sfx.click();
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-700/80 hover:border-cyan-400/60 text-[11px] text-slate-300 transition-colors"
              >
                {s.label}
              </button>
            ))}
          </div>
        )}

        {trackId === 'sql' && (
          <div className="flex flex-wrap gap-1.5 text-[10px] font-mono text-slate-400">
            {SQL_SCHEMA_SUMMARY.map((tbl) => (
              <span key={tbl} className="px-2 py-0.5 rounded bg-slate-900/90 border border-slate-800">
                {tbl}
              </span>
            ))}
          </div>
        )}

        <textarea
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
              e.preventDefault();
              handleRun();
            }
          }}
          rows={6}
          spellCheck={false}
          className="w-full rounded-xl bg-[#070b14] border border-slate-700/80 focus:border-cyan-400/70 focus:outline-none p-3 font-mono-code text-xs sm:text-sm text-cyan-100 leading-relaxed resize-y"
          placeholder="Write your query or command here... (Cmd/Ctrl + Enter to run)"
        />
      </div>

      {/* Results Panel */}
      {result && (
        <div className="glass-panel rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {result.ok ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <XCircle className="w-4 h-4 text-rose-400" />
              )}
              <span className={`text-xs font-bold ${result.ok ? 'text-emerald-300' : 'text-rose-300'}`}>
                {result.ok ? 'Execution Succeeded' : 'Execution Error'}
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                {result.durationMs} ms
              </span>
            </div>
            {result.meta && (
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(result.meta).map(([k, v]) => (
                  <span
                    key={k}
                    className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] font-mono text-slate-300"
                  >
                    {k}: <strong className="text-white">{String(v)}</strong>
                  </span>
                ))}
              </div>
            )}
          </div>

          {result.error && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 p-3 text-xs font-mono text-rose-200">
              {result.error}
            </div>
          )}

          {result.planLines && result.planLines.length > 0 && (
            <div className="rounded-xl bg-indigo-500/10 border border-indigo-400/30 p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-indigo-300">
                <Cpu className="w-3.5 h-3.5" />
                Execution Plan & Engine Telemetry
              </div>
              {result.planLines.map((line, i) => (
                <div key={i} className="text-xs font-mono text-indigo-100">
                  → {line}
                </div>
              ))}
            </div>
          )}

          {result.textOutput && !result.columns && (
            <pre className="rounded-xl bg-[#070b14] border border-slate-800 p-3 text-xs font-mono-code text-emerald-200 overflow-x-auto max-h-80">
              {result.textOutput}
            </pre>
          )}

          {result.textOutput && result.columns && (
            <pre className="rounded-xl bg-[#070b14] border border-slate-800 p-3 text-xs font-mono-code text-cyan-200 overflow-x-auto max-h-56">
              {result.textOutput}
            </pre>
          )}

          {result.columns && result.rows && (
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-xs font-mono-code">
                <thead className="bg-slate-900/95 text-slate-300 border-b border-slate-800">
                  <tr>
                    {result.columns.map((c) => (
                      <th key={c} className="px-3 py-2 font-semibold whitespace-nowrap">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 bg-slate-950/60">
                  {result.rows.length === 0 ? (
                    <tr>
                      <td colSpan={result.columns.length} className="px-3 py-4 text-center text-slate-500">
                        (0 rows)
                      </td>
                    </tr>
                  ) : (
                    result.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-900/50">
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-3 py-2 text-slate-200 whitespace-nowrap max-w-xs truncate">
                            {cell === null ? <span className="text-slate-500 italic">NULL</span> : String(cell)}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
