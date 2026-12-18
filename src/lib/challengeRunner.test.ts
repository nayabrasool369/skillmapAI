import assert from 'node:assert/strict';
import test from 'node:test';
import { runCodingChallenge } from './challengeRunner.ts';
import type { CodingChallenge } from '../types/skillmap.ts';

const sampleChallenge: CodingChallenge = {
  id: 'sum-evens',
  worldId: 'algorithms',
  title: 'Sum Even Numbers',
  difficulty: 'Foundations',
  xpReward: 60,
  summary: 'Return the sum of all even integers in an array.',
  prompt: 'Write sumEvens(nums) returning the sum of even numbers.',
  functionName: 'sumEvens',
  starterCode: 'function sumEvens(nums) {\n  return 0;\n}',
  hints: ['Use modulo % 2 === 0'],
  tests: [
    { name: 'Mixed integers', args: [[1, 2, 3, 4, 6]], expected: 12 },
    { name: 'Empty array', args: [[]], expected: 0 },
    { name: 'Negative evens', args: [[-2, -3, 4]], expected: 2 },
  ],
};

test('runCodingChallenge passes valid student solution and captures logs', () => {
  const code = `
    function sumEvens(nums) {
      console.log('Checking', nums.length);
      return nums.filter((n) => n % 2 === 0).reduce((a, b) => a + b, 0);
    }
  `;
  const summary = runCodingChallenge(sampleChallenge, code);
  assert.equal(summary.allPassed, true);
  assert.equal(summary.passed, 3);
  assert.equal(summary.total, 3);
  assert.equal(summary.logs.length, 3);
});

test('runCodingChallenge reports failing assertions and syntax errors cleanly', () => {
  const broken = runCodingChallenge(sampleChallenge, 'function sumEvens(nums) {');
  assert.equal(broken.allPassed, false);
  assert.ok(broken.syntaxError);

  const wrong = runCodingChallenge(sampleChallenge, 'function sumEvens() { return 12; }');
  assert.equal(wrong.allPassed, false);
  assert.equal(wrong.passed, 1);
  assert.equal(wrong.results[1].passed, false);
});
