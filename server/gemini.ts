import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  CareerRecommendation,
  MockInterviewRecord,
  OpportunityItem,
  ProjectItem,
  RoadmapMilestone,
  SkillGapEntry,
  StudentProfile,
} from '../src/types/career';

const MODEL_NAME = 'gemini-4-hydrogen';
const FALLBACK_MODEL_NAME = 'gemini-3.1-flash-lite';

// Avoid repeatedly burning latency on primary model once its free-tier daily quota (429) is exhausted
let primaryCooldownUntil = 0;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim().length < 10) {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Add your Gemini API key in Settings > Secrets to run live AI features.'
    ) as Error & { statusCode?: number; code?: string };
    err.statusCode = 503;
    err.code = 'MISSING_API_KEY';
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function extractSafeAiErrorMessage(err: unknown): { code: string; status: number; message: string } {
  const e = err as { statusCode?: number; status?: number; message?: string; code?: string };
  let rawMessage = e?.message || String(err) || 'Unknown Gemini API error';
  let status = Number(e?.statusCode || e?.status || 500);
  let code = e?.code || 'AI_ERROR';

  if (rawMessage.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(rawMessage) as {
        error?: { code?: number; message?: string; status?: string };
      };
      if (parsed?.error?.message) rawMessage = parsed.error.message;
      if (typeof parsed?.error?.code === 'number') status = parsed.error.code;
      if (parsed?.error?.status) code = parsed.error.status;
    } catch {
      // keep rawMessage
    }
  }

  return {
    code,
    status,
    // Strip any accidental key-like query tokens just in case
    message: rawMessage.replace(/key=[A-Za-z0-9_-]+/gi, 'key=[REDACTED]'),
  };
}

export function isTransientAiFailure(err: unknown): boolean {
  const e = err as { code?: string; statusCode?: number; status?: number; message?: string };
  if (e?.code === 'MISSING_API_KEY') return false;
  const info = extractSafeAiErrorMessage(err);
  const msg = info.message.toLowerCase();
  if (
    info.status === 400 ||
    info.status === 401 ||
    info.status === 403 ||
    info.status === 404 ||
    msg.includes('permission_denied') ||
    msg.includes('api_key_invalid') ||
    msg.includes('not_found') ||
    msg.includes('invalid_argument')
  ) {
    return false;
  }
  return (
    info.status === 503 ||
    info.status === 429 ||
    info.status === 504 ||
    info.status === 502 ||
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('econnreset') ||
    msg.includes('fetch failed')
  );
}

