import { useEffect, useState } from 'react';
import { CheckCircle2, HelpCircle, Play, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import { CODING_CHALLENGES, SKILL_WORLDS } from '../data/curriculum.ts';
import { requestChallengeReview, type ChallengeReviewResponse } from '../lib/api.ts';
import { runCodingChallenge } from '../lib/challengeRunner.ts';
import type {
  ChallengeRunSummary,
  ChallengeSubmission,
  LanguageCode,
  WorldId,
} from '../types/skillmap.ts';

interface CodingChallengesViewProps {
  language: LanguageCode;
  submissions: ChallengeSubmission[];
  onRecordResult: (input: {
    challengeId: string;
    worldId: WorldId;
    code: string;
    passedTests: number;
    totalTests: number;
    xpReward: number;
  }) => Promise<void>;
  onSkyCue: (msg: string) => void;
}

export function CodingChallengesView({
  language,
  submissions,
  onRecordResult,
  onSkyCue,
}: CodingChallengesViewProps) {
  const [selectedId, setSelectedId] = useState(CODING_CHALLENGES[0].id);
  const challenge =
    CODING_CHALLENGES.find((c) => c.id === selectedId) || CODING_CHALLENGES[0];

  const savedSub = submissions.find((s) => s.challengeId === challenge.id);
  const [code, setCode] = useState(savedSub?.code || challenge.starterCode);
  const [runResult, setRunResult] = useState<ChallengeRunSummary | null>(null);
  const [showHintIndex, setShowHintIndex] = useState(0);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [aiReview, setAiReview] = useState<ChallengeReviewResponse | null>(null);

  useEffect(() => {
    const existing = submissions.find((s) => s.challengeId === challenge.id);
    setCode(existing?.code || challenge.starterCode);
    setRunResult(null);
    setShowHintIndex(0);
    setAiReview(null);
    setReviewError(null);
  }, [challenge.id, challenge.starterCode, submissions]);

  const handleRunTests = async () => {
    const summary = runCodingChallenge(challenge, code);
    setRunResult(summary);
    await onRecordResult({
      challengeId: challenge.id,
      worldId: challenge.worldId,
      code,
      passedTests: summary.passed,
      totalTests: summary.total,
      xpReward: challenge.xpReward,
    });
    if (summary.allPassed) {
      onSkyCue(`Nice work! Every test passed on ${challenge.title}.`);
    }
  };

  const handleAskReview = async () => {
    setReviewLoading(true);
    setReviewError(null);
    try {
      const latestRun = runResult || runCodingChallenge(challenge, code);
      const review = await requestChallengeReview({
        challengeTitle: challenge.title,
        prompt: challenge.prompt,
        code,
        testResults: latestRun.results,
        language,
      });
      setAiReview(review);
      onSkyCue(review.summary);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Unable to reach SKY review service.');
    } finally {
      setReviewLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-view-enter">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#101B35] dark:text-[#F5F8FF]">
          Live Coding Challenges
        </h1>
        <p className="text-sm text-[#4E5D7C] dark:text-[#9DB0D4] mt-1">
          Write real JavaScript functions, execute unit tests in the browser sandbox, and get targeted mentoring from SKY.
        </p>
      </div>

      {/* Challenge Selector Bar */}
      <div className="flex flex-wrap gap-2">
        {CODING_CHALLENGES.map((item) => {
          const solved = submissions.some((s) => s.challengeId === item.id && s.status === 'solved');
          const active = item.id === challenge.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#3978F6] text-white border-[#3978F6]'
                  : 'bg-white dark:bg-[#101B35] text-[#101B35] dark:text-[#F5F8FF] border-[#DCE5F6] dark:border-[#22345E] hover:border-[#3978F6]/50'
              }`}
            >
              {solved && <CheckCircle2 className={`w-3.5 h-3.5 ${active ? 'text-white' : 'text-[#25B982]'}`} />}
              <span>{item.title}</span>
            </button>
          );
        })}
      </div>

      {/* Split Workspace: Prompt & Tests | Code Editor & Output */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Specification & Test Results */}
        <div className="lg:col-span-5 bg-white dark:bg-[#101B35] border border-[#DCE5F6] dark:border-[#22345E] rounded-2xl p-6 space-y-5">
          <div>
            <p className="text-xs text-[#4E5D7C] dark:text-[#9DB0D4] font-mono tabular-nums">
              {SKILL_WORLDS.find((w) => w.id === challenge.worldId)?.name} · {challenge.difficulty} · +{challenge.xpReward} XP
            </p>
            <h2 className="text-xl font-bold text-[#101B35] dark:text-[#F5F8FF] mt-1">
              {challenge.title}
            </h2>
            <p className="text-sm text-[#4E5D7C] dark:text-[#9DB0D4] mt-2 leading-relaxed">
              {challenge.prompt}
            </p>
          </div>

          {/* Progressive Hints */}
          <div className="space-y-2 pt-2 border-t border-[#DCE5F6] dark:border-[#22345E]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#4E5D7C] dark:text-[#9DB0D4]">
                Hints ({showHintIndex}/{challenge.hints.length})
              </span>
              {showHintIndex < challenge.hints.length && (
                <button
                  type="button"
                  onClick={() => setShowHintIndex((i) => Math.min(challenge.hints.length, i + 1))}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#3978F6] dark:text-[#36D9E8] hover:underline"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  Reveal Hint
                </button>
              )}
            </div>
            {challenge.hints.slice(0, showHintIndex).map((hint, idx) => (
              <p
                key={hint}
                className="text-xs bg-[#F5F8FF] dark:bg-[#0B1224] border border-[#DCE5F6] dark:border-[#22345E] rounded-lg p-2.5 text-[#101B35] dark:text-[#F5F8FF]"
              >
                {idx + 1}. {hint}
              </p>
            ))}
          </div>

          {/* Test Cases Breakdown */}
          <div className="space-y-2.5 pt-2 border-t border-[#DCE5F6] dark:border-[#22345E]">
            <div className="flex items-center justify-between text-xs font-mono tabular-nums">
              <span className="font-sans font-semibold text-[#101B35] dark:text-[#F5F8FF]">
                Unit Test Suite
              </span>
              {runResult && (
                <span className={runResult.allPassed ? 'text-[#25B982]' : 'text-[#F5AE42]'}>
                  {runResult.passed}/{runResult.total} passed · {runResult.durationMs}ms
                </span>
              )}
            </div>

            {runResult?.syntaxError && (
              <div className="rounded-xl bg-[#E14D56]/10 border border-[#E14D56]/40 p-3 text-xs font-mono text-[#E14D56]">
                {runResult.syntaxError}
              </div>
            )}

            <div className="space-y-2">
              {challenge.tests.map((testCase, idx) => {
                const res = runResult?.results[idx];
                return (
                  <div
                    key={testCase.name}
                    className="rounded-xl border border-[#DCE5F6] dark:border-[#22345E] bg-[#F5F8FF] dark:bg-[#0B1224] p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[#101B35] dark:text-[#F5F8FF]">
                        {testCase.name}
                      </span>
                      {res && (
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            res.passed ? 'text-[#25B982]' : 'text-[#E14D56]'
                          }`}
                        >
                          {res.passed ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5" />
                          )}
                          {res.passed ? 'Pass' : 'Fail'}
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-[11px] text-[#4E5D7C] dark:text-[#9DB0D4] break-all">
                      Expected: {JSON.stringify(testCase.expected)}
                      {res && !res.passed && (
                        <span className="block text-[#E14D56]">
                          Actual: {res.error ? res.error : res.actual}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Code Editor + SKY Code Review */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-[#0B1224] border border-[#22345E] rounded-2xl overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#22345E] bg-[#101B35]">
              <span className="text-xs font-mono text-[#9DB0D4]">
                solution.js · {challenge.functionName}()
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCode(challenge.starterCode);
                    setRunResult(null);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#9DB0D4] hover:text-white transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={handleAskReview}
                  disabled={reviewLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#162447] border border-[#36D9E8]/50 text-[#36D9E8] text-xs font-medium hover:bg-[#22345E] disabled:opacity-50 transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{reviewLoading ? 'Reviewing...' : 'Ask SKY for Review'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRunTests}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#25B982] text-white text-xs font-medium hover:bg-[#1E9E6E] transition-colors active:scale-95"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Run Tests</span>
                </button>
              </div>
            </div>

            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Tab') {
                  e.preventDefault();
                  const el = e.currentTarget;
                  const start = el.selectionStart;
                  const end = el.selectionEnd;
                  const next = `${code.slice(0, start)}  ${code.slice(end)}`;
                  setCode(next);
                  requestAnimationFrame(() => {
                    el.selectionStart = el.selectionEnd = start + 2;
                  });
                }
              }}
              spellCheck={false}
              aria-label="JavaScript code editor"
              className="w-full h-72 p-4 bg-[#0B1224] text-[#F5F8FF] font-mono text-sm leading-relaxed focus:outline-none resize-y"
            />

            {runResult && runResult.logs.length > 0 && (
              <div className="border-t border-[#22345E] px-4 py-3 bg-[#101B35]/60">
                <p className="text-[11px] font-mono text-[#9DB0D4] mb-1">Console Output</p>
                <pre className="text-xs font-mono text-[#36D9E8] whitespace-pre-wrap">
                  {runResult.logs.join('\n')}
                </pre>
              </div>
            )}
          </div>

          {reviewError && (
            <div className="rounded-xl border border-[#E14D56]/40 bg-[#E14D56]/10 p-3.5 text-sm text-[#E14D56]">
              {reviewError}
            </div>
          )}

          {aiReview && (
            <div className="bg-white dark:bg-[#101B35] border border-[#3978F6]/50 rounded-2xl p-5 space-y-3 animate-view-enter">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#3978F6] dark:text-[#36D9E8]">
                <Sparkles className="w-4 h-4" />
                <span>SKY Code Mentor Feedback</span>
              </div>
              <p className="text-sm text-[#101B35] dark:text-[#F5F8FF] leading-relaxed">
                {aiReview.summary}
              </p>
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-[#F5F8FF] dark:bg-[#0B1224] p-3 border border-[#DCE5F6] dark:border-[#22345E]">
                  <p className="font-semibold text-[#25B982] mb-1">What works well</p>
                  <p className="text-[#4E5D7C] dark:text-[#9DB0D4]">{aiReview.strength}</p>
                </div>
                <div className="rounded-xl bg-[#F5F8FF] dark:bg-[#0B1224] p-3 border border-[#DCE5F6] dark:border-[#22345E]">
                  <p className="font-semibold text-[#3978F6] dark:text-[#36D9E8] mb-1">Next step</p>
                  <p className="text-[#4E5D7C] dark:text-[#9DB0D4]">{aiReview.nextHint}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
