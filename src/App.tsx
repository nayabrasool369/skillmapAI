import { useCallback, useEffect, useState } from 'react';
import { CelebrationToast } from './components/CelebrationToast.tsx';
import { CodingChallengesView } from './components/CodingChallengesView.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { ExploreHub } from './components/ExploreHub.tsx';
import { MissionsGoalsView } from './components/MissionsGoalsView.tsx';
import { MobileNav } from './components/MobileNav.tsx';
import { ShowcaseAchievementsView } from './components/ShowcaseAchievementsView.tsx';
import { SkillWorldsView } from './components/SkillWorldsView.tsx';
import { SkyCompanionDrawer } from './components/SkyCompanionDrawer.tsx';
import { TopBar } from './components/TopBar.tsx';
import { useSkillMapStore } from './hooks/useSkillMapStore.ts';
import { sendSkyChat, type SkillDiscoveryRecommendation } from './lib/api.ts';
import { speakSkyMessage, stopSkySpeech, SUPPORTED_LANGUAGES } from './lib/speech.ts';
import type { AppTab, LanguageCode, SkyChatMessage, SkyEmotion, WorldId } from './types/skillmap.ts';

function SkillMapShell() {
  const store = useSkillMapStore();
  const [activeTab, setActiveTab] = useState<AppTab>('explore');
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('skillmap_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [skyEmotion, setSkyEmotion] = useState<SkyEmotion>('idle');
  const [skySpeaking, setSkySpeaking] = useState(false);
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [skyLoading, setSkyLoading] = useState(false);
  const [skyError, setSkyError] = useState<string | null>(null);
  const [skySpeechText, setSkySpeechText] = useState(
    SUPPORTED_LANGUAGES[0].greeting,
  );
  const [chatHistory, setChatHistory] = useState<SkyChatMessage[]>([
    {
      id: 'welcome',
      role: 'sky',
      text: SUPPORTED_LANGUAGES[0].greeting,
      emotion: 'encouraging',
      timestamp: Date.now(),
    },
  ]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('skillmap_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  const speakAndDisplay = useCallback(
    (text: string, emotion: SkyEmotion, lang: LanguageCode) => {
      setSkySpeechText(text);
      setSkyEmotion(emotion);
      if (voiceOutputEnabled) {
        speakSkyMessage(
          text,
          lang,
          () => setSkySpeaking(true),
          () => {
            setSkySpeaking(false);
            setSkyEmotion('idle');
          },
        );
      } else {
        setTimeout(() => setSkyEmotion('idle'), 2600);
      }
    },
    [voiceOutputEnabled],
  );

  const handleLanguageChange = async (lang: LanguageCode) => {
    await store.updatePreferences({ preferredLanguage: lang });
    const entry = SUPPORTED_LANGUAGES.find((l) => l.code === lang) || SUPPORTED_LANGUAGES[0];
    speakAndDisplay(entry.greeting, 'encouraging', lang);
  };

  const handleSkyPrompt = async (text: string) => {
    const userMsg: SkyChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
      timestamp: Date.now(),
    };
    setChatHistory((prev) => [...prev, userMsg]);
    setSkyEmotion('thinking');
    setSkyLoading(true);
    setSkyError(null);

    try {
      const response = await sendSkyChat({
        message: text,
        language: store.profile.preferredLanguage,
        history: chatHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        context: {
          tab: activeTab,
          activeWorldId: store.profile.activeWorldId,
          level: store.profile.level,
          xp: store.profile.xp,
          focusLabel: `Tab: ${activeTab}`,
        },
      });

      const skyMsg: SkyChatMessage = {
        id: `sky-${Date.now()}`,
        role: 'sky',
        text: response.reply,
        emotion: response.emotion,
        followUpTip: response.followUpTip,
        timestamp: Date.now(),
      };
      setChatHistory((prev) => [...prev, skyMsg]);
      speakAndDisplay(response.reply, response.emotion, store.profile.preferredLanguage);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unable to reach SKY mentor.';
      setSkyError(errMsg);
      setSkyEmotion('idle');
      setSkySpeechText(errMsg);
    } finally {
      setSkyLoading(false);
    }
  };

  const handleToggleVoiceOutput = () => {
    setVoiceOutputEnabled((prev) => {
      if (prev) stopSkySpeech();
      return !prev;
    });
  };

  const handleAdoptDiscoveryGoal = async (rec: SkillDiscoveryRecommendation) => {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + 21);
    await store.addGoal({
      title: rec.recommendedGoalTitle,
      worldId: rec.recommendedWorldId,
      targetHoursPerWeek: rec.targetHoursPerWeek,
      targetDate: targetDate.toISOString().slice(0, 10),
    });
    await store.updatePreferences({ activeWorldId: rec.recommendedWorldId });
    speakAndDisplay(
      `Goal added! Let's dive into your recommended world.`,
      'celebrating',
      store.profile.preferredLanguage,
    );
    setActiveTab('worlds');
  };

  return (
    <div className="min-h-screen bg-[#F5F8FF] dark:bg-[#0B1224] text-[#101B35] dark:text-[#F5F8FF] pb-24 md:pb-12">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={store.user}
        displayName={store.profile.displayName}
        onSignIn={store.handleSignIn}
        onSignOut={store.handleSignOut}
      />

      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Non-blocking auth / connectivity notice when needed */}
        {!store.firebaseOnline && (
          <div className="rounded-xl border border-[#F5AE42]/50 bg-[#F5AE42]/10 px-4 py-2.5 text-xs text-[#101B35] dark:text-[#F5F8FF]">
            Offline or unreachable Firestore connection detected. Changes stay cached until reconnected.
          </div>
        )}

        {store.authError && (
          <div className="rounded-xl border border-[#E14D56]/40 bg-[#E14D56]/10 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#E14D56]">
            <span>{store.authError}</span>
            <button
              type="button"
              onClick={() => store.setAuthError(null)}
              className="font-medium underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {!store.user && store.authReady && (
          <div className="rounded-xl border border-[#DCE5F6] dark:border-[#22345E] bg-white dark:bg-[#101B35] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-[#4E5D7C] dark:text-[#9DB0D4]">
              Exploring in local preview mode. Sign in with Google to save your XP, goals, and showcases to your cloud account.
            </p>
            <button
              type="button"
              onClick={store.handleSignIn}
              className="text-xs font-semibold text-[#3978F6] dark:text-[#36D9E8] hover:underline whitespace-nowrap"
            >
              Sign in to sync
            </button>
          </div>
        )}

        {/* Loading skeleton while authenticated user data loads */}
        {store.loadingData ? (
          <div className="grid lg:grid-cols-12 gap-6 animate-pulse">
            <div className="lg:col-span-7 h-72 rounded-2xl bg-white dark:bg-[#101B35] border border-[#DCE5F6] dark:border-[#22345E]" />
            <div className="lg:col-span-5 h-72 rounded-2xl bg-[#101B35]/90 border border-[#22345E]" />
          </div>
        ) : (
          <>
            {activeTab === 'explore' && (
              <ExploreHub
                profile={store.profile}
                goals={store.goals}
                missions={store.missions}
                skillProgress={store.skillProgress}
                challengeSubmissions={store.challengeSubmissions}
                isDark={isDark}
                onToggleTheme={() => setIsDark((d) => !d)}
                onLanguageChange={handleLanguageChange}
                skyEmotion={skyEmotion}
                skySpeechText={skySpeechText}
                skySpeaking={skySpeaking}
                voiceOutputEnabled={voiceOutputEnabled}
                onToggleVoiceOutput={handleToggleVoiceOutput}
                onSkyPrompt={handleSkyPrompt}
                onSkyTap={() =>
                  speakAndDisplay(
                    'Tap a Skill World or Coding Challenge whenever you are ready to earn XP!',
                    'encouraging',
                    store.profile.preferredLanguage,
                  )
                }
                onNavigate={setActiveTab}
                onSelectWorld={(worldId: WorldId) =>
                  store.updatePreferences({ activeWorldId: worldId })
                }
                onAdoptDiscoveryGoal={handleAdoptDiscoveryGoal}
              />
            )}

            {activeTab === 'worlds' && (
              <SkillWorldsView
                activeWorldId={store.profile.activeWorldId}
                onSelectWorld={(worldId: WorldId) =>
                  store.updatePreferences({ activeWorldId: worldId })
                }
                skillProgress={store.skillProgress}
                onMasterNode={async (worldId, nodeId, quizScore, xpReward) => {
                  await store.masterSkillNode(worldId, nodeId, quizScore, xpReward);
                  speakAndDisplay(
                    `Awesome work mastering that skill node!`,
                    'celebrating',
                    store.profile.preferredLanguage,
                  );
                }}
                onSkyCue={(msg) =>
                  speakAndDisplay(msg, 'encouraging', store.profile.preferredLanguage)
                }
              />
            )}

            {activeTab === 'missions' && (
              <MissionsGoalsView
                activeWorldId={store.profile.activeWorldId}
                level={store.profile.level}
                language={store.profile.preferredLanguage}
                missions={store.missions}
                goals={store.goals}
                skillProgress={store.skillProgress}
                onAdvanceMission={store.advanceMission}
                onReplaceDailyMissions={store.replaceDailyMissions}
                onAddGoal={store.addGoal}
                onUpdateGoalProgress={store.updateGoalProgress}
                onDeleteGoal={store.deleteGoal}
                onSkyCue={(msg) =>
                  speakAndDisplay(msg, 'encouraging', store.profile.preferredLanguage)
                }
              />
            )}

            {activeTab === 'challenges' && (
              <CodingChallengesView
                language={store.profile.preferredLanguage}
                submissions={store.challengeSubmissions}
                onRecordResult={store.recordChallengeResult}
                onSkyCue={(msg) =>
                  speakAndDisplay(msg, 'celebrating', store.profile.preferredLanguage)
                }
              />
            )}

            {activeTab === 'showcase' && (
              <ShowcaseAchievementsView
                language={store.profile.preferredLanguage}
                isSignedIn={Boolean(store.user)}
                allAchievements={store.allAchievementDefs}
                unlockedAchievements={store.achievements}
                showcases={store.showcases}
                likedShowcaseIds={store.likedShowcaseIds}
                onPublishShowcase={store.publishShowcase}
                onToggleLike={store.toggleShowcaseLike}
                onSkyCue={(msg) =>
                  speakAndDisplay(msg, 'celebrating', store.profile.preferredLanguage)
                }
              />
            )}
          </>
        )}
      </main>

      <MobileNav activeTab={activeTab} onSelectTab={setActiveTab} />

      <CelebrationToast event={store.celebration} onDismiss={store.dismissCelebration} />

      <SkyCompanionDrawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        emotion={skyEmotion}
        speaking={skySpeaking}
        loading={skyLoading}
        language={store.profile.preferredLanguage}
        onLanguageChange={handleLanguageChange}
        voiceOutputEnabled={voiceOutputEnabled}
        onToggleVoiceOutput={handleToggleVoiceOutput}
        messages={chatHistory}
        onSendMessage={handleSkyPrompt}
        error={skyError}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SkillMapShell />
    </ErrorBoundary>
  );
}