export function buildMeaningfulAiNotice(err: unknown, contextLabel: string): {
  aiError: string;
  notice: string;
} {
  const info = extractSafeAiErrorMessage(err);
  const raw = info.message;
  const lower = raw.toLowerCase();

  let friendlySummary = raw;
  if (
    lower.includes('free_tier_requests') ||
    lower.includes('free-tier daily quota') ||
    lower.includes('exceeded your current quota')
  ) {
    if (lower.includes('503') || lower.includes('high demand') || lower.includes('unavailable')) {
      friendlySummary =
        'Free-tier daily quota for gemini-4-hydrogen (20 req/day) is exhausted, and backup model gemini-3.1-flash-lite is temporarily overloaded (503). Select a billing-enabled API key in Settings > Secrets for higher quota, or retry shortly.';
    } else {
      friendlySummary =
        'Free-tier Gemini daily request quota (429) is exhausted. Select a billing-enabled API key in Settings > Secrets or retry after quota resets.';
    }
  } else if (info.status === 503 || lower.includes('high demand') || lower.includes('unavailable')) {
    friendlySummary =
      'Gemini models are temporarily experiencing high demand (503 UNAVAILABLE) across retries.';
  } else if (info.status === 429 || lower.includes('resource_exhausted')) {
    friendlySummary =
      'Gemini API rate limit reached (429 RESOURCE_EXHAUSTED). Please wait briefly before retrying.';
  }

  return {
    aiError: `${info.status} ${info.code}: ${raw}`,
    notice: `Gemini Live AI fallback (${contextLabel}): ${friendlySummary} Showing a profile-tailored backup meanwhile.`,
  };
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, modelLabel: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      const err = new Error(`Gemini request timed out after ${Math.round(timeoutMs / 1000)}s on ${modelLabel}`) as Error & {
        statusCode?: number;
        code?: string;
      };
      err.statusCode = 504;
      err.code = 'TIMEOUT';
      reject(err);
    }, timeoutMs);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function generateWithRetry(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0]
) {
  const primaryModel = params.model || MODEL_NAME;
  const primaryConfig = {
    ...(params.config || {}),
    ...(primaryModel.startsWith('gemini-4')
      ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
      : {}),
  };

  let primaryInfo: { code: string; status: number; message: string } | null = null;
  const now = Date.now();

  if (now >= primaryCooldownUntil || primaryModel !== MODEL_NAME) {
    try {
      return await withTimeout(
        ai.models.generateContent({
          ...params,
          model: primaryModel,
          config: primaryConfig,
        }),
        18000,
        primaryModel
      );
    } catch (primaryErr) {
      primaryInfo = extractSafeAiErrorMessage(primaryErr);

      if (!isTransientAiFailure(primaryErr)) {
        console.error(
          `[Gemini] Primary model "${primaryModel}" error (${primaryInfo.status} ${primaryInfo.code}): ${primaryInfo.message}`
        );
        throw primaryErr;
      }

      console.warn(
        `[Gemini] Primary model "${primaryModel}" transient fallback (${primaryInfo.status} ${primaryInfo.code}): ${primaryInfo.message}`
      );

      // If daily free-tier quota is exhausted, cool down primary routing for 10 minutes
      if (
        primaryModel === MODEL_NAME &&
        (primaryInfo.status === 429 || primaryInfo.message.toLowerCase().includes('quota'))
      ) {
        primaryCooldownUntil = Date.now() + 10 * 60 * 1000;
      }
    }
  } else {
    primaryInfo = {
      code: 'RESOURCE_EXHAUSTED',
      status: 429,
      message: 'Free-tier daily quota (20 req/day) exhausted on gemini-4-hydrogen (cooldown active).',
    };
  }

  // Try backup live Gemini model with bounded exponential backoff retries (24s cap)
  const secondaryConfig = { ...(params.config || {}) };
  if ('thinkingConfig' in secondaryConfig) {
    delete (secondaryConfig as Record<string, unknown>).thinkingConfig;
  }

  const delays = [250, 800];
  let lastSecInfo: { code: string; status: number; message: string } | null = null;

  for (let attempt = 0; attempt < delays.length; attempt++) {
    await sleep(delays[attempt]);
    try {
      return await withTimeout(
        ai.models.generateContent({
          ...params,
          model: FALLBACK_MODEL_NAME,
          config: secondaryConfig,
        }),
        24000,
        FALLBACK_MODEL_NAME
      );
    } catch (secondaryErr) {
      lastSecInfo = extractSafeAiErrorMessage(secondaryErr);
      if (!isTransientAiFailure(secondaryErr)) {
        console.error(
          `[Gemini] Backup model "${FALLBACK_MODEL_NAME}" error (${lastSecInfo.status} ${lastSecInfo.code}): ${lastSecInfo.message}`
        );
        throw secondaryErr;
      }
      console.warn(
        `[Gemini] Backup model "${FALLBACK_MODEL_NAME}" attempt ${attempt + 1}/${delays.length} (${lastSecInfo.status} ${lastSecInfo.code}): ${lastSecInfo.message}`
      );
      // Do not stack two full 24s timeouts back-to-back
      if (lastSecInfo.code === 'TIMEOUT' || lastSecInfo.status === 504) {
        break;
      }
    }
  }

  const secInfo = lastSecInfo || { code: 'UNAVAILABLE', status: 503, message: 'Backup model unavailable' };
  const combined = new Error(
    `Primary (${primaryModel}: ${primaryInfo.status} ${primaryInfo.message}) | Backup (${FALLBACK_MODEL_NAME}: ${secInfo.status} ${secInfo.message})`
  ) as Error & { statusCode?: number; code?: string };
  combined.statusCode = secInfo.status || primaryInfo.status;
  combined.code = secInfo.code || primaryInfo.code;
  throw combined;
}

