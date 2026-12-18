import { useMemo, useState } from 'react';
import { Award, CheckCircle2, ExternalLink, Heart, Lock, Plus, Sparkles } from 'lucide-react';
import { SKILL_WORLDS } from '../data/curriculum.ts';
import { requestProjectCritique, type ProjectCritiqueResponse } from '../lib/api.ts';
import type {
  AchievementDefinition,
  AchievementUnlock,
  LanguageCode,
  ProjectShowcase,
  WorldId,
} from '../types/skillmap.ts';

interface ShowcaseAchievementsViewProps {
  language: LanguageCode;
  isSignedIn: boolean;
  allAchievements: AchievementDefinition[];
  unlockedAchievements: AchievementUnlock[];
  showcases: ProjectShowcase[];
  likedShowcaseIds: string[];
  onPublishShowcase: (input: {
    title: string;
    worldId: WorldId;
    summary: string;
    demoUrl?: string;
    codeSnippet?: string;
    tags: string[];
    aiCritiqueSummary?: string;
  }) => Promise<void>;
  onToggleLike: (showcaseId: string) => Promise<void>;
  onSkyCue: (msg: string) => void;
}

export function ShowcaseAchievementsView({
  language,
  isSignedIn,
  allAchievements,
  unlockedAchievements,
  showcases,
  likedShowcaseIds,
  onPublishShowcase,
  onToggleLike,
  onSkyCue,
}: ShowcaseAchievementsViewProps) {
  const [filterWorld, setFilterWorld] = useState<'all' | WorldId>('all');
  const [composerOpen, setComposerOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [worldId, setWorldId] = useState<WorldId>('algorithms');
  const [summary, setSummary] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [codeSnippet, setCodeSnippet] = useState('');
  const [tagsRaw, setTagsRaw] = useState('algorithms, typescript');
  const [critique, setCritique] = useState<ProjectCritiqueResponse | null>(null);
  const [critiqueLoading, setCritiqueLoading] = useState(false);
  const [critiqueError, setCritiqueError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);

  const unlockedIds = useMemo(
    () => new Set(unlockedAchievements.map((a) => a.achievementId)),
    [unlockedAchievements],
  );

  const visibleShowcases = useMemo(() => {
    if (filterWorld === 'all') return showcases;
    return showcases.filter((s) => s.worldId === filterWorld);
  }, [showcases, filterWorld]);

  const handleRequestCritique = async () => {
    if (title.trim().length < 3 || summary.trim().length < 10) {
      setCritiqueError('Add a project title and at least a short summary first.');
      return;
    }
    setCritiqueLoading(true);
    setCritiqueError(null);
    try {
      const tags = tagsRaw
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 5);
      const res = await requestProjectCritique({
        title: title.trim(),
        worldId,
        summary: summary.trim(),
        codeSnippet: codeSnippet.trim() || undefined,
        tags,
        language,
      });
      setCritique(res);
      onSkyCue(res.critiqueSummary);
    } catch (err) {
      setCritiqueError(err instanceof Error ? err.message : 'Unable to fetch SKY critique.');
    } finally {
      setCritiqueLoading(false);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3 || summary.trim().length < 10) {
      setPublishError('Title (3+ chars) and summary (10+ chars) are required.');
      return;
    }
    setPublishing(true);
    setPublishError(null);
    try {
      const tags = tagsRaw
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 5);
      await onPublishShowcase({
        title: title.trim(),
        worldId,
        summary: summary.trim(),
        demoUrl: demoUrl.trim() || undefined,
        codeSnippet: codeSnippet.trim() || undefined,
        tags,
        aiCritiqueSummary: critique?.critiqueSummary,
      });
      setTitle('');
      setSummary('');
      setDemoUrl('');
      setCodeSnippet('');
      setCritique(null);
      setComposerOpen(false);
      onSkyCue('Your project is live in the Showcase!');
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : 'Failed to publish project.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-10 animate-view-enter">
      {/* Achievements Grid */}
      <section aria-labelledby="achievements-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1
              id="achievements-heading"
              className="text-2xl sm:text-3xl font-bold tracking-tight text-[#101B35] dark:text-[#F5F8FF]"
            >
              Achievements &amp; Project Showcase
            </h1>
            <p className="text-sm text-[#4E5D7C] dark:text-[#9DB0D4] mt-1">
              Every badge represents real verified progress, and every project builds your portfolio.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#4E5D7C] dark:text-[#9DB0D4]">
            {unlockedAchievements.length}/{allAchievements.length} unlocked
          </span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {allAchievements.map((ach) => {
            const isUnlocked = unlockedIds.has(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-2xl border p-4 flex items-start gap-3.5 transition-colors ${
                  isUnlocked
                    ? 'bg-white dark:bg-[#101B35] border-[#25B982]'
                    : 'bg-white/70 dark:bg-[#101B35]/60 border-[#DCE5F6] dark:border-[#22345E]'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isUnlocked
                      ? 'bg-[#25B982]/15 text-[#25B982]'
                      : 'bg-[#EDF2FD] dark:bg-[#162447] text-[#4E5D7C] dark:text-[#9DB0D4]'
                  }`}
                >
                  {isUnlocked ? <Award className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#4E5D7C] dark:text-[#9DB0D4]">
                    <span className={isUnlocked ? 'text-[#25B982] font-medium' : ''}>
                      {isUnlocked ? 'Unlocked' : 'Locked'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">+{ach.xpBonus} XP</span>
                  </div>
                  <h2 className="text-sm font-semibold text-[#101B35] dark:text-[#F5F8FF] mt-0.5">
                    {ach.title}
                  </h2>
                  <p className="text-xs text-[#4E5D7C] dark:text-[#9DB0D4] mt-1 leading-relaxed">
                    {ach.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Project Showcases Section */}
      <section aria-labelledby="showcase-heading" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2
              id="showcase-heading"
              className="text-xl font-bold text-[#101B35] dark:text-[#F5F8FF]"
            >
              Student Project Showcase
            </h2>
            <p className="text-xs text-[#4E5D7C] dark:text-[#9DB0D4] mt-0.5">
              Share what you built, get AI portfolio feedback from SKY, and explore peer work.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setComposerOpen((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#3978F6] text-white text-sm font-medium hover:bg-[#2B66DF] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{composerOpen ? 'Close Form' : 'Publish Project'}</span>
          </button>
        </div>

        {/* World Filter Segmented Control */}
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EDF2FD] dark:bg-[#162447] rounded-xl">
          <button
            type="button"
            onClick={() => setFilterWorld('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              filterWorld === 'all'
                ? 'bg-white dark:bg-[#101B35] text-[#101B35] dark:text-[#F5F8FF] shadow-sm'
                : 'text-[#4E5D7C] dark:text-[#9DB0D4]'
            }`}
          >
            All Worlds
          </button>
          {SKILL_WORLDS.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => setFilterWorld(w.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                filterWorld === w.id
                  ? 'bg-white dark:bg-[#101B35] text-[#101B35] dark:text-[#F5F8FF] shadow-sm'
                  : 'text-[#4E5D7C] dark:text-[#9DB0D4]'
              }`}
            >
              {w.name}
            </button>
          ))}
        </div>

        {/* Publish Project Composer */}
        {composerOpen && (
          <form
            onSubmit={handlePublish}
            className="bg-white dark:bg-[#101B35] border border-[#3978F6]/50 rounded-2xl p-6 space-y-4 animate-view-enter"
          >
            <h3 className="text-base font-semibold text-[#101B35] dark:text-[#F5F8FF]">
              Publish Your Project
            </h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="space-y-1 text-xs font-medium text-[#4E5D7C] dark:text-[#9DB0D4]">
                <span>Project Title</span>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={120}
                  required
                  placeholder="e.g., Interactive Pathfinding Visualizer"
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE5F6] dark:border-[#22345E] bg-[#F5F8FF] dark:bg-[#0B1224] text-sm text-[#101B35] dark:text-[#F5F8FF]"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#4E5D7C] dark:text-[#9DB0D4]">
                <span>Skill World</span>
                <select
                  value={worldId}
                  onChange={(e) => setWorldId(e.target.value as WorldId)}
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE5F6] dark:border-[#22345E] bg-[#F5F8FF] dark:bg-[#0B1224] text-sm text-[#101B35] dark:text-[#F5F8FF]"
                >
                  {SKILL_WORLDS.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-1 text-xs font-medium text-[#4E5D7C] dark:text-[#9DB0D4]">
              <span>Project Summary &amp; What You Learned</span>
              <textarea
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                rows={3}
                maxLength={1200}
                required
                placeholder="Describe what your project solves, key engineering decisions, and what challenged you."
                className="w-full px-3 py-2 rounded-lg border border-[#DCE5F6] dark:border-[#22345E] bg-[#F5F8FF] dark:bg-[#0B1224] text-sm text-[#101B35] dark:text-[#F5F8FF]"
              />
            </label>

            <div className="grid sm:grid-cols-2 gap-4">
              <label className="space-y-1 text-xs font-medium text-[#4E5D7C] dark:text-[#9DB0D4]">
                <span>Demo or Repository URL (optional)</span>
                <input
                  type="url"
                  value={demoUrl}
                  onChange={(e) => setDemoUrl(e.target.value)}
                  maxLength={300}
                  placeholder="https://github.com/..."
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE5F6] dark:border-[#22345E] bg-[#F5F8FF] dark:bg-[#0B1224] text-sm text-[#101B35] dark:text-[#F5F8FF]"
                />
              </label>
              <label className="space-y-1 text-xs font-medium text-[#4E5D7C] dark:text-[#9DB0D4]">
                <span>Tags (comma-separated, max 5)</span>
                <input
                  type="text"
                  value={tagsRaw}
                  onChange={(e) => setTagsRaw(e.target.value)}
                  placeholder="algorithms, visualization, react"
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE5F6] dark:border-[#22345E] bg-[#F5F8FF] dark:bg-[#0B1224] text-sm text-[#101B35] dark:text-[#F5F8FF]"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs font-medium text-[#4E5D7C] dark:text-[#9DB0D4]">
              <span>Key Code Snippet (optional)</span>
              <textarea
                value={codeSnippet}
                onChange={(e) => setCodeSnippet(e.target.value)}
                rows={3}
                maxLength={6000}
                placeholder="Paste a core function or architecture highlight..."
                className="w-full px-3 py-2 rounded-lg border border-[#DCE5F6] dark:border-[#22345E] bg-[#0B1224] text-xs font-mono text-[#F5F8FF]"
              />
            </label>

            {critique && (
              <div className="rounded-xl bg-[#F5F8FF] dark:bg-[#0B1224] border border-[#DCE5F6] dark:border-[#22345E] p-4 space-y-2 text-xs">
                <p className="font-semibold text-[#3978F6] dark:text-[#36D9E8]">
                  SKY Portfolio Critique
                </p>
                <p className="text-[#101B35] dark:text-[#F5F8FF]">{critique.critiqueSummary}</p>
                <ul className="space-y-1 text-[#4E5D7C] dark:text-[#9DB0D4]">
                  {critique.strengths.map((s) => (
                    <li key={s} className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#25B982] shrink-0" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-[#4E5D7C] dark:text-[#9DB0D4]">
                  Next iteration: {critique.nextIteration}
                </p>
              </div>
            )}

            {(critiqueError || publishError) && (
              <p className="text-xs text-[#E14D56]">{critiqueError || publishError}</p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleRequestCritique}
                disabled={critiqueLoading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#DCE5F6] dark:border-[#22345E] bg-[#F5F8FF] dark:bg-[#162447] text-xs font-medium text-[#101B35] dark:text-[#F5F8FF] hover:border-[#3978F6]"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#3978F6] dark:text-[#36D9E8]" />
                <span>{critiqueLoading ? 'Reviewing...' : 'Get SKY Critique'}</span>
              </button>
              <button
                type="submit"
                disabled={publishing}
                className="px-4 py-2 rounded-lg bg-[#25B982] text-white text-xs font-medium hover:bg-[#1E9E6E] disabled:opacity-50"
              >
                {publishing ? 'Publishing...' : 'Publish & Claim +60 XP'}
              </button>
            </div>
          </form>
        )}

        {/* Showcases Gallery */}
        {visibleShowcases.length === 0 ? (
          <div className="bg-white dark:bg-[#101B35] border border-[#DCE5F6] dark:border-[#22345E] rounded-2xl p-10 text-center space-y-3">
            <h3 className="text-base font-semibold text-[#101B35] dark:text-[#F5F8FF]">
              No published projects in this view yet
            </h3>
            <p className="text-sm text-[#4E5D7C] dark:text-[#9DB0D4] max-w-md mx-auto">
              {isSignedIn
                ? 'Be the first to publish a project showcase and invite SKY to review your architecture.'
                : 'Sign in with Google or click Publish Project above to create your first portfolio showcase.'}
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {visibleShowcases.map((project) => {
              const worldName =
                SKILL_WORLDS.find((w) => w.id === project.worldId)?.name || project.worldId;
              const liked = likedShowcaseIds.includes(project.id);
              return (
                <article
                  key={project.id}
                  className="bg-white dark:bg-[#101B35] border border-[#DCE5F6] dark:border-[#22345E] rounded-2xl p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3 text-xs text-[#4E5D7C] dark:text-[#9DB0D4]">
                      <span>
                        {worldName} · by {project.authorName}
                      </span>
                      {project.tags.length > 0 && (
                        <span className="truncate font-mono">{project.tags.join(' / ')}</span>
                      )}
                    </div>
                    <h3 className="text-lg font-bold text-[#101B35] dark:text-[#F5F8FF]">
                      {project.title}
                    </h3>
                    <p className="text-sm text-[#4E5D7C] dark:text-[#9DB0D4] leading-relaxed">
                      {project.summary}
                    </p>
                    {project.codeSnippet && (
                      <pre className="rounded-xl bg-[#0B1224] text-[#36D9E8] p-3 text-xs font-mono overflow-x-auto max-h-36">
                        {project.codeSnippet}
                      </pre>
                    )}
                    {project.aiCritiqueSummary && (
                      <div className="rounded-xl bg-[#F5F8FF] dark:bg-[#0B1224] border border-[#DCE5F6] dark:border-[#22345E] p-3 text-xs text-[#101B35] dark:text-[#F5F8FF]">
                        <span className="font-semibold text-[#3978F6] dark:text-[#36D9E8]">
                          SKY Critique:{' '}
                        </span>
                        {project.aiCritiqueSummary}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#DCE5F6] dark:border-[#22345E]">
                    <button
                      type="button"
                      onClick={() => onToggleLike(project.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono tabular-nums border transition-colors ${
                        liked
                          ? 'border-[#E14D56]/40 bg-[#E14D56]/10 text-[#E14D56]'
                          : 'border-[#DCE5F6] dark:border-[#22345E] text-[#4E5D7C] dark:text-[#9DB0D4] hover:border-[#3978F6]'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
                      <span>{project.likesCount}</span>
                    </button>

                    {project.demoUrl && (
                      <a
                        href={project.demoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3978F6] dark:text-[#36D9E8] hover:underline"
                      >
                        <span>Open Link</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
