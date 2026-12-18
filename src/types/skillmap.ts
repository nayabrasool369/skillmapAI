export type WorldId = 'algorithms' | 'web-craft' | 'ai-data' | 'systems';

export type LanguageCode = 'en-US' | 'es-ES' | 'fr-FR' | 'hi-IN' | 'ja-JP' | 'de-DE';

export type SkyEmotion = 'idle' | 'thinking' | 'speaking' | 'celebrating' | 'encouraging';

export type AppTab = 'explore' | 'worlds' | 'missions' | 'challenges' | 'showcase';

export interface StudentProfile {
  uid: string;
  displayName: string;
  preferredLanguage: LanguageCode;
  xp: number;
  level: number;
  streakDays: number;
  lastActiveDate: string;
  activeWorldId: WorldId;
  weeklyTargetXp: number;
  weeklyXpEarned: number;
  weekKey: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LearningGoal {
  id: string;
  ownerId: string;
  title: string;
  worldId: WorldId;
  targetHoursPerWeek: number;
  targetDate: string;
  status: 'active' | 'completed';
  progressPct: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DailyMission {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  worldId: WorldId;
  missionType: 'lesson' | 'challenge' | 'reflection';
  xpReward: number;
  targetCount: number;
  currentCount: number;
  status: 'active' | 'completed';
  dateKey: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SkillProgress {
  id: string;
  ownerId: string;
  worldId: WorldId;
  nodeId: string;
  status: 'in_progress' | 'mastered';
  quizScore: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChallengeSubmission {
  id: string;
  ownerId: string;
  challengeId: string;
  worldId: WorldId;
  code: string;
  passedTests: number;
  totalTests: number;
  status: 'attempted' | 'solved';
  xpAwarded: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  category: 'mastery' | 'consistency' | 'builder' | 'explorer';
  xpBonus: number;
}

export interface AchievementUnlock {
  id: string;
  ownerId: string;
  achievementId: string;
  title: string;
  category: 'mastery' | 'consistency' | 'builder' | 'explorer';
  unlockedAt?: unknown;
}

export interface ProjectShowcase {
  id: string;
  authorId: string;
  authorName: string;
  title: string;
  worldId: WorldId;
  summary: string;
  demoUrl?: string;
  codeSnippet?: string;
  tags: string[];
  aiCritiqueSummary?: string;
  likesCount: number;
  status: 'published' | 'archived';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SkillNodeQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface SkillNode {
  id: string;
  worldId: WorldId;
  title: string;
  subtitle: string;
  durationMinutes: number;
  xpReward: number;
  prerequisites: string[];
  position: { x: number; y: number };
  conceptSummary: string;
  keyTakeaways: string[];
  interactiveDemo: {
    kind: 'array-search' | 'flex-grid' | 'vector-dot' | 'packet-hash';
    title: string;
    instruction: string;
  };
  quiz: SkillNodeQuizQuestion[];
}

export interface SkillWorld {
  id: WorldId;
  name: string;
  tagline: string;
  description: string;
  imagePath: string;
  accentHex: string;
  estimatedHours: number;
  nodes: SkillNode[];
}

export interface ChallengeTestCase {
  name: string;
  args: unknown[];
  expected: unknown;
}

export interface CodingChallenge {
  id: string;
  worldId: WorldId;
  title: string;
  difficulty: 'Foundations' | 'Intermediate' | 'Applied';
  xpReward: number;
  summary: string;
  prompt: string;
  functionName: string;
  starterCode: string;
  hints: string[];
  tests: ChallengeTestCase[];
}

export interface TestCaseResult {
  name: string;
  passed: boolean;
  expected: string;
  actual: string;
  error?: string;
}

export interface ChallengeRunSummary {
  passed: number;
  total: number;
  allPassed: boolean;
  durationMs: number;
  logs: string[];
  results: TestCaseResult[];
  syntaxError?: string;
}

export interface SkyChatMessage {
  id: string;
  role: 'user' | 'sky';
  text: string;
  emotion?: SkyEmotion;
  followUpTip?: string;
  timestamp: number;
}