function summarizeTwinContext(profile: StudentProfile): string {
  const skills = profile.currentSkills.map((s) => `${s.name} (${s.level})`).join(', ') || 'None listed yet';
  const completedMilestones = profile.roadmap.filter((m) => m.completed).length;
  const totalMilestones = profile.roadmap.length;
  const completedProjects = profile.projects.filter((p) => p.status === 'Completed').length;
  const missingGaps = profile.skillGaps
    .filter((g) => g.status !== 'existing')
    .map((g) => `${g.skill} [${g.priority}]`)
    .join(', ');

  return `
Student Profile & AI Career Twin:
- Name: ${profile.name}
- Education Stage: ${profile.educationStage} (${profile.streamOrMajor})
- Target Career: ${profile.targetCareer || 'Undecided / Exploring'}
- Goals: ${profile.careerGoals}
- Interests: ${profile.interests.join(', ')}
- Strengths: ${profile.strengths.join(', ')}
- Current Skills: ${skills}
- Career Twin Summary: ${profile.careerTwin.summary}
- Weekly Study Capacity: ${profile.careerTwin.weeklyHoursAvailable} hours/week
- Roadmap Progress: ${completedMilestones}/${totalMilestones} milestones completed
- Completed Projects: ${completedProjects}/${profile.projects.length}
- Active Skill Gaps: ${missingGaps || 'None identified yet'}
`.trim();
}

