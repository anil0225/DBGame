export type TrackId = 'sql' | 'redis' | 'mongodb' | 'nosql' | 'graph' | 'search';

export type Tier = 1 | 2 | 3;

export type Visual3DArchetype =
  | 'btree'
  | 'mvcc'
  | 'redis-memory'
  | 'redis-cluster'
  | 'mongo-pipeline'
  | 'mongo-shards'
  | 'lsm-tree'
  | 'hash-ring'
  | 'graph-mesh'
  | 'inverted-index'
  | 'vector-hnsw';

export interface TrackTheme {
  accentHex: string;
  secondaryHex: string;
  glow1: string;
  glow2: string;
  glow3: string;
  borderRgba: string;
  shadowRgba: string;
  badgeClass: string;
  gradientClass: string;
}

export interface TrackMeta {
  id: TrackId;
  slug: string;
  name: string;
  shortName: string;
  tagline: string;
  subtitle: string;
  description: string;
  category: string;
  sandboxLabel: string;
  sandboxBadge: string;
  engineHighlights: string[];
  theme: TrackTheme;
}

export interface SimulatorStep {
  id: string;
  title: string;
  activeLines: number[];
  narrative: string;
  metrics: {
    label: string;
    value: string;
    tone?: 'cyan' | 'purple' | 'emerald' | 'amber' | 'rose';
  }[];
  visualCue: string;
}

export interface PredictMission {
  id: string;
  kind: 'predict';
  title: string;
  prompt: string;
  code: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  xp: number;
}

export interface FillBlankMission {
  id: string;
  kind: 'fill-blank';
  title: string;
  prompt: string;
  codeTemplate: string;
  blanks: {
    answer: string;
    hint: string;
  }[];
  tokenBank: string[];
  explanation: string;
  xp: number;
}

export interface BugFixMission {
  id: string;
  kind: 'bug-fix';
  title: string;
  prompt: string;
  codeLines: string[];
  bugLineIndex: number;
  fixes: {
    code: string;
    label: string;
    isCorrect: boolean;
  }[];
  explanation: string;
  xp: number;
}

export interface WireOrderMission {
  id: string;
  kind: 'wire-order';
  title: string;
  prompt: string;
  items: {
    id: string;
    label: string;
    detail: string;
  }[];
  correctOrder: string[];
  explanation: string;
  xp: number;
}

export interface SandboxQueryMission {
  id: string;
  kind: 'sandbox-query';
  title: string;
  prompt: string;
  starterQuery: string;
  solutionQuery: string;
  hint: string;
  /** Keywords or expected output token checks evaluated against live sandbox execution */
  validation: {
    mustContainOutput?: string[];
    mustMatchRowCount?: number;
    mustContainQueryTokens?: string[];
    minResultCount?: number;
  };
  explanation: string;
  xp: number;
}

export type Mission =
  | PredictMission
  | FillBlankMission
  | BugFixMission
  | WireOrderMission
  | SandboxQueryMission;

export interface BossShield {
  id: string;
  name: string;
  category: 'Correctness' | 'Edge Cases' | 'Scale & Internals';
  prompt: string;
  code?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface WorldBoss {
  id: string;
  name: string;
  title: string;
  flavor: string;
  xpReward: number;
  shields: [BossShield, BossShield, BossShield];
}

export interface RecallCard {
  id: string;
  trackId: TrackId;
  worldId: string;
  question: string;
  codeSnippet?: string;
  answer: string;
  memoryHook: string;
}

export interface CodexEntry {
  heading: string;
  summary: string;
  bullets: string[];
  snippet?: string;
  trap?: string;
}

export interface CrisisIncident {
  id: string;
  trackId: TrackId;
  severity: 'SEV-1' | 'SEV-2';
  title: string;
  symptom: string;
  metricAlert: string;
  options: string[];
  correctIndex: number;
  resolutionNote: string;
}

export interface WorldDefinition {
  id: string;
  trackId: TrackId;
  order: number;
  tier: Tier;
  name: string;
  subtitle: string;
  summary: string;
  archetype3D: Visual3DArchetype;
  accentColor: string;
  simulatorCode: string;
  simulatorSteps: SimulatorStep[];
  sandboxPresetQuery: string;
  sandboxGoalTip: string;
  missions: Mission[];
  boss: WorldBoss;
  recallCards: RecallCard[];
  codex: CodexEntry[];
}

export interface TrackCurriculum {
  meta: TrackMeta;
  worlds: WorldDefinition[];
  crises: CrisisIncident[];
  starterSamples: { label: string; query: string }[];
}

export interface WorldTool {
  id: string;
  worldId: string;
  trackId: TrackId;
  name: string;
  icon: 'compass' | 'shield' | 'zap' | 'key' | 'layers' | 'flame' | 'radar' | 'cpu';
  unlockStepIndex: number;
  tagline: string;
  beginnerRule: string;
  formulaOrSyntax: string;
  sandboxSnippet?: string;
  countersBossShieldCategory: 'Correctness' | 'Edge Cases' | 'Scale & Internals';
}

export interface WorldProgress {
  simulatorCompleted: boolean;
  completedMissionIds: string[];
  bossDefeated: boolean;
  masteredAt?: number;
  veteranBypass?: boolean;
}

export interface CardReviewState {
  cardId: string;
  trackId: TrackId;
  worldId: string;
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  nextReviewAt: number;
  lastReviewedAt: number;
}

export interface PlayerState {
  version: number;
  xp: number;
  streakDays: number;
  lastActiveDate: string;
  worlds: Record<string, WorldProgress>;
  earnedTools: string[];
  reviews: Record<string, CardReviewState>;
  crisisHighScores: Partial<Record<TrackId, number>>;
  sandboxRuns: number;
  settings: {
    soundEnabled: boolean;
    freeRoam: boolean;
    quality3D: 'ultra' | 'lite';
    simulatedDaysOffset: number;
  };
}

export interface SandboxExecutionResult {
  ok: boolean;
  columns?: string[];
  rows?: (string | number | boolean | null)[][];
  textOutput?: string;
  jsonOutput?: unknown;
  planLines?: string[];
  meta?: Record<string, string | number>;
  error?: string;
  durationMs: number;
}
