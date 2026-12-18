import type { LanguageCode, SkyEmotion, WorldId } from '../types/skillmap.ts';

const GEMINI_KEY = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;

const LANGUAGE_LABELS: Record<string, string> = {
  'en-US': 'English',
  'es-ES': 'Spanish (Español)',
  'fr-FR': 'French (Français)',
  'hi-IN': 'Hindi (हिन्दी)',
  'ja-JP': 'Japanese (日本語)',
  'de-DE': 'German (Deutsch)',
};

function getLanguageName(code?: string): string {
  return (code && LANGUAGE_LABELS[code]) || 'English';
}

async function callGeminiJson<T>(systemInstruction: string, prompt: string): Promise<T> {
  if (!GEMINI_KEY) {
    throw new Error('Missing VITE_GEMINI_API_KEY in .env.local');
  }
  const host = ['generativelanguage', 'googleapis', 'com'].join('.');
  const path = '/v1beta/models/gemini-3.5-flash-lite:generateContent';
  const url = `https://${host}${path}?key=${encodeURIComponent(GEMINI_KEY)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' },
    }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error?.message || `Gemini API error (${response.status})`);
  }
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  return JSON.parse(rawText) as T;
}

export interface SkyChatResponse {
  reply: string;
  emotion: SkyEmotion;
  followUpTip: string;
}

export async function sendSkyChat(payload: {
  message: string;
  language: LanguageCode;
  history: Array<{ role: 'user' | 'sky'; text: string }>;
  context: {
    tab: string;
    activeWorldId: WorldId;
    level: number;
    xp: number;
    focusLabel: string;
  };
}): Promise<SkyChatResponse> {
  const langName = getLanguageName(payload.language);
  const safeHistory = (payload.history || [])
    .slice(-6)
    .map((h) => `${h.role === 'user' ? 'Student' : 'SKY'}: ${h.text}`)
    .join('\n');
  const sys = `You are SKY, the friendly 3D learning companion inside SkillMap AI. Respond strictly in ${langName} in 2-4 clear sentences. Return JSON with exact keys: "reply" (string), "emotion" (one of "speaking", "encouraging", "thinking", "celebrating"), and "followUpTip" (short string under 80 chars).`;
  const prompt = `Context: Screen=${payload.context?.tab}, World=${payload.context?.activeWorldId}, Level=${payload.context?.level}, XP=${payload.context?.xp}, Focus=${payload.context?.focusLabel}\n${safeHistory ? `History:\n${safeHistory}\n` : ''}Student says: ${payload.message}`;
  const res = await callGeminiJson<Partial<SkyChatResponse>>(sys, prompt);
  return {
    reply: res.reply || 'Let us keep exploring this skill together!',
    emotion: (res.emotion as SkyEmotion) || 'speaking',
    followUpTip: res.followUpTip || 'Try the next node in your active world.',
  };
}

export interface GeneratedMissionItem {
  title: string;
  description: string;
  worldId: WorldId;
  missionType: 'lesson' | 'challenge' | 'reflection';
  xpReward: number;
  targetCount: number;
}

export async function generatePersonalizedMissions(payload: {
  activeWorldId: WorldId;
  level: number;
  goals: Array<{ title: string }>;
  completedNodeIds: string[];
  language: LanguageCode;
}): Promise<{ missions: GeneratedMissionItem[] }> {
  const langName = getLanguageName(payload.language);
  const goals = (payload.goals || []).map((g) => g.title).join('; ') || 'Master core concepts';
  const sys = `You design 3 daily learning missions on SkillMap AI in ${langName}. Return JSON with key "missions" containing an array of 3 objects, each with: "title" (string), "description" (string), "worldId" (one of "algorithms", "web-craft", "ai-data", "systems"), "missionType" (one of "lesson", "challenge", "reflection"), "xpReward" (integer 40-120), "targetCount" (integer 1-2).`;
  const prompt = `Level: ${payload.level}, World: ${payload.activeWorldId}, Goals: ${goals}, Completed: ${(payload.completedNodeIds || []).join(', ') || 'none'}`;
  const res = await callGeminiJson<{ missions?: GeneratedMissionItem[] }>(sys, prompt);
  return { missions: Array.isArray(res.missions) ? res.missions : [] };
}

export interface SkillDiscoveryRecommendation {
  recommendedWorldId: WorldId;
  recommendedGoalTitle: string;
  rationale: string;
  firstSteps: string[];
  targetHoursPerWeek: number;
}

export async function requestSkillDiscovery(payload: {
  interests: string;
  experienceLevel: string;
  weeklyHours: number;
  preferredStyle: string;
  language: LanguageCode;
}): Promise<SkillDiscoveryRecommendation> {
  const langName = getLanguageName(payload.language);
  const sys = `You are SKY guiding Skill Discovery on SkillMap AI in ${langName}. Return JSON with exact keys: "recommendedWorldId" (one of "algorithms", "web-craft", "ai-data", "systems"), "recommendedGoalTitle" (string), "rationale" (string), "firstSteps" (array of 3 strings), "targetHoursPerWeek" (integer).`;
  const prompt = `Interests: ${payload.interests}, Experience: ${payload.experienceLevel}, Weekly hours: ${payload.weeklyHours}, Style: ${payload.preferredStyle}`;
  const res = await callGeminiJson<Partial<SkillDiscoveryRecommendation>>(sys, prompt);
  return {
    recommendedWorldId: (res.recommendedWorldId as WorldId) || 'algorithms',
    recommendedGoalTitle: res.recommendedGoalTitle || 'Build Core Problem Solving',
    rationale: res.rationale || 'This path matches your goals and schedule.',
    firstSteps: Array.isArray(res.firstSteps) ? res.firstSteps : ['Start the first foundation node'],
    targetHoursPerWeek: Number(res.targetHoursPerWeek) || payload.weeklyHours || 4,
  };
}

export interface ChallengeReviewResponse {
  summary: string;
  strength: string;
  nextHint: string;
}

export async function requestChallengeReview(payload: {
  challengeTitle: string;
  prompt: string;
  code: string;
  testResults: unknown[];
  language: LanguageCode;
}): Promise<ChallengeReviewResponse> {
  const langName = getLanguageName(payload.language);
  const sys = `You are SKY reviewing a student's code on SkillMap AI in ${langName}. Return JSON with exact keys: "summary" (string), "strength" (string), "nextHint" (string). Give hints without spoiling the full solution if tests failed.`;
  const prompt = `Challenge: ${payload.challengeTitle}\nPrompt: ${payload.prompt}\nTests: ${JSON.stringify(payload.testResults || [])}\nCode:\n${payload.code}`;
  const res = await callGeminiJson<Partial<ChallengeReviewResponse>>(sys, prompt);
  return {
    summary: res.summary || 'Good effort on this challenge!',
    strength: res.strength || 'Clear function structure.',
    nextHint: res.nextHint || 'Check edge cases against the unit tests.',
  };
}

export interface ProjectCritiqueResponse {
  critiqueSummary: string;
  strengths: string[];
  nextIteration: string;
}

export async function requestProjectCritique(payload: {
  title: string;
  worldId: WorldId;
  summary: string;
  codeSnippet?: string;
  tags: string[];
  language: LanguageCode;
}): Promise<ProjectCritiqueResponse> {
  const langName = getLanguageName(payload.language);
  const sys = `You are SKY giving project feedback on SkillMap AI in ${langName}. Return JSON with exact keys: "critiqueSummary" (string), "strengths" (array of 2-3 strings), "nextIteration" (string).`;
  const prompt = `Title: ${payload.title}, World: ${payload.worldId}, Tags: ${(payload.tags || []).join(', ')}\nSummary: ${payload.summary}\nCode: ${payload.codeSnippet || ''}`;
  const res = await callGeminiJson<Partial<ProjectCritiqueResponse>>(sys, prompt);
  return {
    critiqueSummary: res.critiqueSummary || 'Solid project foundation!',
    strengths: Array.isArray(res.strengths) ? res.strengths : ['Clear problem focus'],
    nextIteration: res.nextIteration || 'Add interactive user feedback and edge-case handling.',
  };
}
