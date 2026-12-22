import React from 'react';

interface CodeBlockProps {
  code: string;
  activeLines?: number[];
  title?: string;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({ code, activeLines = [], title }) => {
  const lines = code.trimEnd().split('\n');
  const activeSet = new Set(activeLines);

  return (
    <div className="rounded-xl overflow-hidden border border-slate-800 bg-[#070b14]">
      {title && (
        <div className="px-3 py-1.5 border-b border-slate-800/80 bg-slate-900/70 flex items-center justify-between">
          <span className="text-[11px] font-mono text-slate-400">{title}</span>
          <div className="flex gap-1.5">
            <span className="w-2 h-2 rounded-full bg-rose-500/60" />
            <span className="w-2 h-2 rounded-full bg-amber-500/60" />
            <span className="w-2 h-2 rounded-full bg-emerald-500/60" />
          </div>
        </div>
      )}
      <pre className="p-3 overflow-x-auto text-xs sm:text-[13px] leading-relaxed font-mono-code text-slate-200">
        {lines.map((line, idx) => {
          const lineNum = idx + 1;
          const isActive = activeSet.has(lineNum);
          return (
            <div
              key={idx}
              className={`flex gap-3 px-2 -mx-2 rounded transition-colors ${
                isActive ? 'bg-cyan-500/15 border-l-2 border-cyan-400 text-cyan-100' : ''
              }`}
            >
              <span className="w-5 text-right select-none text-slate-600 shrink-0">{lineNum}</span>
              <span className="whitespace-pre">{line || ' '}</span>
            </div>
          );
        })}
      </pre>
    </div>
  );
};
