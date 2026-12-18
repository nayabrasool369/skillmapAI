import { useState } from 'react';
import { CheckCircle2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { SKILL_WORLDS } from '../data/curriculum.ts';
import { generatePersonalizedMissions } from '../lib/api.ts';
import type {
  DailyMission,
  LanguageCode,
  LearningGoal,
  SkillProgress,
  WorldId,
} from '../types/skillmap.ts';

interface MissionsGoalsViewProps {
  activeWorldId: WorldId;
  level: number;
  language: LanguageCode;
  missions: DailyMission[];
  goals: LearningGoal[];
  skillProgress: SkillProgress[];
  onAdvanceMission: (missionId: string) => Promise<void>;
  onReplaceDailyMissions: (
    missions: Array<{
      title: string;
      description: string;
      worldId: WorldId;
      missionType: 'lesson' | 'challenge' | 'reflection';
      xpReward: number;
      targetCount: number;
    }>,
  ) => Promise<void>;
  onAddGoal: (input: {
    title: string;
    worldId: WorldId;
    targetHoursPerWeek: number;
    targetDate: string;
  }) => Promise<void>;
  onUpdateGoalProgress: (goalId: string, progressPct: number) => Promise<void>;
  onDeleteGoal: (goalId: string) => Promise<void>;
  onSkyCue: (msg: string) => void;
}

export function MissionsGoalsView({
  activeWorldId,
  level,
  language,
  missions,
  goals,
  skillProgress,
  onAdvanceMission,
  onReplaceDailyMissions,
  onAddGoal,
  onUpdateGoalProgress,
  onDeleteGoal,
  onSkyCue,
}: MissionsGoalsViewProps) {
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const [goalTitle, setGoalTitle] = useState('');
  const [goalWorld, setGoalWorld] = useState<WorldId>(activeWorldId);
  const [goalHours, setGoalHours] = useState(4);
  const [goalDate, setGoalDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  });
  const [savingGoal, setSavingGoal] = useState(false);

  const activeMissions = missions.filter((m) => m.status === 'active');
  const completedMissions = missions.filter((m) => m.status === 'completed');

  const handleGenerateMissions = async () => {
    setGenerating(true);
    setGenError(null);
    try {
      const completedNodeIds = skillProgress
        .filter((p) => p.status === 'mastered')
        .map((p) => p.nodeId);
      const res = await generatePersonalizedMissions({
        activeWorldId,
        level,
        goals: goals.map((g) => ({ title: g.title })),
        completedNodeIds,
        language,
      });
      if (Array.isArray(res.missions) && res.missions.length > 0) {
        await onReplaceDailyMissions(res.missions);
        onSkyCue('I refreshed your daily missions based on your goals and mastered nodes!');
      }
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Could not generate missions right now.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (goalTitle.trim().length < 2) return;
    setSavingGoal(true);
    try {
      await onAddGoal({
        title: goalTitle.trim(),
        worldId: goalWorld,
        targetHoursPerWeek: goalHours,
        targetDate: goalDate,
      });
      setGoalTitle('');
      onSkyCue(`New learning goal locked in: "${goalTitle.trim()}".`);
    } finally {
      setSavingGoal(false);
    }
  };

  return (
    <div className="space-y-8 animate-view-enter">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#101B35] dark:text-[#F5F8FF]">
            Daily Missions &amp; Learning Goals
          </h1>
          <p className="text-sm text-[#4E5D7C] dark:text-[#9DB0D4] mt-1">
            Build steady momentum with AI-personalized daily steps and clear weekly targets.
          </p>
        </div>
        <button
          type="button"
          onClick={handleGenerateMissions}
          disabled={generating}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#3978F6] text-white text-sm font-medium hover:bg-[#2B66DF] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Sparkles className="w-4 h-4" />
          <span>{generating ? 'Crafting Missions...' : 'Refresh Daily Missions with SKY'}</span>
        </button>
      </div>

      {genError && (
        <div className="rounded-xl border border-[#E14D56]/40 bg-[#E14D56]/10 p-3.5 text-sm text-[#E14D56]">
          {genError}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Missions Column */}
        <section className="lg:col-span-6 bg-white dark:bg-[#101B35] border border-[#DCE5F6] dark:border-[#22345E] rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#101B35] dark:text-[#F5F8FF]">
              Personalized Daily Missions
            </h2>
            <span className="text-xs font-mono tabular-nums text-[#4E5D7C] dark:text-[#9DB0D4]">
              {completedMissions.length} completed
            </span>
          </div>

          <div className="space-y-3">
            {activeMissions.length === 0 && (
              <div className="rounded-xl bg-[#F5F8FF] dark:bg-[#0B1224] p-5 text-center space-y-2">
                <p className="text-sm font-medium text-[#101B35] dark:text-[#F5F8FF]">
                  Every active mission is complete.
                </p>
                <p className="text-xs text-[#4E5D7C] dark:text-[#9DB0D4]">
                  Click &ldquo;Refresh Daily Missions with SKY&rdquo; above for your next 3 personalized tasks.
                </p>
              </div>
            )}

            {activeMissions.map((mission) => {
              const worldName =
                SKILL_WORLDS.find((w) => w.id === mission.worldId)?.name || mission.worldId;
              const pct = Math.round((mission.currentCount / Math.max(1, mission.targetCount)) * 100);
              return (
                <div
                  key={mission.id}
                  className="p-4 rounded-xl border border-[#DCE5F6] dark:border-[#22345E] bg-[#F5F8FF] dark:bg-[#0B1224] space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-[#4E5D7C] dark:text-[#9DB0D4]">
                        {worldName} · {mission.missionType} · +{mission.xpReward} XP
                      </p>
                      <h3 className="text-sm font-semibold text-[#101B35] dark:text-[#F5F8FF] mt-0.5">
                        {mission.title}
                      </h3>
                      <p className="text-xs text-[#4E5D7C] dark:text-[#9DB0D4] mt-1">
                        {mission.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1 h-2 rounded-full bg-[#DCE5F6] dark:bg-[#162447] overflow-hidden">
                      <div
                        className="h-full bg-[#3978F6] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => onAdvanceMission(mission.id)}
                      className="px-3.5 py-1.5 rounded-lg bg-[#25B982] text-white text-xs font-medium hover:bg-[#1E9E6E] transition-colors whitespace-nowrap shrink-0 active:scale-95"
                    >
                      {mission.currentCount + 1 >= mission.targetCount
                        ? `Complete (+${mission.xpReward} XP)`
                        : `Log Step (${mission.currentCount}/${mission.targetCount})`}
                    </button>
                  </div>
                </div>
              );
            })}

            {completedMissions.length > 0 && (
              <div className="pt-3 border-t border-[#DCE5F6] dark:border-[#22345E] space-y-2">
                <p className="text-xs font-medium text-[#4E5D7C] dark:text-[#9DB0D4]">
                  Completed History
                </p>
                {completedMissions.slice(0, 4).map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 text-xs text-[#4E5D7C] dark:text-[#9DB0D4] py-1"
                  >
                    <span className="inline-flex items-center gap-1.5 truncate text-[#101B35] dark:text-[#F5F8FF]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#25B982] shrink-0" />
                      <span className="truncate">{m.title}</span>
                    </span>
                    <span className="font-mono tabular-nums text-[#25B982] shrink-0">
                      +{m.xpReward} XP
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Personalized Learning Goals Column */}
        <section className="lg:col-span-6 bg-white dark:bg-[#101B35] border border-[#DCE5F6] dark:border-[#22345E] rounded-2xl p-6 space-y-5">
          <h2 className="text-lg font-semibold text-[#101B35] dark:text-[#F5F8FF]">
            Personalized Learning Goals
          </h2>

          <form
            onSubmit={handleCreateGoal}
            className="rounded-xl bg-[#F5F8FF] dark:bg-[#0B1224] border border-[#DCE5F6] dark:border-[#22345E] p-4 space-y-3"
          >
            <input
              type="text"
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="e.g., Master Sliding Window & Graph Patterns"
              maxLength={140}
              required
              className="w-full px-3 py-2 rounded-lg border border-[#DCE5F6] dark:border-[#22345E] bg-white dark:bg-[#101B35] text-sm text-[#101B35] dark:text-[#F5F8FF]"
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={goalWorld}
                onChange={(e) => setGoalWorld(e.target.value as WorldId)}
                className="px-3 py-2 rounded-lg border border-[#DCE5F6] dark:border-[#22345E] bg-white dark:bg-[#101B35] text-xs font-medium text-[#101B35] dark:text-[#F5F8FF]"
              >
                {SKILL_WORLDS.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
              <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[#DCE5F6] dark:border-[#22345E] bg-white dark:bg-[#101B35] text-xs text-[#4E5D7C] dark:text-[#9DB0D4]">
                <span>Hrs/wk</span>
                <input
                  type="number"
                  min={1}
                  max={40}
                  value={goalHours}
                  onChange={(e) => setGoalHours(Number(e.target.value))}
                  className="w-12 text-right font-mono tabular-nums text-[#101B35] dark:text-[#F5F8FF] bg-transparent focus:outline-none"
                />
              </label>
              <input
                type="date"
                value={goalDate}
                onChange={(e) => setGoalDate(e.target.value)}
                required
                className="px-3 py-2 rounded-lg border border-[#DCE5F6] dark:border-[#22345E] bg-white dark:bg-[#101B35] text-xs font-mono text-[#101B35] dark:text-[#F5F8FF]"
              />
            </div>
            <button
              type="submit"
              disabled={savingGoal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#101B35] dark:bg-[#3978F6] text-white text-xs font-medium hover:opacity-90 transition-opacity"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{savingGoal ? 'Saving...' : 'Add Goal'}</span>
            </button>
          </form>

          {goals.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#DCE5F6] dark:border-[#22345E] p-6 text-center text-sm text-[#4E5D7C] dark:text-[#9DB0D4]">
              No learning goals yet. Add one above or run Skill Discovery on the Explore hub.
            </div>
          ) : (
            <div className="space-y-3">
              {goals.map((goal) => {
                const worldName =
                  SKILL_WORLDS.find((w) => w.id === goal.worldId)?.name || goal.worldId;
                const isDone = goal.status === 'completed';
                return (
                  <div
                    key={goal.id}
                    className="p-4 rounded-xl border border-[#DCE5F6] dark:border-[#22345E] bg-[#F5F8FF] dark:bg-[#0B1224] space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-[#4E5D7C] dark:text-[#9DB0D4] font-mono tabular-nums">
                          {worldName} · {goal.targetHoursPerWeek} hrs/wk · Due {goal.targetDate}
                        </p>
                        <h3 className="text-sm font-semibold text-[#101B35] dark:text-[#F5F8FF] mt-0.5">
                          {goal.title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteGoal(goal.id)}
                        aria-label={`Delete goal ${goal.title}`}
                        className="p-1.5 rounded-lg text-[#4E5D7C] hover:text-[#E14D56] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={10}
                        disabled={isDone}
                        value={goal.progressPct}
                        onChange={(e) => onUpdateGoalProgress(goal.id, Number(e.target.value))}
                        className="flex-1 accent-[#3978F6]"
                      />
                      <span
                        className={`text-xs font-mono tabular-nums font-semibold shrink-0 ${
                          isDone ? 'text-[#25B982]' : 'text-[#101B35] dark:text-[#F5F8FF]'
                        }`}
                      >
                        {isDone ? 'Completed' : `${goal.progressPct}%`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