export async function generateTwinAndOnboardingPlan(input: {
  name: string;
  educationStage: string;
  streamOrMajor: string;
  favoriteSubjects: string[];
  hobbies: string[];
  personalityTraits: string[];
  interests: string[];
  strengths: string[];
  currentSkills: string[];
  targetCareer: string;
  careerGoals: string;
  weeklyHoursAvailable: number;
  unsureOfDirection?: boolean;
}): Promise<{
  careerTwinSummary: string;
  archetype: string;
  learningStyle: string;
  coreStrengths: string[];
  recommendedTargetCareer: string;
  recommendations: CareerRecommendation[];
  roadmap: RoadmapMilestone[];
  skillGaps: SkillGapEntry[];
}> {
  const ai = getAiClient();

  const prompt = `
You are CareerOS, a warm, insightful AI career discovery guide for students (from Class 10 through college graduation).
Many students are undecided and do NOT know their preferred stream or career yet. Use their natural clues—favorite subjects, everyday hobbies, personality style, and strengths—to help them discover exciting possibilities.

Build:
1. Their AI Career Twin (summary, encouraging archetype title, learning style, 3 core strengths).
2. 4 diverse, realistic Career Recommendations tailored to their answers and ${input.educationStage} stage. For EACH path include:
   - recommendedStreams: 2-3 suitable academic streams, subject combinations (e.g., "PCM + Computer Science", "Commerce + Applied Math", "Design & Psychology"), or college majors.
   - keySkills: 4-5 core skills to learn.
   - recommendedCourses: 2-3 approachable starter/intermediate courses or learning tracks (title, provider, level).
   - starterProjects: 2 hands-on starter project ideas (title, summary, difficulty) so the student can test-drive the career.
   - whyItFits: Clear, friendly explanation connecting directly to their subjects, hobbies, personality, and strengths.
   - dayInLife: 3 realistic everyday tasks in this career.
   - progressionLadder: 4 growth steps.
3. A 5-milestone Personalised Career Roadmap for the #1 recommended career spanning Beginner, Intermediate, and Advanced stages at ${input.weeklyHoursAvailable} hrs/week.
4. An Intelligent Skill Gap Analysis (5 skills comparing current skills vs the #1 recommended career).

Student Discovery Clues:
- Name: ${input.name}
- Education Stage: ${input.educationStage}
- Current Stream/Major: ${input.streamOrMajor || "Not sure yet — please suggest suitable streams"}
- Favorite Subjects: ${input.favoriteSubjects.join(', ') || 'Still exploring'}
- Hobbies & Free-Time Activities: ${input.hobbies.join(', ') || 'General exploration'}
- Personality Style: ${input.personalityTraits.join(', ') || 'Curious & adaptable'}
- Interests: ${input.interests.join(', ') || 'Open to suggestions'}
- Natural Strengths: ${input.strengths.join(', ') || 'Willing to learn'}
- Current Skills: ${input.currentSkills.join(', ') || 'Starting fresh'}
- Career Goal / Direction: ${input.unsureOfDirection ? "I'm not sure yet — help me discover paths!" : (input.targetCareer || "I'm not sure yet — help me discover!")}
- Notes/Goals: ${input.careerGoals || 'Discover paths that match who I am and build practical momentum.'}
- Weekly Time Available: ${input.weeklyHoursAvailable} hours/week
`;

  const response = await generateWithRetry(ai, {
    model: MODEL_NAME,
    contents: prompt,
    config: {
      systemInstruction:
        'Respond strictly with warm, encouraging, realistic student career discovery guidance in JSON matching the schema. Never assume the student already knows technical jargon if they are Class 10 or undecided.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          careerTwinSummary: { type: Type.STRING },
          archetype: { type: Type.STRING },
          learningStyle: { type: Type.STRING },
          coreStrengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          recommendedTargetCareer: { type: Type.STRING },
          recommendations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                title: { type: Type.STRING },
                domain: { type: Type.STRING },
                matchPercentage: { type: Type.INTEGER },
                whyItFits: { type: Type.STRING },
                recommendedStreams: { type: Type.ARRAY, items: { type: Type.STRING } },
                keySkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                recommendedCourses: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      provider: { type: Type.STRING },
                      level: { type: Type.STRING },
                    },
                  },
                },
                starterProjects: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      summary: { type: Type.STRING },
                      difficulty: { type: Type.STRING },
                    },
                  },
                },
                avgTimelineMonths: { type: Type.INTEGER },
                entryRoles: { type: Type.ARRAY, items: { type: Type.STRING } },
                growthOutlook: { type: Type.STRING },
                dayInLife: { type: Type.ARRAY, items: { type: Type.STRING } },
                progressionLadder: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      level: { type: Type.STRING },
                      role: { type: Type.STRING },
                      years: { type: Type.STRING },
                      focus: { type: Type.STRING },
                    },
                  },
                },
              },
            },
          },
          roadmap: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                stage: { type: Type.STRING },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                skillsCovered: { type: Type.ARRAY, items: { type: Type.STRING } },
                prerequisites: { type: Type.ARRAY, items: { type: Type.STRING } },
                estimatedWeeks: { type: Type.INTEGER },
              },
            },
          },
          skillGaps: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                skill: { type: Type.STRING },
                status: { type: Type.STRING },
                priority: { type: Type.STRING },
                recommendedResource: { type: Type.STRING },
                proofProject: { type: Type.STRING },
                estimatedHours: { type: Type.INTEGER },
              },
            },
          },
        },
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  const normalizedRoadmap: RoadmapMilestone[] = (parsed.roadmap ?? []).map(
    (m: Partial<RoadmapMilestone>, idx: number) => ({
      id: m.id || `rm-ai-${Date.now()}-${idx}`,
      stage: m.stage === 'Intermediate' || m.stage === 'Advanced' ? m.stage : 'Beginner',
      title: m.title || 'Career Milestone',
      description: m.description || '',
      skillsCovered: Array.isArray(m.skillsCovered) ? m.skillsCovered : [],
      prerequisites: Array.isArray(m.prerequisites) ? m.prerequisites : [],
      estimatedWeeks: Number(m.estimatedWeeks) || 3,
      completed: false,
    })
  );

  const normalizedGaps: SkillGapEntry[] = (parsed.skillGaps ?? []).map((g: Partial<SkillGapEntry>) => ({
    skill: g.skill || 'Core Skill',
    status: g.status === 'existing' || g.status === 'in_progress' ? g.status : 'missing',
    priority: g.priority === 'High' || g.priority === 'Low' ? g.priority : 'Medium',
    recommendedResource: g.recommendedResource || 'Official documentation and guided exercises',
    proofProject: g.proofProject || 'Mini portfolio demonstration',
    estimatedHours: Number(g.estimatedHours) || 12,
  }));

  return {
    careerTwinSummary: parsed.careerTwinSummary || 'Personalized student builder profile.',
    archetype: parsed.archetype || 'Emerging Technologist',
    learningStyle: parsed.learningStyle || 'Project-driven practical learner',
    coreStrengths: Array.isArray(parsed.coreStrengths) ? parsed.coreStrengths.slice(0, 4) : input.strengths,
    recommendedTargetCareer: parsed.recommendedTargetCareer || input.targetCareer || 'Software Engineer',
    recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
    roadmap: normalizedRoadmap,
    skillGaps: normalizedGaps,
  };
}

