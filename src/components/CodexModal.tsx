import React from 'react';
import { AlertTriangle, BookOpen, Download, X } from 'lucide-react';
import { TrackCurriculum } from '../types/game';
import { CodeBlock } from './CodeBlock';

interface CodexModalProps {
  open: boolean;
  curriculum: TrackCurriculum;
  onClose: () => void;
}

export const CodexModal: React.FC<CodexModalProps> = ({ open, curriculum, onClose }) => {
  if (!open) return null;

  const exportMarkdown = () => {
    const lines: string[] = [
      `# ${curriculum.meta.name} — Cheat Codex`,
      '',
      curriculum.meta.description,
      '',
    ];
    for (const w of curriculum.worlds) {
      lines.push(`## World ${w.order}: ${w.name}`);
      for (const c of w.codex) {
        lines.push(`### ${c.heading}`);
        lines.push(c.summary);
        c.bullets.forEach((b) => lines.push(`- ${b}`));
        if (c.snippet) {
          lines.push('', '```', c.snippet, '```');
        }
        if (c.trap) {
          lines.push(`> **Production Trap:** ${c.trap}`);
        }
        lines.push('');
      }
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dbgame-${curriculum.meta.slug}-codex.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-3xl max-h-[88vh] glass-panel rounded-3xl border border-emerald-500/35 flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-base font-display font-bold text-white">
                {curriculum.meta.shortName} Cheat Codex
              </h2>
              <p className="text-[11px] text-slate-400">
                Production patterns, syntax cheat sheets & outage traps across all 6 worlds
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={exportMarkdown}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 text-xs font-semibold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Export .md
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {curriculum.worlds.map((w) => (
            <div key={w.id} className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <span
                  className="w-6 h-6 rounded-lg text-xs font-mono font-bold text-slate-950 flex items-center justify-center"
                  style={{ backgroundColor: w.accentColor }}
                >
                  {w.order}
                </span>
                <h3 className="text-sm sm:text-base font-bold text-white">{w.name}</h3>
              </div>

              {w.codex.map((entry, idx) => (
                <div key={idx} className="space-y-2">
                  <div className="text-xs font-semibold text-cyan-300">{entry.heading}</div>
                  <ul className="space-y-1 text-xs text-slate-300 list-disc pl-5">
                    {entry.bullets.map((b, bi) => (
                      <li key={bi}>{b}</li>
                    ))}
                  </ul>
                  {entry.snippet && <CodeBlock code={entry.snippet} />}
                  {entry.trap && (
                    <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs text-rose-200 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                      <span>
                        <strong>Trap:</strong> {entry.trap}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
