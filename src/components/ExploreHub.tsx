import { useState } from 'react';
import {
  ArrowRight,
  Compass,
  Mic,
  Moon,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SKILL_WORLDS } from '../data/curriculum.ts';
import { requestSkillDiscovery, type SkillDiscoveryRecommendation } from '../lib/api.ts';
import { xpBoundsForLevel } from '../lib/progression.ts';
import {
  isSpeechRecognitionSupported,
  startVoiceListening,
  SUPPORTED_LANGUAGES,
} from '../lib/speech.ts';
import type {
  AppTab,
  ChallengeSubmission,
  DailyMission,
  LanguageCode,
  LearningGoal,
  SkyEmotion,
  SkillProgress,
  StudentProfile,
  WorldId,
} from '../types/skillmap.ts';
import { SkyAvatar3D } from './SkyAvatar3D.tsx';

interface ExploreHubProps {
  profile: StudentProfile;
  goals: LearningGoal[];
  missions: DailyMission[];
  skillProgress: SkillProgress[];
  challengeSubmissions: ChallengeSubmission[];
  isDark: boolean;
  onToggleTheme: () => void;
  onLanguageChange: (lang: LanguageCode) => void;
  skyEmotion: SkyEmotion;
  skySpeechText: string;
  skySpeaking: boolean;
  voiceOutputEnabled: boolean;
  onToggleVoiceOutput: () => void;
  onSkyPrompt: (text: string) => Promise<void>;
  onSkyTap: () => void;
  onNavigate: (tab: AppTab) => void;
  onSelectWorld: (worldId: WorldId) => void;
  onAdoptDiscoveryGoal: (rec: SkillDiscoveryRecommendation) => Promise<void>;
}