export async function discoverCareersWithAi(
  profile: StudentProfile,
  explorationQuery: string
): Promise<CareerRecommendation[]> {
  const ai = getAiClient();
  const prompt = `
${summarizeTwinContext(profile)}

Student exploration request: "${explorationQuery || 'Explore alternative and best-fit career paths for my background'}"

Suggest 3 distinct, realistic career paths tailored to this student (appropriate for ${profile.educationStage}). For each path include recommendedStreams, keySkills, recommendedCourses (2 starter courses), starterProjects (2 beginner-friendly projects), whyItFits, dayInLife, and 4-step progressionLadder.
`;

  const response = await generateWithRetry(ai, {
    model: MODEL_NAME,
    contents: prompt,
    config: {
      systemInstruction: 'Return strictly valid JSON matching the schema.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          recommendations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                title: { type: Type.STRING },
                domain: { type: Type.STRING },
                matchPercentage: { type: Type.INTEGER },
                whyItFits: { type: Type.STRING },
                recommendedStreams: { type: Type.ARRAY, items: { type: Type.STRING } },
                keySkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                recommendedCourses: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      provider: { type: Type.STRING },
                      level: { type: Type.STRING },
                    },
                  },
                },
                starterProjects: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      summary: { type: Type.STRING },
                      difficulty: { type: Type.STRING },
                    },
                  },
                },
                avgTimelineMonths: { type: Type.INTEGER },
                entryRoles: { type: Type.ARRAY, items: { type: Type.STRING } },
                growthOutlook: { type: Type.STRING },
                dayInLife: { type: Type.ARRAY, items: { type: Type.STRING } },
                progressionLadder: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      level: { type: Type.STRING },
                      role: { type: Type.STRING },
                      years: { type: Type.STRING },
                      focus: { type: Type.STRING },
                    },
                  },
                },
              },
              required: ['title', 'domain', 'matchPercentage', 'whyItFits', 'keySkills'],
            },
          },
        },
        required: ['recommendations'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    recommendations?: CareerRecommendation[];
  };
  return Array.isArray(parsed)
    ? (parsed as CareerRecommendation[])
    : Array.isArray(parsed.recommendations)
    ? parsed.recommendations
    : [];
}

