import { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, StepForward, XCircle } from 'lucide-react';
import type { SkillNode } from '../types/skillmap.ts';

interface InteractiveMicroLabProps {
  node: SkillNode;
  alreadyMastered: boolean;
  onMasterNode: (quizScore: number) => Promise<void>;
}

const SORTED_SAMPLE = [4, 9, 14, 19, 25, 31, 38, 44, 52, 63];

function computeDigest(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b1;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const partA = (h1 >>> 0).toString(16).padStart(8, '0');
  const partB = (h2 >>> 0).toString(16).padStart(8, '0');
  return `${partA}${partB}`;
}

export function InteractiveMicroLab({
  node,
  alreadyMastered,
  onMasterNode,
}: InteractiveMicroLabProps) {
  // 1. Array Search state
  const [targetVal, setTargetVal] = useState(38);
  const [leftIdx, setLeftIdx] = useState(0);
  const [rightIdx, setRightIdx] = useState(SORTED_SAMPLE.length - 1);
  const [searchSteps, setSearchSteps] = useState(0);

  // 2. Flex/Grid Proportion state
  const [containerWidth, setContainerWidth] = useState(960);
  const [gapPx, setGapPx] = useState(20);
  const minCardWidth = 240;

  // 3. Vector Cosine state
  const [angleA, setAngleA] = useState(20);
  const [angleB, setAngleB] = useState(55);

  // 4. Packet Hash state
  const [hashInput, setHashInput] = useState('skillmap-node-42');

  // Mastery Quiz state
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [submittedQuiz, setSubmittedQuiz] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const midIdx = leftIdx <= rightIdx ? leftIdx + Math.floor((rightIdx - leftIdx) / 2) : -1;
  const searchFound = midIdx >= 0 && SORTED_SAMPLE[midIdx] === targetVal;
  const searchDone = searchFound || leftIdx > rightIdx;

  const stepBinarySearch = () => {
    if (searchDone || midIdx < 0) return;
    setSearchSteps((s) => s + 1);
    const midVal = SORTED_SAMPLE[midIdx];
    if (midVal === targetVal) return;
    if (midVal < targetVal) {
      setLeftIdx(midIdx + 1);
    } else {
      setRightIdx(midIdx - 1);
    }
  };

  const resetBinarySearch = (nextTarget = targetVal) => {
    setTargetVal(nextTarget);
    setLeftIdx(0);
    setRightIdx(SORTED_SAMPLE.length - 1);
    setSearchSteps(0);
  };

  const fittedColumns = Math.max(
    1,
    Math.floor((containerWidth + gapPx) / (minCardWidth + gapPx)),
  );

  const cosineSimilarity = useMemo(() => {
    const rad = ((angleB - angleA) * Math.PI) / 180;
    return Number(Math.cos(rad).toFixed(3));
  }, [angleA, angleB]);

  const digest = useMemo(() => computeDigest(hashInput), [hashInput]);

  const quizCorrectCount = node.quiz.reduce(
    (sum, q, idx) => sum + (answers[idx] === q.correctIndex ? 1 : 0),
    0,
  );
  const allQuizAnswered = node.quiz.every((_, idx) => typeof answers[idx] === 'number');
  const quizScore = Math.round((quizCorrectCount / Math.max(1, node.quiz.length)) * 100);
  const quizPassed = quizCorrectCount === node.quiz.length;

  const handleQuizSubmit = async () => {
    setSubmittedQuiz(true);
    if (!quizPassed) return;
    setSubmitting(true);
    try {
      await onMasterNode(quizScore);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Concept Summary & Takeaways */}
      <div className="space-y-3">
        <p className="text-sm sm:text-base text-[#101B35] dark:text-[#F5F8FF] leading-relaxed">
          {node.conceptSummary}
        </p>
        <ul className="space-y-1.5 text-sm text-[#4E5D7C] dark:text-[#9DB0D4]">
          {node.keyTakeaways.map((item) => (
            <li key={item} className="flex items-start gap-2">
              <span aria-hidden="true" className="text-[#3978F6] dark:text-[#36D9E8] font-semibold">
                •
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Interactive Micro-Lab */}
      <div className="rounded-2xl border border-[#DCE5F6] dark:border-[#22345E] bg-[#F5F8FF] dark:bg-[#0B1224] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-base font-semibold text-[#101B35] dark:text-[#F5F8FF]">
              {node.interactiveDemo.title}
            </h4>
            <p className="text-xs text-[#4E5D7C] dark:text-[#9DB0D4]">
              {node.interactiveDemo.instruction}
            </p>
          </div>
        </div>

        {node.interactiveDemo.kind === 'array-search' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-xs font-medium text-[#4E5D7C] dark:text-[#9DB0D4] flex items-center gap-2">
                <span>Target value:</span>
                <select
                  value={targetVal}
                  onChange={(e) => resetBinarySearch(Number(e.target.value))}
                  className="px-2.5 py-1.5 rounded-lg border border-[#DCE5F6] dark:border-[#22345E] bg-white dark:bg-[#101B35] text-sm font-mono tabular-nums text-[#101B35] dark:text-[#F5F8FF]"
                >
                  {SORTED_SAMPLE.map((val) => (
                    <option key={val} value={val}>
                      {val}
                    </option>
                  ))}
                  <option value={27}>27 (absent)</option>
                </select>
              </label>
              <button
                type="button"
                onClick={stepBinarySearch}
                disabled={searchDone}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#3978F6] text-white text-xs font-medium hover:bg-[#2B66DF] disabled:opacity-45 transition-colors"
              >
                <StepForward className="w-3.5 h-3.5" />
                Step Midpoint
              </button>
              <button
                type="button"
                onClick={() => resetBinarySearch(targetVal)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE5F6] dark:border-[#22345E] bg-white dark:bg-[#101B35] text-xs font-medium text-[#101B35] dark:text-[#F5F8FF] hover:bg-[#EDF2FD] dark:hover:bg-[#162447] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
              {SORTED_SAMPLE.map((val, idx) => {
                const inWindow = idx >= leftIdx && idx <= rightIdx;
                const isMid = idx === midIdx;
                const isHit = isMid && val === targetVal;
                return (
                  <div
                    key={val}
                    className={`rounded-xl p-2 text-center border transition-all ${
                      isHit
                        ? 'bg-[#25B982] text-white border-[#25B982]'
                        : isMid
                          ? 'bg-[#3978F6] text-white border-[#3978F6]'
                          : inWindow
                            ? 'bg-white dark:bg-[#101B35] border-[#36D9E8] text-[#101B35] dark:text-[#F5F8FF]'
                            : 'bg-[#EDF2FD] dark:bg-[#162447]/40 border-transparent text-[#4E5D7C]/50 dark:text-[#9DB0D4]/40'
                    }`}
                  >
                    <div className="text-[10px] font-mono tabular-nums opacity-75">[{idx}]</div>
                    <div className="text-sm font-mono tabular-nums font-semibold">{val}</div>
                    <div className="text-[10px] font-medium mt-0.5">
                      {isHit ? 'Found' : isMid ? 'mid' : idx === leftIdx ? 'L' : idx === rightIdx ? 'R' : '·'}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-[#4E5D7C] dark:text-[#9DB0D4] font-mono tabular-nums">
              <span>Steps: {searchSteps}</span>
              <span>·</span>
              <span>left: {leftIdx}</span>
              <span>·</span>
              <span>right: {rightIdx}</span>
              <span>·</span>
              <span className="font-sans font-medium text-[#101B35] dark:text-[#F5F8FF]">
                {searchFound
                  ? `Found ${targetVal} at index ${midIdx}`
                  : leftIdx > rightIdx
                    ? `${targetVal} is not in the array`
                    : `Inspecting mid index ${midIdx} (value ${SORTED_SAMPLE[midIdx]})`}
              </span>
            </div>
          </div>
        )}

        {node.interactiveDemo.kind === 'flex-grid' && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="space-y-1 text-xs font-medium text-[#4E5D7C] dark:text-[#9DB0D4]">
                <div className="flex justify-between font-mono tabular-nums">
                  <span>Container width</span>
                  <span className="text-[#101B35] dark:text-[#F5F8FF]">{containerWidth} px</span>
                </div>
                <input
                  type="range"
                  min={280}
                  max={1200}
                  step={20}
                  value={containerWidth}
                  onChange={(e) => setContainerWidth(Number(e.target.value))}
                  className="w-full accent-[#3978F6]"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#4E5D7C] dark:text-[#9DB0D4]">
                <div className="flex justify-between font-mono tabular-nums">
                  <span>Inner grid gap</span>
                  <span className="text-[#101B35] dark:text-[#F5F8FF]">{gapPx} px</span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={36}
                  step={4}
                  value={gapPx}
                  onChange={(e) => setGapPx(Number(e.target.value))}
                  className="w-full accent-[#3978F6]"
                />
              </label>
            </div>
            <div
              className="rounded-xl border border-[#DCE5F6] dark:border-[#22345E] bg-white dark:bg-[#101B35] transition-all"
              style={{ padding: `${Math.max(gapPx, 20)}px` }}
            >
              <div
                className="grid"
                style={{
                  gridTemplateColumns: `repeat(${fittedColumns}, minmax(0, 1fr))`,
                  gap: `${gapPx}px`,
                }}
              >
                {Array.from({ length: fittedColumns }).map((_, i) => (
                  <div
                    key={i}
                    className="h-14 rounded-lg bg-[#EDF2FD] dark:bg-[#162447] border border-[#DCE5F6] dark:border-[#22345E] flex items-center justify-center text-xs font-mono tabular-nums text-[#101B35] dark:text-[#F5F8FF]"
                  >
                    Track {i + 1}
                  </div>
                ))}
              </div>
            </div>
            <p className="text-xs font-mono tabular-nums text-[#4E5D7C] dark:text-[#9DB0D4]">
              Fitted columns: {fittedColumns} · Outer padding: {Math.max(gapPx, 20)} px (&gt;= {gapPx} px gap)
            </p>
          </div>
        )}

        {node.interactiveDemo.kind === 'vector-dot' && (
          <div className="grid sm:grid-cols-[200px_1fr] gap-5 items-center">
            <svg
              viewBox="-110 -110 220 220"
              className="w-44 h-44 mx-auto rounded-xl bg-white dark:bg-[#101B35] border border-[#DCE5F6] dark:border-[#22345E]"
            >
              <circle cx="0" cy="0" r="82" fill="none" stroke="currentColor" strokeOpacity="0.12" />
              <line x1="-95" y1="0" x2="95" y2="0" stroke="currentColor" strokeOpacity="0.15" />
              <line x1="0" y1="-95" x2="0" y2="95" stroke="currentColor" strokeOpacity="0.15" />
              {/* Vector A */}
              <line
                x1="0"
                y1="0"
                x2={Math.cos((angleA * Math.PI) / 180) * 80}
                y2={-Math.sin((angleA * Math.PI) / 180) * 80}
                stroke="#3978F6"
                strokeWidth="4"
                strokeLinecap="round"
              />
              {/* Vector B */}
              <line
                x1="0"
                y1="0"
                x2={Math.cos((angleB * Math.PI) / 180) * 80}
                y2={-Math.sin((angleB * Math.PI) / 180) * 80}
                stroke="#36D9E8"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </svg>
            <div className="space-y-3">
              <label className="block space-y-1 text-xs font-medium text-[#4E5D7C] dark:text-[#9DB0D4]">
                <div className="flex justify-between font-mono tabular-nums">
                  <span>Query Vector A angle</span>
                  <span className="text-[#3978F6]">{angleA}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={angleA}
                  onChange={(e) => setAngleA(Number(e.target.value))}
                  className="w-full accent-[#3978F6]"
                />
              </label>
              <label className="block space-y-1 text-xs font-medium text-[#4E5D7C] dark:text-[#9DB0D4]">
                <div className="flex justify-between font-mono tabular-nums">
                  <span>Concept Vector B angle</span>
                  <span className="text-[#36D9E8]">{angleB}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={angleB}
                  onChange={(e) => setAngleB(Number(e.target.value))}
                  className="w-full accent-[#36D9E8]"
                />
              </label>
              <div className="text-sm font-mono tabular-nums text-[#101B35] dark:text-[#F5F8FF]">
                cos(θ) = <span className="font-semibold text-[#3978F6]">{cosineSimilarity}</span>
                <span className="ml-2 font-sans text-xs text-[#4E5D7C] dark:text-[#9DB0D4]">
                  {cosineSimilarity > 0.7
                    ? 'High semantic alignment'
                    : cosineSimilarity > 0.1
                      ? 'Moderate similarity'
                      : cosineSimilarity > -0.2
                        ? 'Nearly orthogonal'
                        : 'Opposing direction'}
                </span>
              </div>
            </div>
          </div>
        )}

        {node.interactiveDemo.kind === 'packet-hash' && (
          <div className="space-y-3">
            <label className="block text-xs font-medium text-[#4E5D7C] dark:text-[#9DB0D4]">
              Payload text (edit any character to observe the avalanche effect)
              <input
                type="text"
                value={hashInput}
                onChange={(e) => setHashInput(e.target.value)}
                maxLength={120}
                className="mt-1.5 w-full px-3 py-2 rounded-lg border border-[#DCE5F6] dark:border-[#22345E] bg-white dark:bg-[#101B35] text-sm font-mono text-[#101B35] dark:text-[#F5F8FF]"
              />
            </label>
            <div className="rounded-lg bg-white dark:bg-[#101B35] border border-[#DCE5F6] dark:border-[#22345E] p-3 flex items-center justify-between gap-4">
              <span className="text-xs text-[#4E5D7C] dark:text-[#9DB0D4]">Deterministic 64-bit Digest</span>
              <code className="text-sm font-mono tabular-nums font-semibold text-[#3978F6] dark:text-[#36D9E8]">
                0x{digest}
              </code>
            </div>
          </div>
        )}
      </div>

      {/* Mastery Check Quiz */}
      <div className="space-y-4 pt-2 border-t border-[#DCE5F6] dark:border-[#22345E]">
        <div className="flex items-center justify-between gap-4">
          <h4 className="text-base font-semibold text-[#101B35] dark:text-[#F5F8FF]">
            Mastery Check
          </h4>
          {alreadyMastered && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#25B982]">
              <CheckCircle2 className="w-4 h-4" />
              Node Mastered
            </span>
          )}
        </div>

        <div className="space-y-4">
          {node.quiz.map((q, qIdx) => {
            const chosen = answers[qIdx];
            const isCorrect = chosen === q.correctIndex;
            return (
              <div key={q.question} className="space-y-2">
                <p className="text-sm font-medium text-[#101B35] dark:text-[#F5F8FF]">
                  {qIdx + 1}. {q.question}
                </p>
                <div className="space-y-1.5">
                  {q.options.map((opt, optIdx) => {
                    const selected = chosen === optIdx;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
                          setSubmittedQuiz(false);
                        }}
                        className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-sm transition-colors ${
                          selected
                            ? 'border-[#3978F6] bg-[#EDF2FD] dark:bg-[#162447] text-[#101B35] dark:text-[#F5F8FF] font-medium'
                            : 'border-[#DCE5F6] dark:border-[#22345E] bg-white dark:bg-[#101B35] text-[#4E5D7C] dark:text-[#9DB0D4] hover:border-[#3978F6]/50'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {submittedQuiz && (
                  <div
                    className={`flex items-start gap-2 text-xs ${
                      isCorrect ? 'text-[#25B982]' : 'text-[#E14D56]'
                    }`}
                  >
                    {isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <span>{isCorrect ? q.explanation : 'Not quite—revisit the simulation above and try another option.'}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={!allQuizAnswered || submitting}
            onClick={handleQuizSubmit}
            className="px-4 py-2.5 rounded-lg bg-[#3978F6] text-white text-sm font-medium hover:bg-[#2B66DF] disabled:opacity-45 transition-colors active:scale-[0.98]"
          >
            {alreadyMastered
              ? 'Re-verify Mastery'
              : submitting
                ? 'Saving Mastery...'
                : `Verify & Claim +${node.xpReward} XP`}
          </button>
          {submittedQuiz && !quizPassed && (
            <span className="text-xs text-[#E14D56] font-medium">
              Answer all questions correctly to master this skill node.
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
