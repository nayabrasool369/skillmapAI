import type { ChallengeRunSummary, CodingChallenge, TestCaseResult } from '../types/skillmap.ts';

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((item, idx) => deepEqual(item, b[idx]));
  }
  if (typeof a === 'object' && typeof b === 'object') {
    const keysA = Object.keys(a as Record<string, unknown>);
    const keysB = Object.keys(b as Record<string, unknown>);
    if (keysA.length !== keysB.length) return false;
    return keysA.every((key) =>
      deepEqual((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]),
    );
  }
  return false;
}

function formatValue(value: unknown): string {
  if (typeof value === 'undefined') return 'undefined';
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

/**
 * Safely compiles and evaluates a student's JavaScript solution against real unit tests.
 * Captures console.log output and protects against missing function definitions or runtime exceptions.
 */
export function runCodingChallenge(
  challenge: CodingChallenge,
  userCode: string,
): ChallengeRunSummary {
  const start = performance.now();
  const logs: string[] = [];

  const forbiddenPatterns = /\b(fetch|XMLHttpRequest|WebSocket|eval|Function|import|require|process|window|document|globalThis)\b/;
  if (forbiddenPatterns.test(userCode)) {
    return {
      passed: 0,
      total: challenge.tests.length,
      allPassed: false,
      durationMs: Math.round(performance.now() - start),
      logs: [],
      results: [],
      syntaxError: 'Please use pure JavaScript logic inside your function without browser or network APIs.',
    };
  }

  let targetFn: ((...args: unknown[]) => unknown) | null = null;
  try {
    const sandboxConsole = {
      log: (...items: unknown[]) => {
        if (logs.length < 30) {
          logs.push(items.map((item) => formatValue(item)).join(' '));
        }
      },
    };

    const factory = new Function(
      'console',
      `"use strict";
      ${userCode}
      return typeof ${challenge.functionName} === 'function' ? ${challenge.functionName} : null;`,
    );

    targetFn = factory(sandboxConsole) as ((...args: unknown[]) => unknown) | null;
  } catch (err) {
    return {
      passed: 0,
      total: challenge.tests.length,
      allPassed: false,
      durationMs: Math.round(performance.now() - start),
      logs,
      results: [],
      syntaxError: err instanceof Error ? err.message : String(err),
    };
  }

  if (typeof targetFn !== 'function') {
    return {
      passed: 0,
      total: challenge.tests.length,
      allPassed: false,
      durationMs: Math.round(performance.now() - start),
      logs,
      results: [],
      syntaxError: `Function "${challenge.functionName}" was not found. Keep the function name "${challenge.functionName}".`,
    };
  }

  const results: TestCaseResult[] = challenge.tests.map((testCase) => {
    try {
      const clonedArgs = structuredClone(testCase.args);
      const actual = targetFn!(...clonedArgs);
      const passed = deepEqual(actual, testCase.expected);
      return {
        name: testCase.name,
        passed,
        expected: formatValue(testCase.expected),
        actual: formatValue(actual),
      };
    } catch (err) {
      return {
        name: testCase.name,
        passed: false,
        expected: formatValue(testCase.expected),
        actual: 'Error',
        error: err instanceof Error ? err.message : String(err),
      };
    }
  });

  const passed = results.filter((r) => r.passed).length;
  return {
    passed,
    total: results.length,
    allPassed: passed === results.length && results.length > 0,
    durationMs: Math.max(1, Math.round(performance.now() - start)),
    logs,
    results,
  };
}