export async function regenerateRoadmapWithAi(
  profile: StudentProfile,
  targetCareer: string
): Promise<RoadmapMilestone[]> {
  const ai = getAiClient();
  const prompt = `
${summarizeTwinContext(profile)}

Generate an updated 5-to-6 milestone learning roadmap specifically for target career: "${targetCareer}".
Account for their education stage (${profile.educationStage}), weekly availability (${profile.careerTwin.weeklyHoursAvailable} hrs/week), interests (${profile.interests.join(', ')}), strengths (${profile.strengths.join(', ')}), and existing skills.
Include Beginner, Intermediate, and Advanced stages with prerequisites, concrete skillsCovered, and realistic estimatedWeeks. Keep each milestone title concise (under 65 characters).
`;

  const response = await generateWithRetry(ai, {
    model: MODEL_NAME,
    contents: prompt,
    config: {
      systemInstruction:
        'Respond strictly with valid JSON matching the schema. Every milestone must have a short, clean title (max 65 characters), a 1-2 sentence description, stage ("Beginner", "Intermediate", or "Advanced"), skillsCovered, prerequisites, and integer estimatedWeeks.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          milestones: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                stage: { type: Type.STRING },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                skillsCovered: { type: Type.ARRAY, items: { type: Type.STRING } },
                prerequisites: { type: Type.ARRAY, items: { type: Type.STRING } },
                estimatedWeeks: { type: Type.INTEGER },
              },
              required: ['stage', 'title', 'description', 'skillsCovered', 'estimatedWeeks'],
            },
          },
        },
        required: ['milestones'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    milestones?: Partial<RoadmapMilestone>[];
  };
  const raw = Array.isArray(parsed)
    ? (parsed as Partial<RoadmapMilestone>[])
    : Array.isArray(parsed.milestones)
    ? parsed.milestones
    : [];

  return raw
    .filter((m) => m && typeof m.title === 'string' && !m.title.includes('estimatedWeeks:'))
    .slice(0, 6)
    .map((m, idx) => ({
      id: m.id || `rm-${Date.now()}-${idx}`,
      stage: m.stage === 'Intermediate' || m.stage === 'Advanced' ? m.stage : 'Beginner',
      title: (m.title || 'Learning Milestone').slice(0, 90).trim(),
      description: (m.description || '').trim(),
      skillsCovered: Array.isArray(m.skillsCovered) ? m.skillsCovered.filter(Boolean).slice(0, 5) : [],
      prerequisites: Array.isArray(m.prerequisites) ? m.prerequisites.filter(Boolean).slice(0, 4) : [],
      estimatedWeeks: Math.max(1, Math.min(24, Number(m.estimatedWeeks) || 3)),
      completed: false,
    }));
}

export async function analyzeSkillGapWithAi(
  profile: StudentProfile,
  targetCareer: string
): Promise<SkillGapEntry[]> {
  const ai = getAiClient();
  const prompt = `
${summarizeTwinContext(profile)}

Run an Intelligent Skill Gap Analysis for target career: "${targetCareer}".
Return 6 key skills required for "${targetCareer}" at the student's stage (${profile.educationStage}).
Mark skills the student already knows as "existing" or "in_progress", and gaps as "missing".
Provide priority ("High" | "Medium" | "Low"), a concrete learning resource, a proof project idea, and estimatedHours.
`;

  const response = await generateWithRetry(ai, {
    model: MODEL_NAME,
    contents: prompt,
    config: {
      systemInstruction: 'Return strictly valid JSON matching the schema.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          skillGaps: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                skill: { type: Type.STRING },
                status: { type: Type.STRING },
                priority: { type: Type.STRING },
                recommendedResource: { type: Type.STRING },
                proofProject: { type: Type.STRING },
                estimatedHours: { type: Type.INTEGER },
              },
              required: ['skill', 'status', 'priority', 'recommendedResource', 'proofProject', 'estimatedHours'],
            },
          },
        },
        required: ['skillGaps'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    skillGaps?: Partial<SkillGapEntry>[];
  };
  const raw = Array.isArray(parsed)
    ? (parsed as Partial<SkillGapEntry>[])
    : Array.isArray(parsed.skillGaps)
    ? parsed.skillGaps
    : [];
  return raw.slice(0, 8).map((g) => ({
    skill: g.skill || 'Skill',
    status: g.status === 'existing' || g.status === 'in_progress' ? g.status : 'missing',
    priority: g.priority === 'High' || g.priority === 'Low' ? g.priority : 'Medium',
    recommendedResource: g.recommendedResource || 'Official Documentation',
    proofProject: g.proofProject || 'Capstone Mini Project',
    estimatedHours: Number(g.estimatedHours) || 12,
  }));
}

