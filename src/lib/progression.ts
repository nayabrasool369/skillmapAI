import type { AchievementDefinition } from '../types/skillmap.ts';

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first-spark',
    title: 'First Spark',
    description: 'Complete your very first daily mission or interactive skill node.',
    category: 'explorer',
    xpBonus: 25,
  },
  {
    id: 'code-crafter',
    title: 'Code Crafter',
    description: 'Pass all unit tests on a live coding challenge.',
    category: 'builder',
    xpBonus: 50,
  },
  {
    id: 'world-voyager',
    title: 'World Voyager',
    description: 'Master skill nodes across at least 2 different Skill Worlds.',
    category: 'explorer',
    xpBonus: 75,
  },
  {
    id: 'steady-momentum',
    title: 'Steady Momentum',
    description: 'Reach a 3-day learning streak or complete 3 daily missions.',
    category: 'consistency',
    xpBonus: 60,
  },
  {
    id: 'level-three-scholar',
    title: 'Rising Architect',
    description: 'Reach Level 3 through genuine skill mastery and challenges.',
    category: 'mastery',
    xpBonus: 100,
  },
  {
    id: 'showcase-creator',
    title: 'Showcase Creator',
    description: 'Publish a project to the Student Project Showcase.',
    category: 'builder',
    xpBonus: 80,
  },
];

/**
 * Progressive level curve:
 * Level 1: 0 - 199 XP
 * Level 2: 200 - 499 XP
 * Level 3: 500 - 899 XP
 * Each level increases required delta by 100 XP (200, 300, 400, 500...).
 */
export function xpThresholdForLevel(level: number): number {
  if (level <= 1) return 0;
  let total = 0;
  for (let lv = 1; lv < level; lv++) {
    total += 100 + lv * 100;
  }
  return total;
}

export function levelFromXp(xp: number): number {
  const safeXp = Math.max(0, Math.floor(xp));
  let level = 1;
  while (safeXp >= xpThresholdForLevel(level + 1) && level < 500) {
    level++;
  }
  return level;
}

export function xpBoundsForLevel(xp: number): {
  level: number;
  currentLevelFloor: number;
  nextLevelTarget: number;
  progressInLevel: number;
  levelSpan: number;
  progressPct: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  const level = levelFromXp(safeXp);
  const currentLevelFloor = xpThresholdForLevel(level);
  const nextLevelTarget = xpThresholdForLevel(level + 1);
  const levelSpan = Math.max(1, nextLevelTarget - currentLevelFloor);
  const progressInLevel = safeXp - currentLevelFloor;
  const progressPct = Math.min(100, Math.max(0, Math.round((progressInLevel / levelSpan) * 100)));

  return {
    level,
    currentLevelFloor,
    nextLevelTarget,
    progressInLevel,
    levelSpan,
    progressPct,
  };
}

export function getTodayDateKey(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getIsoWeekKey(now: Date = new Date()): string {
  const date = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function computeNextStreak(
  lastActiveDate: string,
  currentStreak: number,
  todayDateKey: string,
): number {
  if (!lastActiveDate) return 1;
  if (lastActiveDate === todayDateKey) {
    return Math.max(1, currentStreak);
  }
  const prev = new Date(`${lastActiveDate}T00:00:00Z`).getTime();
  const curr = new Date(`${todayDateKey}T00:00:00Z`).getTime();
  const diffDays = Math.round((curr - prev) / 86400000);
  if (diffDays === 1) {
    return Math.max(1, currentStreak) + 1;
  }
  return 1;
}

export interface AchievementEvaluationInput {
  xp: number;
  streakDays: number;
  completedMissionsCount: number;
  masteredWorldIds: string[];
  masteredNodesCount: number;
  solvedChallengesCount: number;
  publishedShowcasesCount: number;
  alreadyUnlockedIds: string[];
}

export function evaluateNewlyUnlockedAchievements(
  input: AchievementEvaluationInput,
): AchievementDefinition[] {
  const unlockedSet = new Set(input.alreadyUnlockedIds);
  const level = levelFromXp(input.xp);
  const newlyUnlocked: AchievementDefinition[] = [];

  const check = (id: string, condition: boolean) => {
    if (condition && !unlockedSet.has(id)) {
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (def) newlyUnlocked.push(def);
    }
  };

  check('first-spark', input.completedMissionsCount >= 1 || input.masteredNodesCount >= 1);
  check('code-crafter', input.solvedChallengesCount >= 1);
  check('world-voyager', new Set(input.masteredWorldIds).size >= 2);
  check('steady-momentum', input.streakDays >= 3 || input.completedMissionsCount >= 3);
  check('level-three-scholar', level >= 3);
  check('showcase-creator', input.publishedShowcasesCount >= 1);

  return newlyUnlocked;
}
