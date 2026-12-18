import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutStudent,
  testFirestoreConnection,
} from '../lib/firebase.ts';
import {
  ACHIEVEMENTS,
  computeNextStreak,
  evaluateNewlyUnlockedAchievements,
  getIsoWeekKey,
  getTodayDateKey,
  levelFromXp,
} from '../lib/progression.ts';
import type {
  AchievementDefinition,
  AchievementUnlock,
  ChallengeSubmission,
  DailyMission,
  LanguageCode,
  LearningGoal,
  ProjectShowcase,
  SkillProgress,
  StudentProfile,
  WorldId,
} from '../types/skillmap.ts';

const GUEST_STORAGE_KEY = 'skillmap_guest_state_v1';

function createDefaultProfile(uid: string, displayName: string): StudentProfile {
  return {
    uid,
    displayName: displayName.slice(0, 80) || 'Explorer',
    preferredLanguage: 'en-US',
    xp: 0,
    level: 1,
    streakDays: 1,
    lastActiveDate: getTodayDateKey(),
    activeWorldId: 'algorithms',
    weeklyTargetXp: 350,
    weeklyXpEarned: 0,
    weekKey: getIsoWeekKey(),
  };
}

function createStarterMissions(ownerId: string): DailyMission[] {
  const today = getTodayDateKey();
  return [
    {
      id: `mission-${today}-1`,
      ownerId,
      title: 'Explore Binary Search Bounds',
      description: 'Open Algorithmic Logic and complete the Binary Search Bounds micro-lab and quiz.',
      worldId: 'algorithms',
      missionType: 'lesson',
      xpReward: 70,
      targetCount: 1,
      currentCount: 0,
      status: 'active',
      dateKey: today,
    },
    {
      id: `mission-${today}-2`,
      ownerId,
      title: 'Solve Target Pair Indices',
      description: 'Pass all unit tests in your first live JavaScript coding challenge.',
      worldId: 'algorithms',
      missionType: 'challenge',
      xpReward: 80,
      targetCount: 1,
      currentCount: 0,
      status: 'active',
      dateKey: today,
    },
    {
      id: `mission-${today}-3`,
      ownerId,
      title: 'Set a Weekly Learning Goal',
      description: 'Run Skill Discovery with SKY or add a focused study goal for this week.',
      worldId: 'web-craft',
      missionType: 'reflection',
      xpReward: 50,
      targetCount: 1,
      currentCount: 0,
      status: 'active',
      dateKey: today,
    },
  ];
}

export interface CelebrationEvent {
  id: string;
  title: string;
  subtitle: string;
  xpBonus?: number;
}

