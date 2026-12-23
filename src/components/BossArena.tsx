import React, { useState } from 'react';
import { CheckCircle2, Shield, ShieldAlert, Skull, Sparkles, Trophy, XCircle } from 'lucide-react';
import { REALM_STORIES } from '../data/storyCampaign';
import { getToolsForWorld } from '../data/worldTools';
import { sfx } from '../engine/sfx';
import { Boss3DStage } from '../scene/Boss3DStage';
import { useGame } from '../store/useGameStore';
import { TrackId, WorldBoss } from '../types/game';
import { CodeBlock } from './CodeBlock';
import { ToolbeltBar } from './ToolbeltBar';

interface BossArenaProps {
  trackId: TrackId;
  worldId: string;
  boss: WorldBoss;
  alreadyDefeated: boolean;
  accentHex: string;
  onDefeat: (xp: number) => void;
  onGoLearn: () => void;
}

export const BossArena: React.FC<BossArenaProps> = ({
  trackId,
  worldId,
  boss,
  alreadyDefeated,
  accentHex,
  onDefeat,
  onGoLearn,
}) => {
  const { state } = useGame();
  const banter = REALM_STORIES[trackId].bossBanter;
  const worldTools = getToolsForWorld(worldId);

  const [brokenShields, setBrokenShields] = useState<Record<string, boolean>>(() =>
    alreadyDefeated
      ? Object.fromEntries(boss.shields.map((s) => [s.id, true]))
      : {}
  );
  const [activeIdx, setActiveIdx] = useState(0);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [lastExplanation, setLastExplanation] = useState<string | null>(null);
  const [combatEvent, setCombatEvent] = useState<{
    type: 'intro' | 'crack' | 'deflect' | 'victory';
    seq: number;
  }>({ type: alreadyDefeated ? 'victory' : 'intro', seq: 0 });
  const [dialogueLine, setDialogueLine] = useState<string>(
    alreadyDefeated ? banter.onDefeat : banter.intro
  );

  const brokenTuple: [boolean, boolean, boolean] = [
    Boolean(brokenShields[boss.shields[0].id]),
    Boolean(brokenShields[boss.shields[1].id]),
    Boolean(brokenShields[boss.shields[2].id]),
  ];
  const brokenCount = brokenTuple.filter(Boolean).length;
  const defeated = alreadyDefeated || brokenCount === boss.shields.length;
  const activeShield = boss.shields[activeIdx];

  const handleAnswer = (optIdx: number) => {
    if (brokenShields[activeShield.id]) return;
    if (optIdx === activeShield.correctIndex) {
      const next = { ...brokenShields, [activeShield.id]: true };
      setBrokenShields(next);
      setWrongIdx(null);
      setLastExplanation(activeShield.explanation);
      const nextBrokenCount = boss.shields.filter((s) => next[s.id]).length;
      if (nextBrokenCount === boss.shields.length) {
        sfx.bossVictory();
        setDialogueLine(banter.onDefeat);
        setCombatEvent((e) => ({ type: 'victory', seq: e.seq + 1 }));
        onDefeat(boss.xpReward);
      } else {
        sfx.bossHit();
        setDialogueLine(banter.onCrack);
        setCombatEvent((e) => ({ type: 'crack', seq: e.seq + 1 }));
        const nextUnbroken = boss.shields.findIndex((s) => !next[s.id]);
        if (nextUnbroken >= 0) {
          window.setTimeout(() => setActiveIdx(nextUnbroken), 800);
        }
      }
    } else {
      setWrongIdx(optIdx);
      setDialogueLine(banter.onDeflect);
      setCombatEvent((e) => ({ type: 'deflect', seq: e.seq + 1 }));
      sfx.error();
    }
  };

  return (
    <div className="space-y-4">
      {/* Real-Engine 3D Boss Combat Arena */}
      <Boss3DStage
        bossName={boss.name}
        accentColor={accentHex}
        quality={state.settings.quality3D}
        shieldsBroken={brokenTuple}
        defeated={defeated}
        lastEvent={combatEvent}
        dialogueLine={dialogueLine}
      />

      {/* Boss Header + 3-Shield Selector */}
      <div className="rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-rose-950/60 via-slate-900/95 to-slate-950 border border-rose-500/35 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center shrink-0">
              {defeated ? (
                <Trophy className="w-6 h-6 text-amber-300" />
              ) : (
                <Skull className="w-6 h-6 text-rose-400" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-display font-bold text-white">
                  {boss.name}
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/15 text-amber-300 border border-amber-400/35">
                  +{boss.xpReward} XP
                </span>
              </div>
              <p className="text-xs text-rose-200/80">
                {boss.title} — {boss.flavor}
              </p>
            </div>
          </div>

          <div className="text-right">
            <div className="text-[11px] font-mono text-slate-400">Fresnel Energy Shields</div>
            <div className="text-sm font-bold text-white">
              {3 - brokenCount} / 3 Active
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {boss.shields.map((sh, idx) => {
            const isBroken = Boolean(brokenShields[sh.id]);
            const isCurrent = idx === activeIdx;
            return (
              <button
                key={sh.id}
                type="button"
                onClick={() => {
                  setActiveIdx(idx);
                  setWrongIdx(null);
                  sfx.click();
                }}
                className={`p-2.5 rounded-xl border text-left transition-all flex items-center gap-2 ${
                  isBroken
                    ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                    : isCurrent
                      ? 'bg-rose-500/20 border-rose-400 text-white'
                      : 'bg-slate-900/75 border-slate-700/80 text-slate-300 hover:border-slate-500'
                }`}
              >
                {isBroken ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <Shield className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="text-[10px] font-mono uppercase tracking-wider opacity-75">
                    {sh.category}
                  </div>
                  <div className="text-xs font-bold truncate">{sh.name}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Earned Toolbelt with Shield-Counter Highlights */}
      <ToolbeltBar
        worldTools={worldTools}
        earnedToolIds={state.earnedTools}
        accentHex={accentHex}
        contextLabel="Boss Combat"
        activeBossCategory={activeShield.category}
        onGoLearn={onGoLearn}
      />

      {/* Active Shield Tactical Strike */}
      <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4" style={{ color: accentHex }} />
            <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
              Shield {activeIdx + 1} · {activeShield.category}
            </span>
          </div>
          {brokenShields[activeShield.id] && (
            <span className="text-xs font-bold text-emerald-300 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              Shield Shattered!
            </span>
          )}
        </div>

        <p className="text-sm sm:text-base font-medium text-white leading-relaxed">
          {activeShield.prompt}
        </p>

        {activeShield.code && <CodeBlock code={activeShield.code} />}

        <div className="space-y-2">
          {activeShield.options.map((opt, idx) => {
            const isSolved = Boolean(brokenShields[activeShield.id]);
            const isCorrectOpt = isSolved && idx === activeShield.correctIndex;
            const isWrongOpt = wrongIdx === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleAnswer(idx)}
                disabled={isSolved}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-all flex items-start gap-2.5 ${
                  isCorrectOpt
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-100'
                    : isWrongOpt
                      ? 'bg-rose-500/20 border-rose-400 text-rose-100'
                      : 'bg-slate-900/80 border-slate-700/80 hover:border-rose-400/70 hover:bg-slate-800 text-slate-200'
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

        {wrongIdx !== null && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-400/40 p-3 text-xs text-rose-200 flex items-center gap-2">
            <XCircle className="w-4 h-4 shrink-0" />
            Fresnel dome deflected your strike — recalibrate your architecture and fire again!
          </div>
        )}

        {(brokenShields[activeShield.id] || lastExplanation) && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 p-3 text-xs text-emerald-100 leading-relaxed">
            <strong className="text-emerald-300">Tactical Breakdown: </strong>
            {brokenShields[activeShield.id] ? activeShield.explanation : lastExplanation}
          </div>
        )}

        {defeated && (
          <div className="rounded-xl bg-amber-500/15 border border-amber-400/45 p-3.5 text-sm text-amber-100 flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-amber-300 shrink-0" />
            <span>
              <strong>Boss Titan Obliterated!</strong> All 3 Fresnel domes shattered — World Mastered and SM-2 Recall Cards unlocked.
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
