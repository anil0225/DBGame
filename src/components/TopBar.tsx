import React, { useState } from 'react';
import {
  BookOpen,
  Brain,
  ChevronDown,
  CloudUpload,
  Database,
  Flame,
  Home,
  Radar,
  Siren,
  Sparkles,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { TRACK_LIST, TRACKS_META } from '../data/tracksMeta';
import { getHubUrl, getTrackUrl } from '../engine/routes';
import { sfx } from '../engine/sfx';
import { getPlayerLevel, useGame } from '../store/useGameStore';
import { TrackId } from '../types/game';

interface TopBarProps {
  currentTrack?: TrackId;
  dueRecallCount: number;
  onOpenRecall?: () => void;
  onOpenCodex?: () => void;
  onOpenRadar?: () => void;
  onOpenCrisis?: () => void;
  onOpenStory?: () => void;
  onOpenArsenal?: () => void;
  earnedToolCount?: number;
  totalToolCount?: number;
  onOpenSnapshot: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentTrack,
  dueRecallCount,
  onOpenRecall,
  onOpenCodex,
  onOpenRadar,
  onOpenCrisis,
  onOpenStory,
  onOpenArsenal,
  earnedToolCount = 0,
  totalToolCount = 0,
  onOpenSnapshot,
}) => {
  const { state, dispatch } = useGame();
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const lvl = getPlayerLevel(state.xp);
  const meta = currentTrack ? TRACKS_META[currentTrack] : null;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/88 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 h-14 flex items-center justify-between gap-2">
        {/* Left: Brand + Separate-Link DB Switcher */}
        <div className="flex items-center gap-2 min-w-0">
          <a
            href={getHubUrl(currentTrack)}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-cyan-400/50 transition-colors shrink-0"
            title="DBGame Hub — All 6 Databases"
          >
            <Database className="w-4 h-4 text-cyan-400" />
            <span className="font-display font-bold text-sm tracking-tight text-white">
              DB<span className="text-cyan-400">GAME</span>
            </span>
          </a>

          {/* Direct DB Realm Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                sfx.click();
                setSwitcherOpen((v) => !v);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900/80 border border-slate-700/80 hover:border-slate-500 text-xs font-semibold text-slate-200 transition-colors"
            >
              {meta ? (
                <>
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: meta.theme.accentHex }}
                  />
                  <span className="truncate max-w-[115px] sm:max-w-[170px]">{meta.shortName}</span>
                </>
              ) : (
                <>
                  <Home className="w-3.5 h-3.5 text-cyan-400" />
                  <span>All 6 Databases</span>
                </>
              )}
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {switcherOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setSwitcherOpen(false)}
                />
                <div className="absolute left-0 mt-2 w-72 rounded-2xl glass-panel border border-slate-700/80 p-2 shadow-2xl z-50">
                  <a
                    href={getHubUrl(currentTrack)}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors mb-1 ${
                      !currentTrack
                        ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/30'
                        : 'text-slate-300 hover:bg-slate-800/80'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Home className="w-3.5 h-3.5 text-cyan-400" />
                      DBGame Central Hub
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">/</span>
                  </a>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 px-3 py-1">
                    Dedicated DB Landing Pages
                  </div>
                  {TRACK_LIST.map((t) => {
                    const isHere = currentTrack === t.id;
                    return (
                      <a
                        key={t.id}
                        href={getTrackUrl(t.id, currentTrack)}
                        className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors ${
                          isHere
                            ? 'bg-slate-800/90 text-white border border-slate-600/80'
                            : 'text-slate-300 hover:bg-slate-800/70'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: t.theme.accentHex }}
                          />
                          <span className="truncate font-semibold">{t.shortName}</span>
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 shrink-0">
                          /{t.slug}/
                        </span>
                      </a>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Center/Right: Action buttons (Desktop) */}
        <div className="hidden md:flex items-center gap-1.5">
          {onOpenStory && (
            <button
              type="button"
              onClick={() => {
                sfx.click();
                onOpenStory();
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-indigo-500/15 border border-indigo-400/35 text-indigo-200 hover:bg-indigo-500/25 text-xs font-semibold transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Story
            </button>
          )}
          {onOpenArsenal && (
            <button
              type="button"
              onClick={() => {
                sfx.click();
                onOpenArsenal();
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 hover:bg-amber-500/25 text-xs font-semibold transition-colors"
              title="Open Earned Database Toolbelt Arsenal"
            >
              <Wrench className="w-3.5 h-3.5" />
              Tools
              <span className="px-1.5 py-0.2 rounded-full bg-amber-400/25 text-amber-100 text-[10px] font-mono font-bold">
                {earnedToolCount}/{totalToolCount}
              </span>
            </button>
          )}
          {onOpenCrisis && (
            <button
              type="button"
              onClick={() => {
                sfx.click();
                onOpenCrisis();
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-rose-500/15 border border-rose-400/35 text-rose-200 hover:bg-rose-500/25 text-xs font-semibold transition-colors"
            >
              <Siren className="w-3.5 h-3.5" />
              60s Crisis
            </button>
          )}
          {onOpenRecall && (
            <button
              type="button"
              onClick={() => {
                sfx.click();
                onOpenRecall();
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-200 hover:bg-amber-500/25 text-xs font-semibold transition-colors"
            >
              <Brain className="w-3.5 h-3.5" />
              Recall
              {dueRecallCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 text-[10px] font-bold">
                  {dueRecallCount}
                </span>
              )}
            </button>
          )}
          {onOpenRadar && (
            <button
              type="button"
              onClick={() => {
                sfx.click();
                onOpenRadar();
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700/80 text-slate-200 hover:border-cyan-400/50 text-xs font-semibold transition-colors"
            >
              <Radar className="w-3.5 h-3.5 text-cyan-400" />
              Radar
            </button>
          )}
          {onOpenCodex && (
            <button
              type="button"
              onClick={() => {
                sfx.click();
                onOpenCodex();
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700/80 text-slate-200 hover:border-emerald-400/50 text-xs font-semibold transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
              Codex
            </button>
          )}
        </div>

        {/* Right: XP, Streak, Snapshot, Sound */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-xl bg-slate-900/90 border border-slate-800 text-xs">
            <span className="flex items-center gap-1 text-amber-300 font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              {state.xp} XP
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-cyan-300 font-mono text-[11px]">Lv.{lvl.level}</span>
            <span className="text-slate-600">|</span>
            <span className="flex items-center gap-0.5 text-orange-300 font-semibold">
              <Flame className="w-3.5 h-3.5" />
              {state.streakDays}d
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              sfx.click();
              onOpenSnapshot();
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700/80 hover:border-cyan-400/50 text-xs font-semibold text-slate-200"
            title="Cross-Device Snapshot Sync (JSON / DBG1 code)"
          >
            <CloudUpload className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden lg:inline">Sync</span>
          </button>

          <button
            type="button"
            onClick={() => dispatch({ type: 'TOGGLE_SOUND' })}
            className="p-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-600 text-slate-300"
            title={state.settings.soundEnabled ? 'Mute SFX' : 'Enable SFX'}
          >
            {state.settings.soundEnabled ? (
              <Volume2 className="w-4 h-4 text-cyan-300" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-500" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