export function useSkillMapStore() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [firebaseOnline, setFirebaseOnline] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<StudentProfile>(() => createDefaultProfile('guest', 'Student Explorer'));
  const [goals, setGoals] = useState<LearningGoal[]>([]);
  const [missions, setMissions] = useState<DailyMission[]>(() => createStarterMissions('guest'));
  const [skillProgress, setSkillProgress] = useState<SkillProgress[]>([]);
  const [challengeSubmissions, setChallengeSubmissions] = useState<ChallengeSubmission[]>([]);
  const [achievements, setAchievements] = useState<AchievementUnlock[]>([]);
  const [showcases, setShowcases] = useState<ProjectShowcase[]>([]);
  const [likedShowcaseIds, setLikedShowcaseIds] = useState<string[]>([]);
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null);

  const profileRef = useRef(profile);
  profileRef.current = profile;

  const achievementsRef = useRef(achievements);
  achievementsRef.current = achievements;

  const missionsRef = useRef(missions);
  missionsRef.current = missions;

  const skillProgressRef = useRef(skillProgress);
  skillProgressRef.current = skillProgress;

  const challengeSubmissionsRef = useRef(challengeSubmissions);
  challengeSubmissionsRef.current = challengeSubmissions;

  const showcasesRef = useRef(showcases);
  showcasesRef.current = showcases;

  // Startup Firestore connectivity check
  useEffect(() => {
    testFirestoreConnection().then((ok) => setFirebaseOnline(ok));
  }, []);

  // Load guest preview state from localStorage if unauthenticated
  useEffect(() => {
    if (authReady && !user) {
      try {
        const raw = localStorage.getItem(GUEST_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.profile) setProfile(parsed.profile);
          if (Array.isArray(parsed.goals)) setGoals(parsed.goals);
          if (Array.isArray(parsed.missions) && parsed.missions.length > 0) setMissions(parsed.missions);
          if (Array.isArray(parsed.skillProgress)) setSkillProgress(parsed.skillProgress);
          if (Array.isArray(parsed.challengeSubmissions)) setChallengeSubmissions(parsed.challengeSubmissions);
          if (Array.isArray(parsed.achievements)) setAchievements(parsed.achievements);
          if (Array.isArray(parsed.showcases)) setShowcases(parsed.showcases);
        }
      } catch {
        // ignore invalid local draft
      }
      setLoadingData(false);
    }
  }, [authReady, user]);

  // Persist guest draft locally when signed out
  useEffect(() => {
    if (!authReady || user) return;
    try {
      localStorage.setItem(
        GUEST_STORAGE_KEY,
        JSON.stringify({
          profile,
          goals,
          missions,
          skillProgress,
          challengeSubmissions,
          achievements,
          showcases,
        }),
      );
    } catch {
      // ignore storage quota errors
    }
  }, [authReady, user, profile, goals, missions, skillProgress, challengeSubmissions, achievements, showcases]);

  // Subscribe to auth state & load user records from Firestore
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        return;
      }

      setLoadingData(true);
      try {
        const uid = nextUser.uid;
        const userDocRef = doc(db, 'users', uid);
        const snap = await getDoc(userDocRef).catch((err) =>
          handleFirestoreError(err, OperationType.GET, `users/${uid}`),
        );

        const currentWeek = getIsoWeekKey();
        const today = getTodayDateKey();

        let loadedProfile: StudentProfile;
        if (!snap.exists()) {
          loadedProfile = createDefaultProfile(uid, nextUser.displayName || 'Student Explorer');
          await setDoc(userDocRef, {
            ...loadedProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch((err) => handleFirestoreError(err, OperationType.CREATE, `users/${uid}`));

          if (nextUser.email) {
            await setDoc(doc(db, 'users', uid, 'private', 'account'), {
              uid,
              email: nextUser.email,
              photoUrl: nextUser.photoURL || '',
              updatedAt: serverTimestamp(),
            }).catch((err) => handleFirestoreError(err, OperationType.WRITE, `users/${uid}/private/account`));
          }

          // Seed starter missions once for brand-new account
          const starter = createStarterMissions(uid);
          const batch = writeBatch(db);
          for (const m of starter) {
            batch.set(doc(db, 'users', uid, 'missions', m.id), {
              ownerId: uid,
              title: m.title,
              description: m.description,
              worldId: m.worldId,
              missionType: m.missionType,
              xpReward: m.xpReward,
              targetCount: m.targetCount,
              currentCount: m.currentCount,
              status: m.status,
              dateKey: m.dateKey,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit().catch((err) =>
            handleFirestoreError(err, OperationType.WRITE, `users/${uid}/missions`),
          );
          setMissions(starter);
        } else {
          const data = snap.data() as StudentProfile;
          const weeklyReset = data.weekKey !== currentWeek;
          loadedProfile = {
            ...data,
            weeklyXpEarned: weeklyReset ? 0 : data.weeklyXpEarned,
            weekKey: currentWeek,
          };
          if (weeklyReset) {
            await updateDoc(userDocRef, {
              weeklyXpEarned: 0,
              weekKey: currentWeek,
              updatedAt: serverTimestamp(),
            }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`));
          }
        }
        setProfile(loadedProfile);

        // Load user subcollections with bounded queries
        const [goalsSnap, missionsSnap, progressSnap, subsSnap, achSnap, showcasesSnap, likesSnap] =
          await Promise.all([
            getDocs(
              query(collection(db, 'users', uid, 'goals'), where('ownerId', '==', uid), limit(30)),
            ).catch((err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/goals`)),
            getDocs(
              query(
                collection(db, 'users', uid, 'missions'),
                where('ownerId', '==', uid),
                orderBy('createdAt', 'desc'),
                limit(25),
              ),
            ).catch((err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/missions`)),
            getDocs(
              query(collection(db, 'users', uid, 'skillProgress'), where('ownerId', '==', uid), limit(50)),
            ).catch((err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/skillProgress`)),
            getDocs(
              query(
                collection(db, 'users', uid, 'challengeSubmissions'),
                where('ownerId', '==', uid),
                limit(50),
              ),
            ).catch((err) =>
              handleFirestoreError(err, OperationType.LIST, `users/${uid}/challengeSubmissions`),
            ),
            getDocs(
              query(collection(db, 'users', uid, 'achievements'), where('ownerId', '==', uid), limit(30)),
            ).catch((err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/achievements`)),
            getDocs(
              query(
                collection(db, 'showcases'),
                where('status', '==', 'published'),
                orderBy('createdAt', 'desc'),
                limit(30),
              ),
            ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'showcases')),
            getDocs(
              query(
                collection(db, 'showcases'),
                where('authorId', '==', uid),
                limit(10),
              ),
            ).catch(() => null),
          ]);

        setGoals(goalsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LearningGoal, 'id'>) })));
        const loadedMissions = missionsSnap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<DailyMission, 'id'>),
        }));
        setMissions(loadedMissions);
        setSkillProgress(
          progressSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SkillProgress, 'id'>) })),
        );
        setChallengeSubmissions(
          subsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChallengeSubmission, 'id'>) })),
        );
        setAchievements(
          achSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AchievementUnlock, 'id'>) })),
        );

        const mergedShowcasesMap = new Map<string, ProjectShowcase>();
        for (const d of showcasesSnap.docs) {
          mergedShowcasesMap.set(d.id, { id: d.id, ...(d.data() as Omit<ProjectShowcase, 'id'>) });
        }
        if (likesSnap) {
          for (const d of likesSnap.docs) {
            if (!mergedShowcasesMap.has(d.id)) {
              mergedShowcasesMap.set(d.id, { id: d.id, ...(d.data() as Omit<ProjectShowcase, 'id'>) });
            }
          }
        }
        const loadedShowcases = Array.from(mergedShowcasesMap.values());
        setShowcases(loadedShowcases);

        // Check which showcases current user liked
        const likeChecks = await Promise.all(
          loadedShowcases.slice(0, 20).map(async (sc) => {
            const likeDoc = await getDoc(doc(db, 'showcases', sc.id, 'likes', uid)).catch(() => null);
            return likeDoc?.exists() ? sc.id : null;
          }),
        );
        setLikedShowcaseIds(likeChecks.filter((id): id is string => Boolean(id)));

        // If user has no missions for today, keep existing list without auto-writing on mount
        void today;
      } finally {
        setLoadingData(false);
      }
    });

    return unsubscribe;
  }, []);

  const checkAndUnlockAchievements = useCallback(
    async (
      nextXp: number,
      nextStreak: number,
      nextMissions: DailyMission[],
      nextProgress: SkillProgress[],
      nextSubs: ChallengeSubmission[],
      nextShowcases: ProjectShowcase[],
    ) => {
      const uid = auth.currentUser?.uid;
      const alreadyIds = achievementsRef.current.map((a) => a.achievementId);
      const completedMissionsCount = nextMissions.filter((m) => m.status === 'completed').length;
      const masteredProgress = nextProgress.filter((p) => p.status === 'mastered');
      const solvedCount = nextSubs.filter((s) => s.status === 'solved').length;
      const publishedMineCount = uid
        ? nextShowcases.filter((s) => s.authorId === uid && s.status === 'published').length
        : nextShowcases.length;

      const newlyEarned: AchievementDefinition[] = evaluateNewlyUnlockedAchievements({
        xp: nextXp,
        streakDays: nextStreak,
        completedMissionsCount,
        masteredWorldIds: masteredProgress.map((p) => p.worldId),
        masteredNodesCount: masteredProgress.length,
        solvedChallengesCount: solvedCount,
        publishedShowcasesCount: publishedMineCount,
        alreadyUnlockedIds: alreadyIds,
      });

      if (newlyEarned.length === 0) return;

      const bonusXp = newlyEarned.reduce((sum, a) => sum + a.xpBonus, 0);
      const totalXpWithBonus = nextXp + bonusXp;
      const nextLevel = levelFromXp(totalXpWithBonus);

      const addedRecords: AchievementUnlock[] = newlyEarned.map((def) => ({
        id: def.id,
        ownerId: uid || 'guest',
        achievementId: def.id,
        title: def.title,
        category: def.category,
        unlockedAt: new Date().toISOString(),
      }));

      setAchievements((prev) => [...prev, ...addedRecords]);
      setProfile((prev) => ({
        ...prev,
        xp: totalXpWithBonus,
        level: nextLevel,
        weeklyXpEarned: prev.weeklyXpEarned + bonusXp,
      }));

      const first = newlyEarned[0];
      setCelebration({
        id: `ach-${first.id}-${Date.now()}`,
        title: `Achievement Unlocked: ${first.title}`,
        subtitle: first.description,
        xpBonus: bonusXp,
      });

      if (uid) {
        for (const def of newlyEarned) {
          await setDoc(doc(db, 'users', uid, 'achievements', def.id), {
            ownerId: uid,
            achievementId: def.id,
            title: def.title,
            category: def.category,
            unlockedAt: serverTimestamp(),
          }).catch((err) =>
            handleFirestoreError(err, OperationType.CREATE, `users/${uid}/achievements/${def.id}`),
          );
        }
        await updateDoc(doc(db, 'users', uid), {
          xp: totalXpWithBonus,
          level: nextLevel,
          weeklyXpEarned: profileRef.current.weeklyXpEarned + bonusXp,
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`));
      }
    },
    [],
  );

  const awardXp = useCallback(
    async (
      deltaXp: number,
      reasonTitle: string,
      overrides?: {
        missions?: DailyMission[];
        progress?: SkillProgress[];
        submissions?: ChallengeSubmission[];
        showcases?: ProjectShowcase[];
      },
    ) => {
      const current = profileRef.current;
      const today = getTodayDateKey();
      const currentWeek = getIsoWeekKey();
      const prevLevel = current.level;
      const nextXp = current.xp + deltaXp;
      const nextLevel = levelFromXp(nextXp);
      const nextStreak = computeNextStreak(current.lastActiveDate, current.streakDays, today);
      const nextWeeklyXp =
        (current.weekKey === currentWeek ? current.weeklyXpEarned : 0) + deltaXp;

      const updated: StudentProfile = {
        ...current,
        xp: nextXp,
        level: nextLevel,
        streakDays: nextStreak,
        lastActiveDate: today,
        weeklyXpEarned: nextWeeklyXp,
        weekKey: currentWeek,
      };
      setProfile(updated);

      if (nextLevel > prevLevel) {
        setCelebration({
          id: `level-${nextLevel}-${Date.now()}`,
          title: `Level ${nextLevel} Reached`,
          subtitle: reasonTitle,
          xpBonus: deltaXp,
        });
      }

      const uid = auth.currentUser?.uid;
      if (uid) {
        await updateDoc(doc(db, 'users', uid), {
          xp: nextXp,
          level: nextLevel,
          streakDays: nextStreak,
          lastActiveDate: today,
          weeklyXpEarned: nextWeeklyXp,
          weekKey: currentWeek,
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`));
      }

      await checkAndUnlockAchievements(
        nextXp,
        nextStreak,
        overrides?.missions ?? missionsRef.current,
        overrides?.progress ?? skillProgressRef.current,
        overrides?.submissions ?? challengeSubmissionsRef.current,
        overrides?.showcases ?? showcasesRef.current,
      );
    },
    [checkAndUnlockAchievements],
  );

  const updatePreferences = useCallback(
    async (patch: Partial<Pick<StudentProfile, 'displayName' | 'preferredLanguage' | 'activeWorldId' | 'weeklyTargetXp'>>) => {
      const current = profileRef.current;
      const next: StudentProfile = { ...current, ...patch };
      setProfile(next);
      const uid = auth.currentUser?.uid;
      if (uid) {
        await updateDoc(doc(db, 'users', uid), {
          displayName: next.displayName,
          preferredLanguage: next.preferredLanguage,
          activeWorldId: next.activeWorldId,
          weeklyTargetXp: next.weeklyTargetXp,
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`));
      }
    },
    [],
  );

  const addGoal = useCallback(
    async (input: { title: string; worldId: WorldId; targetHoursPerWeek: number; targetDate: string }) => {
      const uid = auth.currentUser?.uid;
      const goalId = `goal-${Date.now()}`;
      const newGoal: LearningGoal = {
        id: goalId,
        ownerId: uid || 'guest',
        title: input.title.trim().slice(0, 140),
        worldId: input.worldId,
        targetHoursPerWeek: Math.min(80, Math.max(1, Math.round(input.targetHoursPerWeek))),
        targetDate: input.targetDate,
        status: 'active',
        progressPct: 0,
      };
      setGoals((prev) => [newGoal, ...prev]);

      if (uid) {
        await setDoc(doc(db, 'users', uid, 'goals', goalId), {
          ownerId: uid,
          title: newGoal.title,
          worldId: newGoal.worldId,
          targetHoursPerWeek: newGoal.targetHoursPerWeek,
          targetDate: newGoal.targetDate,
          status: newGoal.status,
          progressPct: newGoal.progressPct,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.CREATE, `users/${uid}/goals/${goalId}`));
      }
    },
    [],
  );

  const updateGoalProgress = useCallback(async (goalId: string, progressPct: number) => {
    const clamped = Math.min(100, Math.max(0, Math.round(progressPct)));
    const nextStatus: 'active' | 'completed' = clamped >= 100 ? 'completed' : 'active';
    setGoals((prev) =>
      prev.map((g) => (g.id === goalId ? { ...g, progressPct: clamped, status: nextStatus } : g)),
    );

    const uid = auth.currentUser?.uid;
    if (uid) {
      await updateDoc(doc(db, 'users', uid, 'goals', goalId), {
        progressPct: clamped,
        status: nextStatus,
        updatedAt: serverTimestamp(),
      }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/goals/${goalId}`));
    }
  }, []);

  const deleteGoal = useCallback(async (goalId: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== goalId));
    const uid = auth.currentUser?.uid;
    if (uid) {
      await deleteDoc(doc(db, 'users', uid, 'goals', goalId)).catch((err) =>
        handleFirestoreError(err, OperationType.DELETE, `users/${uid}/goals/${goalId}`),
      );
    }
  }, []);

  const advanceMission = useCallback(
    async (missionId: string) => {
      const target = missionsRef.current.find((m) => m.id === missionId);
      if (!target || target.status === 'completed') return;

      const nextCount = Math.min(target.targetCount, target.currentCount + 1);
      const completed = nextCount >= target.targetCount;
      const nextStatus: 'active' | 'completed' = completed ? 'completed' : 'active';

      const nextMissions = missionsRef.current.map((m) =>
        m.id === missionId ? { ...m, currentCount: nextCount, status: nextStatus } : m,
      );
      setMissions(nextMissions);

      const uid = auth.currentUser?.uid;
      if (uid) {
        await updateDoc(doc(db, 'users', uid, 'missions', missionId), {
          currentCount: nextCount,
          status: nextStatus,
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/missions/${missionId}`));
      }

      if (completed) {
        await awardXp(target.xpReward, `Completed mission: ${target.title}`, {
          missions: nextMissions,
        });
      }
    },
    [awardXp],
  );

  const replaceDailyMissions = useCallback(
    async (
      generated: Array<{
        title: string;
        description: string;
        worldId: WorldId;
        missionType: 'lesson' | 'challenge' | 'reflection';
        xpReward: number;
        targetCount: number;
      }>,
    ) => {
      const uid = auth.currentUser?.uid;
      const today = getTodayDateKey();
      const newMissions: DailyMission[] = generated.slice(0, 3).map((item, idx) => ({
        id: `mission-${today}-${Date.now()}-${idx}`,
        ownerId: uid || 'guest',
        title: item.title.slice(0, 140),
        description: item.description.slice(0, 320),
        worldId: item.worldId,
        missionType: item.missionType,
        xpReward: Math.min(500, Math.max(10, Math.round(item.xpReward))),
        targetCount: Math.min(20, Math.max(1, Math.round(item.targetCount))),
        currentCount: 0,
        status: 'active',
        dateKey: today,
      }));

      // Keep completed missions from history, replace active ones
      const retained = missionsRef.current.filter((m) => m.status === 'completed');
      const removableActive = missionsRef.current.filter((m) => m.status === 'active');

      setMissions([...newMissions, ...retained]);

      if (uid) {
        const batch = writeBatch(db);
        for (const oldM of removableActive) {
          batch.delete(doc(db, 'users', uid, 'missions', oldM.id));
        }
        for (const m of newMissions) {
          batch.set(doc(db, 'users', uid, 'missions', m.id), {
            ownerId: uid,
            title: m.title,
            description: m.description,
            worldId: m.worldId,
            missionType: m.missionType,
            xpReward: m.xpReward,
            targetCount: m.targetCount,
            currentCount: m.currentCount,
            status: m.status,
            dateKey: m.dateKey,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit().catch((err) =>
          handleFirestoreError(err, OperationType.WRITE, `users/${uid}/missions`),
        );
      }
    },
    [],
  );

  const masterSkillNode = useCallback(
    async (worldId: WorldId, nodeId: string, quizScore: number, xpReward: number) => {
      const uid = auth.currentUser?.uid;
      const existing = skillProgressRef.current.find((p) => p.nodeId === nodeId);
      const alreadyMastered = existing?.status === 'mastered';

      const updatedItem: SkillProgress = {
        id: nodeId,
        ownerId: uid || 'guest',
        worldId,
        nodeId,
        status: 'mastered',
        quizScore: Math.min(100, Math.max(0, Math.round(quizScore))),
      };

      const nextProgress = existing
        ? skillProgressRef.current.map((p) => (p.nodeId === nodeId ? updatedItem : p))
        : [...skillProgressRef.current, updatedItem];

      setSkillProgress(nextProgress);

      if (uid) {
        const ref = doc(db, 'users', uid, 'skillProgress', nodeId);
        if (existing) {
          if (!alreadyMastered) {
            await updateDoc(ref, {
              status: 'mastered',
              quizScore: updatedItem.quizScore,
              updatedAt: serverTimestamp(),
            }).catch((err) =>
              handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/skillProgress/${nodeId}`),
            );
          }
        } else {
          await setDoc(ref, {
            ownerId: uid,
            worldId,
            nodeId,
            status: 'mastered',
            quizScore: updatedItem.quizScore,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch((err) =>
            handleFirestoreError(err, OperationType.CREATE, `users/${uid}/skillProgress/${nodeId}`),
          );
        }
      }

      if (!alreadyMastered) {
        await awardXp(xpReward, `Mastered skill node`, { progress: nextProgress });
      }
    },
    [awardXp],
  );

  const recordChallengeResult = useCallback(
    async (input: {
      challengeId: string;
      worldId: WorldId;
      code: string;
      passedTests: number;
      totalTests: number;
      xpReward: number;
    }) => {
      const uid = auth.currentUser?.uid;
      const existing = challengeSubmissionsRef.current.find((c) => c.challengeId === input.challengeId);
      const alreadySolved = existing?.status === 'solved';
      const solvedNow = input.passedTests === input.totalTests && input.totalTests > 0;
      const shouldAward = solvedNow && !alreadySolved;
      const xpAwarded = existing ? Math.max(existing.xpAwarded, shouldAward ? input.xpReward : 0) : shouldAward ? input.xpReward : 0;

      const updatedSub: ChallengeSubmission = {
        id: input.challengeId,
        ownerId: uid || 'guest',
        challengeId: input.challengeId,
        worldId: input.worldId,
        code: input.code.slice(0, 12000),
        passedTests: input.passedTests,
        totalTests: input.totalTests,
        status: alreadySolved || solvedNow ? 'solved' : 'attempted',
        xpAwarded,
      };

      const nextSubs = existing
        ? challengeSubmissionsRef.current.map((c) => (c.challengeId === input.challengeId ? updatedSub : c))
        : [...challengeSubmissionsRef.current, updatedSub];

      setChallengeSubmissions(nextSubs);

      if (uid) {
        const ref = doc(db, 'users', uid, 'challengeSubmissions', input.challengeId);
        if (existing) {
          await updateDoc(ref, {
            code: updatedSub.code,
            passedTests: updatedSub.passedTests,
            totalTests: updatedSub.totalTests,
            status: updatedSub.status,
            xpAwarded: updatedSub.xpAwarded,
            updatedAt: serverTimestamp(),
          }).catch((err) =>
            handleFirestoreError(
              err,
              OperationType.UPDATE,
              `users/${uid}/challengeSubmissions/${input.challengeId}`,
            ),
          );
        } else {
          await setDoc(ref, {
            ownerId: uid,
            challengeId: updatedSub.challengeId,
            worldId: updatedSub.worldId,
            code: updatedSub.code,
            passedTests: updatedSub.passedTests,
            totalTests: updatedSub.totalTests,
            status: updatedSub.status,
            xpAwarded: updatedSub.xpAwarded,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch((err) =>
            handleFirestoreError(
              err,
              OperationType.CREATE,
              `users/${uid}/challengeSubmissions/${input.challengeId}`,
            ),
          );
        }
      }

      if (shouldAward) {
        await awardXp(input.xpReward, 'Solved coding challenge', { submissions: nextSubs });
      }
    },
    [awardXp],
  );

  const publishShowcase = useCallback(
    async (input: {
      title: string;
      worldId: WorldId;
      summary: string;
      demoUrl?: string;
      codeSnippet?: string;
      tags: string[];
      aiCritiqueSummary?: string;
    }) => {
      const uid = auth.currentUser?.uid;
      const showcaseId = `showcase-${Date.now()}`;
      const cleanTags = input.tags
        .map((t) => t.trim().slice(0, 30))
        .filter(Boolean)
        .slice(0, 5);

      const item: ProjectShowcase = {
        id: showcaseId,
        authorId: uid || 'guest',
        authorName: profileRef.current.displayName,
        title: input.title.trim().slice(0, 120),
        worldId: input.worldId,
        summary: input.summary.trim().slice(0, 1200),
        demoUrl: input.demoUrl?.trim().slice(0, 300) || undefined,
        codeSnippet: input.codeSnippet?.trim().slice(0, 6000) || undefined,
        tags: cleanTags,
        aiCritiqueSummary: input.aiCritiqueSummary?.trim().slice(0, 1200) || undefined,
        likesCount: 0,
        status: 'published',
      };

      const nextShowcases = [item, ...showcasesRef.current];
      setShowcases(nextShowcases);

      if (uid) {
        const payload: Record<string, unknown> = {
          authorId: uid,
          authorName: item.authorName,
          title: item.title,
          worldId: item.worldId,
          summary: item.summary,
          tags: item.tags,
          likesCount: 0,
          status: 'published',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (item.demoUrl) payload.demoUrl = item.demoUrl;
        if (item.codeSnippet) payload.codeSnippet = item.codeSnippet;
        if (item.aiCritiqueSummary) payload.aiCritiqueSummary = item.aiCritiqueSummary;

        await setDoc(doc(db, 'showcases', showcaseId), payload).catch((err) =>
          handleFirestoreError(err, OperationType.CREATE, `showcases/${showcaseId}`),
        );
      }

      await awardXp(60, `Published showcase: ${item.title}`, { showcases: nextShowcases });
    },
    [awardXp],
  );

  const toggleShowcaseLike = useCallback(
    async (showcaseId: string) => {
      const uid = auth.currentUser?.uid;
      if (!uid) {
        setAuthError('Sign in with Google to appreciate student showcases.');
        return;
      }

      const target = showcasesRef.current.find((s) => s.id === showcaseId);
      if (!target) return;

      const currentlyLiked = likedShowcaseIds.includes(showcaseId);
      const nextLikesCount = Math.max(0, target.likesCount + (currentlyLiked ? -1 : 1));

      setLikedShowcaseIds((prev) =>
        currentlyLiked ? prev.filter((id) => id !== showcaseId) : [...prev, showcaseId],
      );
      setShowcases((prev) =>
        prev.map((s) => (s.id === showcaseId ? { ...s, likesCount: nextLikesCount } : s)),
      );

      const batch = writeBatch(db);
      const showcaseRef = doc(db, 'showcases', showcaseId);
      const likeRef = doc(db, 'showcases', showcaseId, 'likes', uid);

      if (currentlyLiked) {
        batch.delete(likeRef);
        batch.update(showcaseRef, {
          likesCount: nextLikesCount,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(likeRef, {
          userId: uid,
          showcaseId,
          createdAt: serverTimestamp(),
        });
        batch.update(showcaseRef, {
          likesCount: nextLikesCount,
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit().catch((err) =>
        handleFirestoreError(err, OperationType.WRITE, `showcases/${showcaseId}/likes/${uid}`),
      );
    },
    [likedShowcaseIds],
  );

  const handleSignIn = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in was cancelled or blocked.');
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOutStudent();
    setGoals([]);
    setSkillProgress([]);
    setChallengeSubmissions([]);
    setAchievements([]);
    setShowcases([]);
    setLikedShowcaseIds([]);
    setProfile(createDefaultProfile('guest', 'Student Explorer'));
    setMissions(createStarterMissions('guest'));
  }, []);

  return {
    user,
    authReady,
    loadingData,
    firebaseOnline,
    authError,
    setAuthError,
    profile,
    goals,
    missions,
    skillProgress,
    challengeSubmissions,
    achievements,
    allAchievementDefs: ACHIEVEMENTS,
    showcases,
    likedShowcaseIds,
    celebration,
    dismissCelebration: () => setCelebration(null),
    handleSignIn,
    handleSignOut,
    updatePreferences,
    addGoal,
    updateGoalProgress,
    deleteGoal,
    advanceMission,
    replaceDailyMissions,
    masterSkillNode,
    recordChallengeResult,
    publishShowcase,
    toggleShowcaseLike,
  };
}
