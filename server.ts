import "dotenv/config";
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

const LANGUAGE_LABELS: Record<string, string> = {
  "en-US": "English",
  "es-ES": "Spanish (Español)",
  "fr-FR": "French (Français)",
  "hi-IN": "Hindi (हिन्दी)",
  "ja-JP": "Japanese (日本語)",
  "de-DE": "German (Deutsch)",
};

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function getLanguageName(code?: string): string {
  if (!code) return "English";
  return LANGUAGE_LABELS[code] || "English";
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes("API_KEY_INVALID") || raw.includes("PERMISSION_DENIED")) {
    return {
      status: 403,
      message: "Please verify your GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (raw.includes("RESOURCE_EXHAUSTED") || raw.includes("429")) {
    return {
      status: 429,
      message: "AI request quota reached. Please wait a moment and try again.",
    };
  }
  return {
    status: 502,
    message: raw || "Unable to reach the SKY mentor service right now.",
  };
}

async function runWithRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes("429") || msg.includes("503") || msg.includes("UNAVAILABLE");
      if (!isTransient || attempt === retries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(
    "/api",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 100,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.post("/api/sky/chat", async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: "SKY AI mentor requires GEMINI_API_KEY in Settings > Secrets.",
      });
      return;
    }

    const { message, language, history, context } = req.body ?? {};
    if (typeof message !== "string" || message.trim().length === 0 || message.length > 2000) {
      res.status(400).json({ error: "Please provide a valid message (1-2000 characters)." });
      return;
    }

    const langName = getLanguageName(typeof language === "string" ? language : "en-US");
    const safeHistory = Array.isArray(history)
      ? history
          .slice(-6)
          .map((item) => `${item?.role === "user" ? "Student" : "SKY"}: ${String(item?.text ?? "").slice(0, 400)}`)
          .join("\n")
      : "";

    const contextSummary = context
      ? `Current Screen: ${String(context.tab ?? "explore")}, Active World: ${String(context.activeWorldId ?? "algorithms")}, Level: ${Number(context.level ?? 1)}, XP: ${Number(context.xp ?? 0)}, Focus: ${String(context.focusLabel ?? "General exploration")}`
      : "General SkillMap AI exploration";

    try {
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: "gemini-2.5-flash",
          store: false,
          system_instruction: `You are SKY, the friendly, articulate 3D learning companion inside SkillMap AI.
Respond strictly in ${langName}.
Keep replies warm, encouraging, concise (2-4 clear sentences), and genuinely educational.
Never invent fake progress numbers or pretend to execute tools you didn't run.
Choose an emotion that matches your tone: "speaking", "encouraging", "thinking", or "celebrating".`,
          input: `Student context: ${contextSummary}\n${safeHistory ? `Recent conversation:\n${safeHistory}\n` : ""}Student says: ${message.trim()}`,
          generation_config: { thinking_level: "low" },
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                reply: { type: "string", description: "SKY's helpful response in the requested language." },
                emotion: {
                  type: "string",
                  enum: ["speaking", "encouraging", "thinking", "celebrating"],
                },
                followUpTip: { type: "string", description: "Short actionable next step (under 80 chars)." },
              },
              required: ["reply", "emotion", "followUpTip"],
            },
          },
        }),
      );

      const rawText = interaction.output_text?.trim() || "{}";
      const parsed = JSON.parse(rawText);
      res.json(parsed);
    } catch (err) {
      const { status, message: errMsg } = extractGeminiError(err);
      res.status(status).json({ error: errMsg });
    }
  });

  app.post("/api/missions/generate", async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: "Personalized mission generation requires GEMINI_API_KEY in Settings > Secrets.",
      });
      return;
    }

    const { activeWorldId, level, goals, completedNodeIds, language } = req.body ?? {};
    const langName = getLanguageName(typeof language === "string" ? language : "en-US");
    const safeGoals = Array.isArray(goals)
      ? goals.slice(0, 5).map((g) => String(g?.title ?? "")).filter(Boolean).join("; ")
      : "Build consistent daily mastery";
    const safeCompleted = Array.isArray(completedNodeIds) ? completedNodeIds.slice(0, 20).join(", ") : "none yet";

    try {
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: "gemini-2.5-flash",
          store: false,
          system_instruction: `You design personalized daily learning missions for students on SkillMap AI.
Write titles and descriptions in ${langName}.
Return exactly 3 realistic, bite-sized missions matching valid worldId values ("algorithms", "web-craft", "ai-data", "systems") and missionType values ("lesson", "challenge", "reflection").`,
          input: `Student level: ${Number(level ?? 1)}. Preferred world: ${String(activeWorldId ?? "algorithms")}.
Learning goals: ${safeGoals || "Master core problem solving"}.
Already mastered skill nodes: ${safeCompleted}.
Generate 3 distinct daily missions (one lesson, one challenge, one reflection) with xpReward between 40 and 120 and targetCount between 1 and 2.`,
          generation_config: { thinking_level: "low" },
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                missions: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      title: { type: "string" },
                      description: { type: "string" },
                      worldId: { type: "string", enum: ["algorithms", "web-craft", "ai-data", "systems"] },
                      missionType: { type: "string", enum: ["lesson", "challenge", "reflection"] },
                      xpReward: { type: "integer" },
                      targetCount: { type: "integer" },
                    },
                    required: ["title", "description", "worldId", "missionType", "xpReward", "targetCount"],
                  },
                },
              },
              required: ["missions"],
            },
          },
        }),
      );

      const parsed = JSON.parse(interaction.output_text?.trim() || '{"missions":[]}');
      res.json(parsed);
    } catch (err) {
      const { status, message: errMsg } = extractGeminiError(err);
      res.status(status).json({ error: errMsg });
    }
  });

  app.post("/api/discovery/recommend", async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: "Skill Discovery requires GEMINI_API_KEY in Settings > Secrets.",
      });
      return;
    }

    const { interests, experienceLevel, weeklyHours, preferredStyle, language } = req.body ?? {};
    const langName = getLanguageName(typeof language === "string" ? language : "en-US");

    try {
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: "gemini-2.5-flash",
          store: false,
          system_instruction: `You are SKY guiding a student's Skill Discovery session on SkillMap AI.
Write all text in ${langName}.
Recommend one of the 4 Skill Worlds: "algorithms", "web-craft", "ai-data", or "systems".`,
          input: `Interests: ${String(interests ?? "building interactive software").slice(0, 300)}
Experience: ${String(experienceLevel ?? "beginner").slice(0, 80)}
Weekly hours available: ${Number(weeklyHours ?? 4)}
Learning style: ${String(preferredStyle ?? "hands-on coding").slice(0, 120)}`,
          generation_config: { thinking_level: "low" },
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                recommendedWorldId: { type: "string", enum: ["algorithms", "web-craft", "ai-data", "systems"] },
                recommendedGoalTitle: { type: "string" },
                rationale: { type: "string" },
                firstSteps: {
                  type: "array",
                  items: { type: "string" },
                },
                targetHoursPerWeek: { type: "integer" },
              },
              required: [
                "recommendedWorldId",
                "recommendedGoalTitle",
                "rationale",
                "firstSteps",
                "targetHoursPerWeek",
              ],
            },
          },
        }),
      );

      const parsed = JSON.parse(interaction.output_text?.trim() || "{}");
      res.json(parsed);
    } catch (err) {
      const { status, message: errMsg } = extractGeminiError(err);
      res.status(status).json({ error: errMsg });
    }
  });

  app.post("/api/challenges/review", async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: "AI code review requires GEMINI_API_KEY in Settings > Secrets.",
      });
      return;
    }

    const { challengeTitle, prompt, code, testResults, language } = req.body ?? {};
    if (typeof code !== "string" || code.trim().length === 0) {
      res.status(400).json({ error: "Please write some code before requesting SKY's review." });
      return;
    }
    const langName = getLanguageName(typeof language === "string" ? language : "en-US");

    try {
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: "gemini-2.5-flash",
          store: false,
          system_instruction: `You are SKY reviewing a student's JavaScript/TypeScript solution on SkillMap AI.
Respond in ${langName}.
If tests failed, give a targeted Socratic hint without writing the full answer directly.
If all tests passed, praise what is clean and suggest one time/space complexity or readability refinement.`,
          input: `Challenge: ${String(challengeTitle ?? "").slice(0, 120)}
Prompt: ${String(prompt ?? "").slice(0, 600)}
Test results: ${JSON.stringify(testResults ?? []).slice(0, 1200)}
Student code:
${code.slice(0, 4000)}`,
          generation_config: { thinking_level: "low" },
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                summary: { type: "string" },
                strength: { type: "string" },
                nextHint: { type: "string" },
              },
              required: ["summary", "strength", "nextHint"],
            },
          },
        }),
      );

      const parsed = JSON.parse(interaction.output_text?.trim() || "{}");
      res.json(parsed);
    } catch (err) {
      const { status, message: errMsg } = extractGeminiError(err);
      res.status(status).json({ error: errMsg });
    }
  });

  app.post("/api/projects/critique", async (req, res) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: "AI project critique requires GEMINI_API_KEY in Settings > Secrets.",
      });
      return;
    }

    const { title, worldId, summary, codeSnippet, tags, language } = req.body ?? {};
    const langName = getLanguageName(typeof language === "string" ? language : "en-US");

    try {
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: "gemini-2.5-flash",
          store: false,
          system_instruction: `You are SKY giving constructive portfolio feedback on a student project in SkillMap AI.
Write in ${langName}. Be specific, practical, and encouraging.`,
          input: `Project Title: ${String(title ?? "").slice(0, 120)}
Skill World: ${String(worldId ?? "")}
Tags: ${Array.isArray(tags) ? tags.slice(0, 5).join(", ") : ""}
Summary: ${String(summary ?? "").slice(0, 1200)}
Code snippet: ${String(codeSnippet ?? "").slice(0, 2000)}`,
          generation_config: { thinking_level: "low" },
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: {
              type: "object",
              properties: {
                critiqueSummary: { type: "string" },
                strengths: { type: "array", items: { type: "string" } },
                nextIteration: { type: "string" },
              },
              required: ["critiqueSummary", "strengths", "nextIteration"],
            },
          },
        }),
      );

      const parsed = JSON.parse(interaction.output_text?.trim() || "{}");
      res.json(parsed);
    } catch (err) {
      const { status, message: errMsg } = extractGeminiError(err);
      res.status(status).json({ error: errMsg });
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`SkillMap AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