export function ExploreHub({
  profile,
  goals,
  missions,
  skillProgress,
  challengeSubmissions,
  isDark,
  onToggleTheme,
  onLanguageChange,
  skyEmotion,
  skySpeechText,
  skySpeaking,
  voiceOutputEnabled,
  onToggleVoiceOutput,
  onSkyPrompt,
  onSkyTap,
  onNavigate,
  onSelectWorld,
  onAdoptDiscoveryGoal,
}: ExploreHubProps) {
  const [quickInput, setQuickInput] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  // Skill Discovery interactive state
  const [discoveryOpen, setDiscoveryOpen] = useState(false);
  const [interests, setInterests] = useState('Building intelligent web tools and clean algorithms');
  const [experienceLevel, setExperienceLevel] = useState('Beginner-Intermediate');
  const [weeklyHours, setWeeklyHours] = useState(5);
  const [preferredStyle, setPreferredStyle] = useState('Hands-on coding challenges');
  const [discoveryLoading, setDiscoveryLoading] = useState(false);
  const [discoveryError, setDiscoveryError] = useState<string | null>(null);
  const [recommendation, setRecommendation] = useState<SkillDiscoveryRecommendation | null>(null);

  const levelStats = xpBoundsForLevel(profile.xp);
  const weeklyPct = Math.min(
    100,
    Math.round((profile.weeklyXpEarned / Math.max(1, profile.weeklyTargetXp)) * 100),
  );

  const activeMissions = missions.filter((m) => m.status === 'active').slice(0, 3);
  const completedMissionsCount = missions.filter((m) => m.status === 'completed').length;
  const masteredNodesCount = skillProgress.filter((p) => p.status === 'mastered').length;
  const solvedChallengesCount = challengeSubmissions.filter((c) => c.status === 'solved').length;
  const currentWorld = SKILL_WORLDS.find((w) => w.id === profile.activeWorldId) || SKILL_WORLDS[0];

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickInput.trim()) return;
    const text = quickInput.trim();
    setQuickInput('');
    await onSkyPrompt(text);
  };

  const handleVoiceToggle = () => {
    setVoiceError(null);
    setListening(true);
    startVoiceListening(
      profile.preferredLanguage,
      async (transcript) => {
        setQuickInput(transcript);
        await onSkyPrompt(transcript);
        setQuickInput('');
      },
      (errMsg) => setVoiceError(errMsg),
      () => setListening(false),
    );
  };

  const handleRunDiscovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setDiscoveryLoading(true);
    setDiscoveryError(null);
    try {
      const rec = await requestSkillDiscovery({
        interests,
        experienceLevel,
        weeklyHours,
        preferredStyle,
        language: profile.preferredLanguage,
      });
      setRecommendation(rec);
    } catch (err) {
      setDiscoveryError(err instanceof Error ? err.message : 'Unable to generate roadmap.');
    } finally {
      setDiscoveryLoading(false);
    }
  };

  const milestoneBars = [
    {
      label: 'Nodes Mastered',
      value: masteredNodesCount,
      target: 11,
      color: '#3978F6',
    },
    {
      label: 'Challenges Solved',
      value: solvedChallengesCount,
      target: 5,
      color: '#36D9E8',
    },
    {
      label: 'Missions Done',
      value: completedMissionsCount,
      target: Math.max(3, missions.length),
      color: '#25B982',
    },
    {
      label: 'Active Goals',
      value: goals.length,
      target: Math.max(2, goals.length),
      color: '#F5AE42',
    },
  ];

  return (
    <div className="space-y-8 animate-view-enter">
      {/* Workspace Utility Bar (below TopBar, preserving clean 3-zone header) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="text-xs text-[#4E5D7C] dark:text-[#9DB0D4] font-mono tabular-nums">
          <span>Level {levelStats.level}</span>
          <span className="mx-2" aria-hidden="true">·</span>
          <span>{profile.xp} XP</span>
          <span className="mx-2" aria-hidden="true">·</span>
          <span>{profile.streakDays}-day streak</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="inline-flex items-center gap-2 text-xs text-[#4E5D7C] dark:text-[#9DB0D4]">
            <span>SKY Language</span>
            <select
              aria-label="SKY Language"
              value={profile.preferredLanguage}
              onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
              className="px-2.5 py-1.5 rounded-lg border border-[#DCE5F6] dark:border-[#22345E] bg-white dark:bg-[#101B35] text-xs font-medium text-[#101B35] dark:text-[#F5F8FF]"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeLabel}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE5F6] dark:border-[#22345E] bg-white dark:bg-[#101B35] text-xs font-medium text-[#101B35] dark:text-[#F5F8FF] hover:bg-[#EDF2FD] dark:hover:bg-[#162447] transition-colors whitespace-nowrap shrink-0"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{isDark ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </div>

      {/* Hero Split Stage: Student Momentum + Interactive 3D SKY Companion */}
      <section className="grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Student Progression & Primary Action */}
        <div className="lg:col-span-7 bg-white dark:bg-[#101B35] border border-[#DCE5F6] dark:border-[#22345E] rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <p className="text-xs font-medium text-[#3978F6] dark:text-[#36D9E8]">
              Active Journey · {currentWorld.name}
            </p>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#101B35] dark:text-[#F5F8FF] [text-wrap:balance]">
              Welcome back, {profile.displayName}. Let&apos;s build real skill today.
            </h1>
            <p className="text-sm sm:text-base text-[#4E5D7C] dark:text-[#9DB0D4] max-w-xl leading-relaxed">
              Continue through interactive skill worlds, test live code solutions, or ask SKY to map a custom weekly learning plan in your preferred language.
            </p>
          </div>

          {/* Animated Level & Weekly Milestone Progress */}
          <div className="grid sm:grid-cols-2 gap-5 pt-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="font-sans font-medium text-[#101B35] dark:text-[#F5F8FF]">
                  Level {levelStats.level} Progress
                </span>
                <span className="text-[#4E5D7C] dark:text-[#9DB0D4]">
                  {levelStats.progressInLevel}/{levelStats.levelSpan} XP
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[#EDF2FD] dark:bg-[#162447] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#3978F6] transition-all duration-500"
                  style={{ width: `${levelStats.progressPct}%` }}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="font-sans font-medium text-[#101B35] dark:text-[#F5F8FF]">
                  Weekly XP Goal
                </span>
                <span className="text-[#4E5D7C] dark:text-[#9DB0D4]">
                  {profile.weeklyXpEarned}/{profile.weeklyTargetXp} XP ({weeklyPct}%)
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[#EDF2FD] dark:bg-[#162447] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#25B982] transition-all duration-500"
                  style={{ width: `${weeklyPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('worlds')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#3978F6] text-white text-sm font-medium hover:bg-[#2B66DF] transition-colors whitespace-nowrap shrink-0 active:scale-[0.98]"
            >
              <span>Continue Learning</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setDiscoveryOpen((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#DCE5F6] dark:border-[#22345E] bg-[#F5F8FF] dark:bg-[#162447] text-sm font-medium text-[#101B35] dark:text-[#F5F8FF] hover:border-[#3978F6] transition-colors whitespace-nowrap shrink-0"
            >
              <Compass className="w-4 h-4 text-[#3978F6] dark:text-[#36D9E8]" />
              <span>Skill Discovery</span>
            </button>
          </div>
        </div>

        {/* Right: 3D SKY Mascot & Multilingual Voice Stage */}
        <div className="lg:col-span-5 bg-[#101B35] text-[#F5F8FF] rounded-2xl p-6 flex flex-col justify-between gap-4 border border-[#22345E]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">SKY Companion</h2>
              <p className="text-xs text-[#9DB0D4]">Click SKY to wave or ask a question below</p>
            </div>
            <button
              type="button"
              onClick={onToggleVoiceOutput}
              aria-label={voiceOutputEnabled ? 'Mute SKY voice' : 'Enable SKY voice'}
              className="p-2 rounded-lg bg-[#162447] text-[#36D9E8] hover:bg-[#22345E] transition-colors"
            >
              {voiceOutputEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>

          <SkyAvatar3D
            emotion={skyEmotion}
            speaking={skySpeaking}
            size="hero"
            onInteract={onSkyTap}
          />

          {/* Contextual Speech Bubble */}
          <div className="rounded-xl bg-[#162447] border border-[#22345E] p-3.5 text-sm leading-relaxed text-[#F5F8FF]">
            {skySpeechText}
          </div>

          {/* Quick Ask SKY + Voice Input */}
          <form onSubmit={handleQuickSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={quickInput}
              onChange={(e) => setQuickInput(e.target.value)}
              placeholder="Ask SKY anything in your language..."
              className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#0B1224] border border-[#22345E] text-sm text-[#F5F8FF] placeholder:text-[#9DB0D4]/60 focus:outline-none focus:border-[#36D9E8]"
            />
            {isSpeechRecognitionSupported() && (
              <button
                type="button"
                onClick={handleVoiceToggle}
                disabled={listening}
                aria-label="Speak to SKY"
                className={`p-2.5 rounded-lg border transition-colors shrink-0 ${
                  listening
                    ? 'bg-[#25B982] border-[#25B982] text-white'
                    : 'bg-[#162447] border-[#22345E] text-[#36D9E8] hover:border-[#36D9E8]'
                }`}
              >
                <Mic className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              className="px-3.5 py-2 rounded-lg bg-[#3978F6] text-white text-sm font-medium hover:bg-[#2B66DF] transition-colors shrink-0"
            >
              Ask
            </button>
          </form>
          {voiceError && <p className="text-xs text-[#F5AE42]">{voiceError}</p>}
        </div>
      </section>

      {/* Expandable Skill Discovery Experience */}
      {discoveryOpen && (
        <section className="bg-white dark:bg-[#101B35] border border-[#3978F6]/50 rounded-2xl p-6 space-y-5 animate-view-enter">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#101B35] dark:text-[#F5F8FF]">
                Skill Discovery Compass
              </h2>
              <p className="text-xs text-[#4E5D7C] dark:text-[#9DB0D4]">
                Tell SKY what excites you and get a tailored learning world and weekly goal.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDiscoveryOpen(false)}
              className="text-xs font-medium text-[#4E5D7C] dark:text-[#9DB0D4] hover:text-[#101B35]"
            >
              Close
            </button>
          </div>

          <form onSubmit={handleRunDiscovery} className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="space-y-1 text-xs font-medium text-[#4E5D7C] dark:text-[#9DB0D4]">
              <span>What do you want to build or master?</span>
              <input
                type="text"
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-[#DCE5F6] dark:border-[#22345E] bg-[#F5F8FF] dark:bg-[#0B1224] text-sm text-[#101B35] dark:text-[#F5F8FF]"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-[#4E5D7C] dark:text-[#9DB0D4]">
              <span>Current experience</span>
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#DCE5F6] dark:border-[#22345E] bg-[#F5F8FF] dark:bg-[#0B1224] text-sm text-[#101B35] dark:text-[#F5F8FF]"
              >
                <option value="Newcomer">Newcomer</option>
                <option value="Beginner-Intermediate">Beginner-Intermediate</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced builder">Advanced builder</option>
              </select>
            </label>
            <label className="space-y-1 text-xs font-medium text-[#4E5D7C] dark:text-[#9DB0D4]">
              <span>Weekly study hours ({weeklyHours}h)</span>
              <input
                type="range"
                min={1}
                max={20}
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(Number(e.target.value))}
                className="w-full mt-2 accent-[#3978F6]"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-[#4E5D7C] dark:text-[#9DB0D4]">
              <span>Preferred learning style</span>
              <select
                value={preferredStyle}
                onChange={(e) => setPreferredStyle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#DCE5F6] dark:border-[#22345E] bg-[#F5F8FF] dark:bg-[#0B1224] text-sm text-[#101B35] dark:text-[#F5F8FF]"
              >
                <option value="Hands-on coding challenges">Hands-on coding challenges</option>
                <option value="Visual simulations & theory">Visual simulations &amp; theory</option>
                <option value="Project-driven building">Project-driven building</option>
              </select>
            </label>
            <div className="sm:col-span-2 lg:col-span-4 flex items-center gap-3">
              <button
                type="submit"
                disabled={discoveryLoading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#3978F6] text-white text-sm font-medium hover:bg-[#2B66DF] disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>{discoveryLoading ? 'Mapping your path...' : 'Generate Personalized Path'}</span>
              </button>
              {discoveryError && <span className="text-xs text-[#E14D56]">{discoveryError}</span>}
            </div>
          </form>

          {recommendation && (
            <div className="rounded-xl bg-[#F5F8FF] dark:bg-[#0B1224] border border-[#DCE5F6] dark:border-[#22345E] p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#3978F6] dark:text-[#36D9E8]">
                    Recommended World · {SKILL_WORLDS.find((w) => w.id === recommendation.recommendedWorldId)?.name}
                  </p>
                  <h3 className="text-base font-semibold text-[#101B35] dark:text-[#F5F8FF] mt-0.5">
                    {recommendation.recommendedGoalTitle}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await onAdoptDiscoveryGoal(recommendation);
                    onSelectWorld(recommendation.recommendedWorldId);
                    setDiscoveryOpen(false);
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#25B982] text-white text-xs font-medium hover:bg-[#1E9E6E]"
                >
                  Adopt Goal &amp; Enter World
                </button>
              </div>
              <p className="text-sm text-[#4E5D7C] dark:text-[#9DB0D4]">{recommendation.rationale}</p>
              <ul className="space-y-1 text-xs text-[#101B35] dark:text-[#F5F8FF]">
                {recommendation.firstSteps.map((step) => (
                  <li key={step}>• {step}</li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Lower Two-Column Grid: Today's Daily Missions + Weekly Milestones Breakdown */}
      <section className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white dark:bg-[#101B35] border border-[#DCE5F6] dark:border-[#22345E] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#101B35] dark:text-[#F5F8FF]">
                Today&apos;s Daily Missions
              </h2>
              <p className="text-xs text-[#4E5D7C] dark:text-[#9DB0D4]">
                Focused steps toward your current learning goals
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('missions')}
              className="text-xs font-medium text-[#3978F6] dark:text-[#36D9E8] hover:underline whitespace-nowrap shrink-0"
            >
              Manage all
            </button>
          </div>

          {activeMissions.length === 0 ? (
            <div className="rounded-xl bg-[#F5F8FF] dark:bg-[#0B1224] p-5 text-center space-y-2">
              <p className="text-sm font-medium text-[#101B35] dark:text-[#F5F8FF]">
                All active missions completed!
              </p>
              <p className="text-xs text-[#4E5D7C] dark:text-[#9DB0D4]">
                Head to Missions to generate fresh personalized tasks with SKY.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeMissions.map((m) => (
                <div
                  key={m.id}
                  className="p-3.5 rounded-xl border border-[#DCE5F6] dark:border-[#22345E] bg-[#F5F8FF] dark:bg-[#0B1224] flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#101B35] dark:text-[#F5F8FF] truncate">
                      {m.title}
                    </p>
                    <p className="text-xs text-[#4E5D7C] dark:text-[#9DB0D4] font-mono tabular-nums mt-0.5">
                      +{m.xpReward} XP · {m.currentCount}/{m.targetCount} complete
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('missions')}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#101B35] border border-[#DCE5F6] dark:border-[#22345E] text-xs font-medium text-[#101B35] dark:text-[#F5F8FF] hover:border-[#3978F6] whitespace-nowrap shrink-0"
                  >
                    Open
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Real Weekly Milestones Interactive Progress Chart */}
        <div className="lg:col-span-6 bg-white dark:bg-[#101B35] border border-[#DCE5F6] dark:border-[#22345E] rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#101B35] dark:text-[#F5F8FF]">
                Milestone Progress
              </h2>
              <p className="text-xs text-[#4E5D7C] dark:text-[#9DB0D4]">
                Live breakdown from your mastered nodes, solved challenges, and missions
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {milestoneBars.map((item) => {
              const pct = Math.min(100, Math.round((item.value / Math.max(1, item.target)) * 100));
              return (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#101B35] dark:text-[#F5F8FF]">{item.label}</span>
                    <span className="font-mono tabular-nums text-[#4E5D7C] dark:text-[#9DB0D4]">
                      {item.value} / {item.target}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#EDF2FD] dark:bg-[#162447] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: item.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
