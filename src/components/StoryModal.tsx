import React, { useState } from 'react';
import { ArrowRight, BookOpen, Flame, Sparkles, X } from 'lucide-react';
import { REALM_STORIES, resolveArtUrl } from '../data/storyCampaign';
import { sfx } from '../engine/sfx';
import { TrackId } from '../types/game';

interface StoryModalProps {
  open: boolean;
  trackId: TrackId;
  accentHex: string;
  onClose: () => void;
  onBeginCampaign?: () => void;
}

export const StoryModal: React.FC<StoryModalProps> = ({
  open,
  trackId,
  accentHex,
  onClose,
  onBeginCampaign,
}) => {
  const [beatIdx, setBeatIdx] = useState(0);
  if (!open) return null;

  const chapter = REALM_STORIES[trackId];
  const bannerUrl = resolveArtUrl(chapter.bannerArtFile, true);
  const heroUrl = resolveArtUrl('hero-architect.jpg', true);
  const droneUrl = resolveArtUrl('companion-schema.jpg', true);
  const isLastBeat = beatIdx >= chapter.openingBeats.length - 1;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/88 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-2xl glass-panel rounded-3xl border border-cyan-400/40 overflow-hidden shadow-2xl">
        {/* Cinematic Realm Environment Banner */}
        <div className="relative h-52 sm:h-60 w-full overflow-hidden bg-slate-950">
          <img
            src={bannerUrl}
            alt={chapter.citadelName}
            className="w-full h-full object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090e1c] via-[#090e1c]/45 to-transparent" />

          <button
            type="button"
            onClick={onClose}
            className="absolute top-3.5 right-3.5 p-2 rounded-xl bg-slate-950/75 hover:bg-slate-900 border border-slate-700/80 text-slate-200"
            title="Close Chronicle"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="absolute bottom-4 left-5 right-5 space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-slate-950/80 border border-amber-400/45 text-[10px] font-mono uppercase tracking-widest text-amber-300 backdrop-blur-md">
              <BookOpen className="w-3 h-3" />
              {chapter.chapterBadge}
            </div>
            <h2 className="text-xl sm:text-2xl font-display font-bold text-white drop-shadow">
              {chapter.chapterTitle}
            </h2>
            <p className="text-xs text-rose-200/95 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span>{chapter.crisisThreat}</span>
            </p>
          </div>
        </div>

        {/* Character Dialogue Stage */}
        <div className="p-5 space-y-4">
          {/* Kael — Data Sovereign Speech */}
          <div className="flex items-start gap-3.5">
            <img
              src={heroUrl}
              alt={chapter.narratorName}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 shrink-0 shadow-lg"
              style={{ borderColor: accentHex }}
            />
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display text-sm sm:text-base font-bold text-white">
                  {chapter.narratorName}
                </span>
                <span className="text-[11px] font-mono text-cyan-300">
                  — {chapter.narratorTitle}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                “{chapter.openingBeats[beatIdx]}”
              </p>
              <div className="flex items-center gap-1.5 pt-1">
                {chapter.openingBeats.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setBeatIdx(i);
                      sfx.click();
                    }}
                    className={`h-1.5 rounded-full transition-all ${
                      i === beatIdx ? 'w-7 bg-cyan-400' : 'w-2 bg-slate-700 hover:bg-slate-500'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Schema-7 AI Companion Quip */}
          <div className="rounded-2xl bg-amber-500/10 border border-amber-400/35 p-3.5 flex items-start gap-3">
            <img
              src={droneUrl}
              alt="Schema-7"
              className="w-12 h-12 rounded-xl object-cover border border-amber-400/60 shrink-0 shadow"
            />
            <div className="text-xs text-amber-100 leading-relaxed">
              <span className="font-bold text-amber-300">Schema-7 (AI Familiar): </span>
              {chapter.companionQuip}
            </div>
          </div>

          {/* Objective + Action Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2 text-xs text-emerald-300 max-w-sm">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>
                <strong>Quest:</strong> {chapter.missionObjective}
              </span>
            </div>

            {!isLastBeat ? (
              <button
                type="button"
                onClick={() => {
                  setBeatIdx((b) => b + 1);
                  sfx.step();
                }}
                className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-white flex items-center gap-1.5"
              >
                Next Beat
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  sfx.success();
                  onClose();
                  onBeginCampaign?.();
                }}
                className="px-5 py-2.5 rounded-xl text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg transition-transform active:scale-95"
                style={{ backgroundColor: accentHex }}
              >
                Enter {chapter.citadelName}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
