import React, { useState } from 'react';
import { Check, CloudUpload, Copy, Download, Merge, RefreshCw, Trash2, X } from 'lucide-react';
import { createSnapshotEnvelope, encodeSyncCode, parseSnapshotInput } from '../engine/snapshot';
import { sfx } from '../engine/sfx';
import { useGame } from '../store/useGameStore';

interface SnapshotModalProps {
  open: boolean;
  onClose: () => void;
}

export const SnapshotModal: React.FC<SnapshotModalProps> = ({ open, onClose }) => {
  const { state, dispatch } = useGame();
  const [importText, setImportText] = useState('');
  const [copied, setCopied] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (!open) return null;

  const handleCopyCode = () => {
    const code = encodeSyncCode(state);
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    sfx.click();
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadJson = () => {
    const env = createSnapshotEnvelope(state);
    const blob = new Blob([JSON.stringify(env, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dbgame-snapshot-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    sfx.click();
  };

  const handleApply = (mode: 'merge' | 'replace') => {
    const parsed = parseSnapshotInput(importText);
    if (!parsed.ok) {
      setStatusMsg({ ok: false, text: parsed.error });
      sfx.error();
      return;
    }
    if (mode === 'merge') {
      dispatch({ type: 'MERGE_SNAPSHOT', incoming: parsed.envelope.state });
      setStatusMsg({ ok: true, text: 'Smart Merge applied — combined best progress across all 6 databases!' });
    } else {
      dispatch({ type: 'REPLACE_SNAPSHOT', incoming: parsed.envelope.state });
      setStatusMsg({ ok: true, text: 'Local progress replaced with imported snapshot.' });
    }
    sfx.success();
    setImportText('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-xl glass-panel rounded-3xl border border-cyan-500/35 overflow-hidden shadow-2xl">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <CloudUpload className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="text-base font-display font-bold text-white">
                Portable Cross-Device Progress Sync
              </h2>
              <p className="text-[11px] text-slate-400">
                100% local-first · Shared across all 6 database landing pages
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

        <div className="p-5 space-y-5">
          {/* Export */}
          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-cyan-300">
              Export Current Progress ({state.xp} XP · {Object.keys(state.worlds).length} active worlds)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyCode}
                className="px-4 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied DBG1 Sync Code!' : 'Copy DBG1 Sync Code'}
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                Download .json Snapshot
              </button>
            </div>
          </div>

          {/* Import */}
          <div className="space-y-2 pt-3 border-t border-slate-800">
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              Restore / Smart Merge From Another Device
            </div>
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              rows={3}
              placeholder="Paste a DBG1:... sync code or snapshot JSON here..."
              className="w-full rounded-xl bg-[#070b14] border border-slate-700 p-2.5 font-mono text-xs text-slate-200 focus:outline-none focus:border-cyan-400"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!importText.trim()}
                onClick={() => handleApply('merge')}
                className="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-xs font-bold flex items-center gap-1.5 disabled:opacity-40"
              >
                <Merge className="w-3.5 h-3.5" />
                Smart Merge
              </button>
              <button
                type="button"
                disabled={!importText.trim()}
                onClick={() => handleApply('replace')}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Replace All
              </button>
            </div>
            {statusMsg && (
              <div
                className={`rounded-xl px-3 py-2 text-xs border ${
                  statusMsg.ok
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                    : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                }`}
              >
                {statusMsg.text}
              </div>
            )}
          </div>

          {/* Danger Zone */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-500">Want a fresh campaign?</span>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Reset all local DBGame progress across all 6 databases?')) {
                  dispatch({ type: 'RESET_PROGRESS' });
                  setStatusMsg({ ok: true, text: 'Progress reset.' });
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Reset Progress
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