export async function generateProjectIdeaWithAi(
  profile: StudentProfile,
  params: { targetCareer: string; difficulty: string; focusObjective: string }
): Promise<ProjectItem> {
  const ai = getAiClient();
  const prompt = `
${summarizeTwinContext(profile)}

Design 1 standout, original portfolio project idea for:
- Target Career: ${params.targetCareer}
- Difficulty Level: ${params.difficulty}
- Learning Objective / Theme: ${params.focusObjective || 'Close top skill gaps and stand out in applications'}

Provide title, concise summary, techStack (3-5 tools), 2-3 learningObjectives, and 4-5 actionable implementationSteps.
`;

  const response = await generateWithRetry(ai, {
    model: MODEL_NAME,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          techStack: { type: Type.ARRAY, items: { type: Type.STRING } },
          learningObjectives: { type: Type.ARRAY, items: { type: Type.STRING } },
          implementationSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
          showcaseHighlights: { type: Type.STRING },
        },
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  return {
    id: `proj-ai-${Date.now()}`,
    title: parsed.title || 'Custom Career Builder Project',
    summary: parsed.summary || 'Practical project tailored to your skill roadmap.',
    difficulty:
      params.difficulty === 'Beginner' || params.difficulty === 'Advanced'
        ? params.difficulty
        : 'Intermediate',
    targetCareer: params.targetCareer,
    techStack: Array.isArray(parsed.techStack) ? parsed.techStack : ['TypeScript', 'React'],
    learningObjectives: Array.isArray(parsed.learningObjectives) ? parsed.learningObjectives : [],
    implementationSteps: Array.isArray(parsed.implementationSteps) ? parsed.implementationSteps : [],
    status: 'Planned',
    showcaseHighlights: parsed.showcaseHighlights || '',
    aiGenerated: true,
  };
}

export async function matchOpportunitiesWithAi(
  profile: StudentProfile,
  opportunities: OpportunityItem[]
): Promise<Record<string, { score: number; reason: string }>> {
  const ai = getAiClient();
  const compactOpps = opportunities.map((o) => ({
    id: o.id,
    title: o.title,
    category: o.category,
    level: o.level,
    requiredSkills: o.requiredSkills,
    eligibility: o.eligibility,
  }));

  const prompt = `
${summarizeTwinContext(profile)}

Evaluate how well each sample opportunity below matches this student's Career Twin, current skills, education stage, and target career.
Return an array with id, score (0-100), and a 1-sentence specific reason explaining why it is relevant or what skill to prepare first.

Opportunities:
${JSON.stringify(compactOpps)}
`;

  const response = await generateWithRetry(ai, {
    model: MODEL_NAME,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            score: { type: Type.INTEGER },
            reason: { type: Type.STRING },
          },
        },
      },
    },
  });

  const list = JSON.parse((response.text ?? '[]').trim()) as { id: string; score: number; reason: string }[];
  const map: Record<string, { score: number; reason: string }> = {};
  for (const item of list) {
    if (item.id) {
      map[item.id] = {
        score: Math.max(0, Math.min(100, Number(item.score) || 50)),
        reason: item.reason || 'Aligned with your learning stage.',
      };
    }
  }
  return map;
}

export async function enhanceIdentityWithAi(profile: StudentProfile): Promise<{
  headline: string;
  bio: string;
  elevatorPitch: string;
  portfolioHeadline: string;
  projectSummaries: { projectId: string; title: string; bulletSummary: string }[];
}> {
  const ai = getAiClient();
  const projectsInfo = profile.projects.map((p) => ({
    id: p.id,
    title: p.title,
    status: p.status,
    summary: p.summary,
    techStack: p.techStack,
  }));

  const prompt = `
${summarizeTwinContext(profile)}

Projects:
${JSON.stringify(projectsInfo)}

Craft authentic, concise, jargon-free professional identity copy for this student (${profile.educationStage}):
1. headline (for LinkedIn / Portfolio, max 12 words)
2. bio (2-3 crisp sentences, authentic student voice)
3. elevatorPitch (60-80 words spoken intro for hackathons/recruiters)
4. portfolioHeadline (short editorial line for top of portfolio)
5. projectSummaries (concise 1-sentence impact summary per project)
`;

  const response = await generateWithRetry(ai, {
    model: MODEL_NAME,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          headline: { type: Type.STRING },
          bio: { type: Type.STRING },
          elevatorPitch: { type: Type.STRING },
          portfolioHeadline: { type: Type.STRING },
          projectSummaries: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                projectId: { type: Type.STRING },
                title: { type: Type.STRING },
                bulletSummary: { type: Type.STRING },
              },
            },
          },
        },
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  return {
    headline: parsed.headline || profile.professionalIdentity.headline,
    bio: parsed.bio || profile.professionalIdentity.bio,
    elevatorPitch: parsed.elevatorPitch || profile.professionalIdentity.elevatorPitch,
    portfolioHeadline: parsed.portfolioHeadline || profile.professionalIdentity.portfolioHeadline,
    projectSummaries: Array.isArray(parsed.projectSummaries) ? parsed.projectSummaries : [],
  };
}

