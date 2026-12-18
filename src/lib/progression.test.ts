import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeNextStreak,
  evaluateNewlyUnlockedAchievements,
  levelFromXp,
  xpBoundsForLevel,
  xpThresholdForLevel,
} from './progression.ts';

test('xpThresholdForLevel and levelFromXp follow progressive curve', () => {
  assert.equal(xpThresholdForLevel(1), 0);
  assert.equal(xpThresholdForLevel(2), 200);
  assert.equal(xpThresholdForLevel(3), 500);
  assert.equal(xpThresholdForLevel(4), 900);

  assert.equal(levelFromXp(0), 1);
  assert.equal(levelFromXp(199), 1);
  assert.equal(levelFromXp(200), 2);
  assert.equal(levelFromXp(520), 3);
});

test('xpBoundsForLevel computes accurate percentage within current level', () => {
  const bounds = xpBoundsForLevel(350);
  assert.equal(bounds.level, 2);
  assert.equal(bounds.currentLevelFloor, 200);
  assert.equal(bounds.nextLevelTarget, 500);
  assert.equal(bounds.progressInLevel, 150);
  assert.equal(bounds.levelSpan, 300);
  assert.equal(bounds.progressPct, 50);
});

test('computeNextStreak increments on consecutive day and resets after gap', () => {
  assert.equal(computeNextStreak('2026-12-17', 4, '2026-12-18'), 5);
  assert.equal(computeNextStreak('2026-12-18', 4, '2026-12-18'), 4);
  assert.equal(computeNextStreak('2026-12-15', 4, '2026-12-18'), 1);
});

test('evaluateNewlyUnlockedAchievements unlocks eligible badges without duplicates', () => {
  const earned = evaluateNewlyUnlockedAchievements({
    xp: 520,
    streakDays: 3,
    completedMissionsCount: 2,
    masteredWorldIds: ['algorithms', 'web-craft'],
    masteredNodesCount: 3,
    solvedChallengesCount: 1,
    publishedShowcasesCount: 1,
    alreadyUnlockedIds: ['first-spark'],
  });

  const ids = earned.map((a) => a.id);
  assert.ok(!ids.includes('first-spark'));
  assert.ok(ids.includes('code-crafter'));
  assert.ok(ids.includes('world-voyager'));
  assert.ok(ids.includes('steady-momentum'));
  assert.ok(ids.includes('level-three-scholar'));
  assert.ok(ids.includes('showcase-creator'));
});
