import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Terminal } from 'lucide-react';
import { getTrackCurriculum } from '../data';
import { TRACK_LIST } from '../data/tracksMeta';
import { getToolsForTrack } from '../data/worldTools';
import { getHubUrl, getTrackUrl } from '../engine/routes';
import { sfx } from '../engine/sfx';
import { GameProvider, useGame } from '../store/useGameStore';
import { TrackId } from '../types/game';
import { ArsenalModal } from './ArsenalModal';
import { CodexModal } from './CodexModal';
import { CrisisBlitzModal } from './CrisisBlitzModal';
import { MobileBottomNav } from './MobileBottomNav';
import { RadarModal } from './RadarModal';
import { RecallModal } from './RecallModal';
import { SandboxPanel } from './SandboxPanel';
import { SnapshotModal } from './SnapshotModal';
import { StoryModal } from './StoryModal';
import { TopBar } from './TopBar';
import { TrackLandingHero } from './TrackLandingHero';
import { WorldWorkspace } from './WorldWorkspace';

interface TrackShellProps {
  trackId: TrackId;
}

const TrackShell: React.FC<TrackShellProps> = ({ trackId }) => {
  const curriculum = useMemo(() => getTrackCurriculum(trackId), [trackId]);
  const { state, effectiveNow } = useGame();

  const [view, setView] = useState<'landing' | 'world' | 'sandbox'>('landing');
  const [selectedWorldId, setSelectedWorldId] = useState<string>(curriculum.worlds[0].id);
  const [worldTab, setWorldTab] = useState<'visualize' | 'missions' | 'sandbox' | 'boss'>('visualize');

  const [showCrisis, setShowCrisis] = useState(false);
  const [showRecall, setShowRecall] = useState(false);
  const [showCodex, setShowCodex] = useState(false);
  const [showRadar, setShowRadar] = useState(false);
  const [showArsenal, setShowArsenal] = useState(false);
  const [showSnapshot, setShowSnapshot] = useState(false);
  const [showStory, setShowStory] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const key = `dbgame_story_seen_${trackId}`;
    if (!window.localStorage.getItem(key)) {
      window.localStorage.setItem(key, '1');
      return true;
    }
    return false;
  });

  // Apply per-database CSS custom properties for unique realm atmosphere
  useEffect(() => {
    const root = document.documentElement;
    const t = curriculum.meta.theme;
    root.style.setProperty('--realm-glow-1', t.glow1);
    root.style.setProperty('--realm-glow-2', t.glow2);
    root.style.setProperty('--realm-glow-3', t.glow3);
    root.style.setProperty('--realm-border', t.borderRgba);
    root.style.setProperty('--realm-shadow', t.shadowRgba);
  }, [curriculum]);

  const trackCards = useMemo(
    () => curriculum.worlds.flatMap((w) => w.recallCards),
    [curriculum]
  );

  const trackTools = useMemo(() => getToolsForTrack(trackId), [trackId]);
  const earnedTrackTools = useMemo(
    () => trackTools.filter((t) => state.earnedTools.includes(t.id)).length,
    [trackTools, state.earnedTools]
  );

  const dueRecallCount = useMemo(
    () =>
      trackCards.filter((c) => {
        const rev = state.reviews[c.id];
        return !rev || effectiveNow >= rev.nextReviewAt;
      }).length,
    [trackCards, state.reviews, effectiveNow]
  );

  const activeWorld =
    curriculum.worlds.find((w) => w.id === selectedWorldId) || curriculum.worlds[0];

  const handleOpenWorld = (
    worldId: string,
    tab: 'visualize' | 'missions' | 'sandbox' | 'boss' = 'visualize'
  ) => {
    setSelectedWorldId(worldId);
    setWorldTab(tab);
    setView('world');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen db-grid-bg text-slate-100 flex flex-col">
      <TopBar
        currentTrack={trackId}
        dueRecallCount={dueRecallCount}
        onOpenCrisis={() => setShowCrisis(true)}
        onOpenRecall={() => setShowRecall(true)}
        onOpenRadar={() => setShowRadar(true)}
        onOpenCodex={() => setShowCodex(true)}
        onOpenStory={() => setShowStory(true)}
        onOpenArsenal={() => setShowArsenal(true)}
        earnedToolCount={earnedTrackTools}
        totalToolCount={trackTools.length}
        onOpenSnapshot={() => setShowSnapshot(true)}
      />

      <main className="flex-1 pb-20 md:pb-8">
        {view === 'landing' && (
          <TrackLandingHero
            curriculum={curriculum}
            onSelectWorld={handleOpenWorld}
            onOpenSandbox={() => {
              setView('sandbox');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenCrisis={() => setShowCrisis(true)}
            onOpenStory={() => setShowStory(true)}
            onOpenArsenal={() => setShowArsenal(true)}
          />
        )}

        {view === 'world' && (
          <WorldWorkspace
            curriculum={curriculum}
            world={activeWorld}
            initialTab={worldTab}
            onBack={() => setView('landing')}
            onSelectWorld={(wid) => handleOpenWorld(wid, 'visualize')}
          />
        )}

        {view === 'sandbox' && (
          <div className="max-w-5xl mx-auto px-3 sm:px-5 py-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    sfx.click();
                    setView('landing');
                  }}
                  className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <h1 className="text-lg sm:text-2xl font-display font-bold text-white flex items-center gap-2">
                    <Terminal className="w-5 h-5" style={{ color: curriculum.meta.theme.accentHex }} />
                    {curriculum.meta.sandboxLabel}
                  </h1>
                  <p className="text-xs text-slate-400">
                    Experiment freely with real {curriculum.meta.shortName} queries & inspect execution plans live.
                  </p>
                </div>
              </div>
            </div>

            <SandboxPanel
              trackId={trackId}
              initialQuery={curriculum.starterSamples[0]?.query || activeWorld.sandboxPresetQuery}
              samples={curriculum.starterSamples}
              goalTip={activeWorld.sandboxGoalTip}
              sandboxLabel={curriculum.meta.sandboxLabel}
              accentHex={curriculum.meta.theme.accentHex}
            />
          </div>
        )}
      </main>

      {/* Footer: Direct Links to Other Separate DB Landing Pages */}
      <footer className="border-t border-slate-800/80 bg-slate-950/75 py-6 px-4 mb-14 md:mb-0">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="text-xs text-slate-400">
            <a href={getHubUrl(trackId)} className="text-cyan-400 hover:underline font-semibold">
              DBGame Hub
            </a>{' '}
            · Separate landing pages for every database track · 100% static & local-first
          </div>
          <div className="flex flex-wrap gap-2">
            {TRACK_LIST.map((t) => (
              <a
                key={t.id}
                href={getTrackUrl(t.id, trackId)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-colors ${
                  t.id === trackId
                    ? 'bg-slate-800 border-slate-600 text-white'
                    : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white hover:border-slate-600'
                }`}
              >
                /{t.slug}/
              </a>
            ))}
          </div>
        </div>
      </footer>

      <MobileBottomNav
        activeTab={view === 'sandbox' ? 'sandbox' : 'landing'}
        dueRecallCount={dueRecallCount}
        onSelectLanding={() => setView('landing')}
        onSelectSandbox={() => setView('sandbox')}
        onOpenCrisis={() => setShowCrisis(true)}
        onOpenRecall={() => setShowRecall(true)}
        onOpenCodex={() => setShowCodex(true)}
      />

      <CrisisBlitzModal
        open={showCrisis}
        trackId={trackId}
        trackName={curriculum.meta.shortName}
        incidents={curriculum.crises}
        onClose={() => setShowCrisis(false)}
      />
      <RecallModal
        open={showRecall}
        cards={trackCards}
        title={curriculum.meta.shortName}
        onClose={() => setShowRecall(false)}
      />
      <CodexModal open={showCodex} curriculum={curriculum} onClose={() => setShowCodex(false)} />
      <RadarModal
        open={showRadar}
        curriculum={curriculum}
        onJumpToWorld={(wid) => handleOpenWorld(wid, 'visualize')}
        onClose={() => setShowRadar(false)}
      />
      <ArsenalModal
        open={showArsenal}
        curriculum={curriculum}
        onJumpToWorld={(wid) => handleOpenWorld(wid, 'visualize')}
        onClose={() => setShowArsenal(false)}
      />
      <SnapshotModal open={showSnapshot} onClose={() => setShowSnapshot(false)} />
      <StoryModal
        open={showStory}
        trackId={trackId}
        accentHex={curriculum.meta.theme.accentHex}
        onClose={() => setShowStory(false)}
      />
    </div>
  );
};

export const TrackApp: React.FC<{ trackId: TrackId }> = ({ trackId }) => (
  <GameProvider>
    <TrackShell trackId={trackId} />
  </GameProvider>
);