export async function mentorChatWithAi(
  profile: StudentProfile,
  message: string
): Promise<{ reply: string; nextBestAction: string }> {
  const ai = getAiClient();
  const recentHistory = profile.mentorHistory
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Student' : 'CareerOS Mentor'}: ${m.content}`)
    .join('\n');

  const prompt = `
${summarizeTwinContext(profile)}

Recent Conversation:
${recentHistory || 'No prior messages.'}

Student's New Question:
"${message}"

Respond as their dedicated Personal AI Career Companion. Reference their real skills, gaps, projects, or education stage concretely.
Keep the reply clear, practical, and encouraging (3-5 sentences), plus provide 1 concrete "nextBestAction" they can do in the next 48 hours.
`;

  const response = await generateWithRetry(ai, {
    model: MODEL_NAME,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING },
          nextBestAction: { type: Type.STRING },
        },
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  return {
    reply: parsed.reply || 'Focus on your highest-priority roadmap milestone and build one small proof project this week.',
    nextBestAction: parsed.nextBestAction || 'Complete your next roadmap task in Learning Hub.',
  };
}

export async function generateInterviewQuestionWithAi(
  profile: StudentProfile,
  targetRole: string,
  interviewType: 'Technical' | 'Behavioral' | 'System & Case'
): Promise<{ question: string; focusHint: string }> {
  const ai = getAiClient();
  const previousQuestions = profile.interviewHistory.map((h) => h.question).slice(-5);

  const prompt = `
${summarizeTwinContext(profile)}

Generate 1 realistic ${interviewType} mock interview question for an internship or entry-level candidate aiming for "${targetRole}" (level: ${profile.educationStage}).
Avoid repeating these recent questions: ${previousQuestions.join(' | ') || 'None'}.
Also provide a brief 1-sentence focusHint of what an interviewer listens for.
`;

  const response = await generateWithRetry(ai, {
    model: MODEL_NAME,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          focusHint: { type: Type.STRING },
        },
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  return {
    question:
      parsed.question ||
      `Walk me through a technical or academic problem you solved recently and how you approached debugging or structuring it.`,
    focusHint: parsed.focusHint || 'Structure your reasoning clearly with context, trade-offs, and outcome.',
  };
}

export async function evaluateInterviewAnswerWithAi(
  profile: StudentProfile,
  params: {
    targetRole: string;
    interviewType: 'Technical' | 'Behavioral' | 'System & Case';
    question: string;
    answer: string;
  }
): Promise<Omit<MockInterviewRecord, 'id' | 'createdAt'>> {
  const ai = getAiClient();
  const prompt = `
Evaluate this student's mock interview response fairly and constructively for "${params.targetRole}" (${params.interviewType}, stage: ${profile.educationStage}).

Question: ${params.question}
Student's Answer: ${params.answer}

Return:
- score (integer 0-100)
- strengths (2-3 concrete things done well)
- improvements (2-3 specific gaps or ways to sharpen)
- modelGuidance (2-3 sentences showing how a strong response is structured)
`;

  const response = await generateWithRetry(ai, {
    model: MODEL_NAME,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER },
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
          modelGuidance: { type: Type.STRING },
        },
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim());
  return {
    targetRole: params.targetRole,
    interviewType: params.interviewType,
    question: params.question,
    answer: params.answer,
    score: Math.max(0, Math.min(100, Number(parsed.score) || 70)),
    strengths: Array.isArray(parsed.strengths) ? parsed.strengths : ['Clear effort and relevant context'],
    improvements: Array.isArray(parsed.improvements) ? parsed.improvements : ['Add measurable outcomes'],
    modelGuidance: parsed.modelGuidance || 'Lead with a clear thesis, explain your steps, and close with results.',
  };
}
