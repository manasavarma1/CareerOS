import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import type { StudentProfile } from './src/types/career.ts';
import {
  analyzeSkillGapWithAi,
  buildMeaningfulAiNotice,
  discoverCareersWithAi,
  enhanceIdentityWithAi,
  evaluateInterviewAnswerWithAi,
  extractSafeAiErrorMessage,
  generateInterviewQuestionWithAi,
  generateProjectIdeaWithAi,
  generateTwinAndOnboardingPlan,
  isTransientAiFailure,
  matchOpportunitiesWithAi,
  mentorChatWithAi,
  regenerateRoadmapWithAi,
} from './server/gemini.ts';
import {
  buildFallbackDiscoverCareers,
  buildFallbackIdentityEnhance,
  buildFallbackInterviewEvaluation,
  buildFallbackMentorReply,
  buildFallbackOnboardingPlan,
  buildFallbackOpportunityMatches,
  buildFallbackProject,
  buildFallbackRoadmap,
  buildFallbackSkillGaps,
} from './server/fallback.ts';
import { SAMPLE_OPPORTUNITIES } from './server/seedData.ts';
import { getProfile, listProfiles, resetDemoStore, saveProfile, setActiveProfile } from './server/store.ts';

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));
app.use('/api', (_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('Content-Type', 'application/json');
  next();
});
app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (req.path.startsWith('/api') && err instanceof SyntaxError) {
    res.status(400).json({ error: 'Invalid JSON request payload.', code: 'INVALID_JSON' });
    return;
  }
  next(err);
});

function formatAiError(err: unknown): { status: number; message: string; code: string } {
  const e = err as { code?: string };
  if (e?.code === 'MISSING_API_KEY') {
    const info = extractSafeAiErrorMessage(err);
    return { status: 503, message: info.message, code: 'MISSING_API_KEY' };
  }
  const info = extractSafeAiErrorMessage(err);
  const msg = info.message;

  if (info.status === 403 || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: `Gemini API authentication failed (${info.code}): ${msg}. Check Settings > Secrets in AI Studio.`,
      code: 'API_KEY_INVALID',
    };
  }
  if (info.status === 404 || msg.includes('NOT_FOUND')) {
    return {
      status: 404,
      message: `Gemini model error (${info.code}): ${msg}`,
      code: 'MODEL_NOT_FOUND',
    };
  }
  if (info.status === 400 || msg.includes('INVALID_ARGUMENT')) {
    return {
      status: 400,
      message: `Gemini request error (${info.code}): ${msg}`,
      code: 'INVALID_REQUEST',
    };
  }
  if (info.status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: `Gemini rate limit reached (${info.code}): ${msg}`,
      code: 'RATE_LIMITED',
    };
  }
  if (info.status === 503 || msg.includes('UNAVAILABLE') || msg.includes('high demand')) {
    return {
      status: 503,
      message: `Gemini service unavailable (${info.code}): ${msg}`,
      code: 'MODEL_UNAVAILABLE',
    };
  }
  return { status: info.status || 500, message: msg, code: info.code || 'AI_ERROR' };
}

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, hasGeminiKey: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY') });
});

// Profiles & Persistence
app.get('/api/profiles', (_req: Request, res: Response) => {
  const data = listProfiles();
  res.json(data);
});

app.get('/api/profile/:id', (req: Request, res: Response) => {
  const profile = getProfile(String(req.params.id));
  if (!profile) {
    res.status(404).json({ error: 'Student profile not found.' });
    return;
  }
  res.json({ profile });
});

app.post('/api/profile/activate', (req: Request, res: Response) => {
  const parsed = z.object({ id: z.string().min(1).max(80) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile ID.' });
    return;
  }
  const profile = setActiveProfile(parsed.data.id);
  if (!profile) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  res.json({ profile });
});

app.post('/api/profile/save', (req: Request, res: Response) => {
  const schema = z.object({
    profile: z.object({
      id: z.string().min(1).max(80),
      name: z.string().min(1).max(120),
    }).passthrough(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile payload.' });
    return;
  }
  const saved = saveProfile(parsed.data.profile as unknown as StudentProfile);
  res.json({ profile: saved });
});

app.post('/api/profile/reset', (_req: Request, res: Response) => {
  const data = resetDemoStore();
  res.json(data);
});

// Sample Opportunities feed (explicitly labeled as sample data)
app.get('/api/opportunities', (_req: Request, res: Response) => {
  res.json({ opportunities: SAMPLE_OPPORTUNITIES });
});

// AI: Student Onboarding -> Career Twin + Recommendations + Roadmap + Skill Gap
app.post('/api/ai/onboard-twin', async (req: Request, res: Response) => {
  const schema = z.object({
    name: z.string().max(100).optional().default('Student Explorer'),
    email: z.string().max(120).optional().default(''),
    educationStage: z.enum(['Class 10', 'Class 11-12', 'College Year 1-2', 'College Year 3-4', 'Fresh Graduate']),
    institution: z.string().max(140).optional().default(''),
    streamOrMajor: z.string().max(140).optional().default(''),
    favoriteSubjects: z.array(z.string().min(1).max(60)).max(12).optional().default([]),
    hobbies: z.array(z.string().min(1).max(60)).max(12).optional().default([]),
    personalityTraits: z.array(z.string().min(1).max(60)).max(10).optional().default([]),
    interests: z.array(z.string().min(1).max(60)).max(12).optional().default([]),
    strengths: z.array(z.string().min(1).max(60)).max(10).optional().default([]),
    currentSkills: z.array(z.string().min(1).max(60)).max(20).optional().default([]),
    targetCareer: z.string().max(120).optional().default(''),
    careerGoals: z.string().max(500).optional().default(''),
    weeklyHoursAvailable: z.number().int().min(1).max(60).default(8),
    unsureOfDirection: z.boolean().optional().default(true),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please select your current stage to begin discovery.' });
    return;
  }

  try {
    const input = parsed.data;
    const displayName = input.name.trim() || 'Student Explorer';
    const combinedInterests = Array.from(
      new Set([...input.interests, ...input.favoriteSubjects, ...input.hobbies])
    );
    const combinedStrengths = Array.from(
      new Set([...input.strengths, ...input.personalityTraits])
    );

    let aiPlan;
    let fallbackUsed = false;
    let aiNotice: { aiError: string; notice: string } | null = null;
    const clues = {
      name: displayName,
      educationStage: input.educationStage,
      streamOrMajor: input.streamOrMajor.trim() || "I'm not sure yet",
      favoriteSubjects: input.favoriteSubjects,
      hobbies: input.hobbies,
      personalityTraits: input.personalityTraits,
      interests: combinedInterests,
      strengths: combinedStrengths,
      currentSkills: input.currentSkills,
      targetCareer: input.targetCareer.trim(),
      careerGoals: input.careerGoals.trim(),
      weeklyHoursAvailable: input.weeklyHoursAvailable,
      unsureOfDirection: input.unsureOfDirection,
    };

    try {
      aiPlan = await generateTwinAndOnboardingPlan(clues);
    } catch (aiErr) {
      if (!isTransientAiFailure(aiErr)) {
        throw aiErr;
      }
      fallbackUsed = true;
      aiNotice = buildMeaningfulAiNotice(aiErr, 'Onboarding Twin');
      aiPlan = buildFallbackOnboardingPlan(clues);
    }
    const id = `${displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;
    const chosenTarget = input.targetCareer.trim() || aiPlan.recommendedTargetCareer;
    const streamLabel =
      input.streamOrMajor.trim() ||
      aiPlan.recommendations[0]?.recommendedStreams?.[0] ||
      'Exploring Streams';

    const newProfile: StudentProfile = {
      id,
      name: displayName,
      email: input.email.trim() || `${id}@student.careeros`,
      avatarUrl: '/src/assets/images/student_avatar_default_1796311275327.jpg',
      educationStage: input.educationStage,
      institution: input.institution.trim() || 'Independent Learner',
      streamOrMajor: streamLabel,
      interests: combinedInterests.length > 0 ? combinedInterests : ['Open Exploration'],
      strengths: combinedStrengths.length > 0 ? combinedStrengths : aiPlan.coreStrengths,
      currentSkills: input.currentSkills.map((s) => ({
        name: s,
        level: 'Beginner',
        verifiedByProject: false,
      })),
      targetCareer: chosenTarget,
      careerGoals:
        input.careerGoals.trim() ||
        'Explore recommended streams and careers, build starter projects, and discover what fits best.',
      onboardingCompleted: true,
      careerTwin: {
        summary: aiPlan.careerTwinSummary,
        learningStyle: aiPlan.learningStyle,
        archetype: aiPlan.archetype,
        coreStrengths: aiPlan.coreStrengths,
        weeklyHoursAvailable: input.weeklyHoursAvailable,
        preferredWorkModes: ['Guided Discovery', 'Starter Projects'],
        lastSynthesizedAt: new Date().toISOString(),
      },
      recommendedCareers: aiPlan.recommendations,
      roadmap: aiPlan.roadmap,
      skillGaps: aiPlan.skillGaps,
      learningTasks: aiPlan.skillGaps.slice(0, 4).map((gap, i) => ({
        id: `lt-init-${Date.now()}-${i}`,
        title: `Explore ${gap.skill}: ${gap.recommendedResource}`,
        resourceName: gap.recommendedResource,
        provider: 'Curated Learning Track',
        cadence: i < 2 ? 'Daily' : 'Weekly',
        skillTarget: gap.skill,
        durationMinutes: 45,
        completed: gap.status === 'existing',
      })),
      projects: aiPlan.skillGaps.slice(0, 2).map((gap, i) => ({
        id: `proj-init-${Date.now()}-${i}`,
        title: gap.proofProject,
        summary: `Starter proof project designed to test-drive ${gap.skill} for ${chosenTarget}.`,
        difficulty: i === 0 ? 'Beginner' : 'Intermediate',
        targetCareer: chosenTarget,
        techStack: [gap.skill, ...input.currentSkills.slice(0, 2)].filter(Boolean),
        learningObjectives: [`Demonstrate practical proficiency in ${gap.skill}`],
        implementationSteps: [
          'Define core user workflow and folder structure',
          `Implement core logic applying ${gap.skill}`,
          'Write clean README and test core scenarios',
        ],
        status: 'Planned',
        aiGenerated: !fallbackUsed,
      })),
      savedOpportunityIds: [],
      appliedOpportunityIds: [],
      opportunityMatches: {},
      professionalIdentity: {
        headline: `${input.educationStage} Student | Exploring ${chosenTarget}`,
        bio: `${input.educationStage} learner exploring ${streamLabel} and building towards ${chosenTarget}.`,
        elevatorPitch: `Hi, I am ${displayName}, a ${input.educationStage} student exploring ${chosenTarget}. I enjoy ${combinedInterests.slice(0, 2).join(' and ') || 'solving real problems'} and am building starter projects to test my fit.`,
        githubUsername: '',
        linkedinUrl: '',
        portfolioHeadline: `Discovering and building towards ${chosenTarget}.`,
        checklist: [
          { id: 'chk-onb-1', label: 'Create or clean up GitHub profile with pinned starter repo', category: 'GitHub', completed: false },
          { id: 'chk-onb-2', label: 'Set clear target-role headline on LinkedIn', category: 'LinkedIn', completed: false },
          { id: 'chk-onb-3', label: 'Complete first starter project and write 3-line summary', category: 'Portfolio', completed: false },
        ],
        projectSummaries: [],
      },
      mentorHistory: [
        {
          id: `msg-init-${Date.now()}`,
          role: 'assistant',
          content: `Welcome to CareerOS, ${displayName}. Based on your subjects, hobbies, and personality, I created your AI Career Twin ("${aiPlan.archetype}") and mapped out ${aiPlan.recommendations.length} career paths you can explore before deciding.`,
          nextBestAction: aiPlan.roadmap[0]
            ? `Try Milestone 1: ${aiPlan.roadmap[0].title}`
            : 'Compare your recommended career paths in Career Discovery.',
          timestamp: new Date().toISOString(),
        },
      ],
      interviewHistory: [],
    };

    const saved = saveProfile(newProfile);
    res.json({
      profile: saved,
      fallbackUsed,
      aiError: aiNotice?.aiError,
      notice: aiNotice?.notice,
    });
  } catch (err) {
    const formatted = formatAiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// AI: Career Discovery
app.post('/api/ai/career-discover', async (req: Request, res: Response) => {
  const parsed = z
    .object({
      profileId: z.string().min(1),
      query: z.string().max(300).optional().default(''),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid discovery request.' });
    return;
  }
  const profile = getProfile(parsed.data.profileId);
  if (!profile) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  try {
    let recommendations;
    let fallbackUsed = false;
    let aiNotice: { aiError: string; notice: string } | null = null;
    try {
      recommendations = await discoverCareersWithAi(profile, parsed.data.query);
    } catch (aiErr) {
      if (!isTransientAiFailure(aiErr)) throw aiErr;
      fallbackUsed = true;
      aiNotice = buildMeaningfulAiNotice(aiErr, 'Career Discovery');
      recommendations = buildFallbackDiscoverCareers(profile, parsed.data.query);
    }
    const updated: StudentProfile = { ...profile, recommendedCareers: recommendations };
    saveProfile(updated);
    res.json({
      recommendations,
      profile: updated,
      fallbackUsed,
      aiError: aiNotice?.aiError,
      notice: aiNotice?.notice,
    });
  } catch (err) {
    const formatted = formatAiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// AI: Regenerate Roadmap
app.post('/api/ai/roadmap', async (req: Request, res: Response) => {
  const parsed = z
    .object({
      profileId: z.string().min(1),
      targetCareer: z.string().min(2).max(120),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid roadmap request.' });
    return;
  }
  const profile = getProfile(parsed.data.profileId);
  if (!profile) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  try {
    let roadmap;
    let fallbackUsed = false;
    let aiNotice: { aiError: string; notice: string } | null = null;
    try {
      roadmap = await regenerateRoadmapWithAi(profile, parsed.data.targetCareer);
    } catch (aiErr) {
      if (!isTransientAiFailure(aiErr)) throw aiErr;
      fallbackUsed = true;
      aiNotice = buildMeaningfulAiNotice(aiErr, 'Career Roadmap');
      roadmap = buildFallbackRoadmap(parsed.data.targetCareer, profile);
    }
    const updated: StudentProfile = {
      ...profile,
      targetCareer: parsed.data.targetCareer,
      roadmap,
    };
    saveProfile(updated);
    res.json({
      roadmap,
      profile: updated,
      fallbackUsed,
      aiError: aiNotice?.aiError,
      notice: aiNotice?.notice,
    });
  } catch (err) {
    const formatted = formatAiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// AI: Skill Gap Analyzer
app.post('/api/ai/skill-gap', async (req: Request, res: Response) => {
  const parsed = z
    .object({
      profileId: z.string().min(1),
      targetCareer: z.string().min(2).max(120),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid skill gap request.' });
    return;
  }
  const profile = getProfile(parsed.data.profileId);
  if (!profile) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  try {
    let skillGaps;
    let fallbackUsed = false;
    let aiNotice: { aiError: string; notice: string } | null = null;
    try {
      skillGaps = await analyzeSkillGapWithAi(profile, parsed.data.targetCareer);
    } catch (aiErr) {
      if (!isTransientAiFailure(aiErr)) throw aiErr;
      fallbackUsed = true;
      aiNotice = buildMeaningfulAiNotice(aiErr, 'Skill Gap Analysis');
      skillGaps = buildFallbackSkillGaps(profile, parsed.data.targetCareer);
    }
    const updated: StudentProfile = {
      ...profile,
      targetCareer: parsed.data.targetCareer,
      skillGaps,
    };
    saveProfile(updated);
    res.json({
      skillGaps,
      profile: updated,
      fallbackUsed,
      aiError: aiNotice?.aiError,
      notice: aiNotice?.notice,
    });
  } catch (err) {
    const formatted = formatAiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// AI: Project Generator
app.post('/api/ai/generate-project', async (req: Request, res: Response) => {
  const parsed = z
    .object({
      profileId: z.string().min(1),
      targetCareer: z.string().min(2).max(120),
      difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']),
      focusObjective: z.string().max(240).optional().default(''),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid project generation input.' });
    return;
  }
  const profile = getProfile(parsed.data.profileId);
  if (!profile) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  try {
    let project;
    let fallbackUsed = false;
    try {
      project = await generateProjectIdeaWithAi(profile, parsed.data);
    } catch (aiErr) {
      if (!isTransientAiFailure(aiErr)) throw aiErr;
      fallbackUsed = true;
      project = buildFallbackProject(parsed.data);
    }
    const updated: StudentProfile = {
      ...profile,
      projects: [project, ...profile.projects],
    };
    saveProfile(updated);
    res.json({ project, profile: updated, fallbackUsed });
  } catch (err) {
    const formatted = formatAiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// AI: Smart Opportunity Matcher
app.post('/api/ai/opportunity-match', async (req: Request, res: Response) => {
  const parsed = z.object({ profileId: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile ID.' });
    return;
  }
  const profile = getProfile(parsed.data.profileId);
  if (!profile) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  try {
    let matches;
    let fallbackUsed = false;
    try {
      matches = await matchOpportunitiesWithAi(profile, SAMPLE_OPPORTUNITIES);
    } catch (aiErr) {
      if (!isTransientAiFailure(aiErr)) throw aiErr;
      fallbackUsed = true;
      matches = buildFallbackOpportunityMatches(profile, SAMPLE_OPPORTUNITIES);
    }
    const updated: StudentProfile = {
      ...profile,
      opportunityMatches: matches,
    };
    saveProfile(updated);
    res.json({ matches, profile: updated, fallbackUsed });
  } catch (err) {
    const formatted = formatAiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// AI: Professional Identity Enhancer
app.post('/api/ai/profile-enhance', async (req: Request, res: Response) => {
  const parsed = z.object({ profileId: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile ID.' });
    return;
  }
  const profile = getProfile(parsed.data.profileId);
  if (!profile) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  try {
    let enhanced;
    let fallbackUsed = false;
    let aiNotice: { aiError: string; notice: string } | null = null;
    try {
      enhanced = await enhanceIdentityWithAi(profile);
    } catch (aiErr) {
      if (!isTransientAiFailure(aiErr)) throw aiErr;
      fallbackUsed = true;
      aiNotice = buildMeaningfulAiNotice(aiErr, 'Identity Enhancer');
      enhanced = buildFallbackIdentityEnhance(profile);
    }
    const updated: StudentProfile = {
      ...profile,
      professionalIdentity: {
        ...profile.professionalIdentity,
        ...enhanced,
      },
    };
    saveProfile(updated);
    res.json({
      professionalIdentity: updated.professionalIdentity,
      profile: updated,
      fallbackUsed,
      aiError: aiNotice?.aiError,
      notice: aiNotice?.notice,
    });
  } catch (err) {
    const formatted = formatAiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// AI: Personal Career Mentor Chat
app.post('/api/ai/mentor-chat', async (req: Request, res: Response) => {
  const parsed = z
    .object({
      profileId: z.string().min(1),
      message: z.string().min(1).max(1200),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid question.' });
    return;
  }
  const profile = getProfile(parsed.data.profileId);
  if (!profile) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  try {
    let aiReply;
    let fallbackUsed = false;
    try {
      aiReply = await mentorChatWithAi(profile, parsed.data.message);
    } catch (aiErr) {
      if (!isTransientAiFailure(aiErr)) throw aiErr;
      fallbackUsed = true;
      aiReply = buildFallbackMentorReply(profile, parsed.data.message);
    }
    const now = new Date().toISOString();
    const userMsg = {
      id: `msg-u-${Date.now()}`,
      role: 'user' as const,
      content: parsed.data.message.trim(),
      timestamp: now,
    };
    const assistantMsg = {
      id: `msg-a-${Date.now() + 1}`,
      role: 'assistant' as const,
      content: aiReply.reply,
      nextBestAction: aiReply.nextBestAction,
      timestamp: new Date(Date.now() + 50).toISOString(),
    };
    const updated: StudentProfile = {
      ...profile,
      mentorHistory: [...profile.mentorHistory, userMsg, assistantMsg],
    };
    saveProfile(updated);
    res.json({ assistantMessage: assistantMsg, profile: updated, fallbackUsed });
  } catch (err) {
    const formatted = formatAiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// AI: Mock Interview Start Question
app.post('/api/ai/mock-interview/start', async (req: Request, res: Response) => {
  const parsed = z
    .object({
      profileId: z.string().min(1),
      targetRole: z.string().min(2).max(120),
      interviewType: z.enum(['Technical', 'Behavioral', 'System & Case']),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid interview setup.' });
    return;
  }
  const profile = getProfile(parsed.data.profileId);
  if (!profile) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  try {
    let questionData;
    try {
      questionData = await generateInterviewQuestionWithAi(
        profile,
        parsed.data.targetRole,
        parsed.data.interviewType
      );
    } catch (aiErr) {
      if (!isTransientAiFailure(aiErr)) throw aiErr;
      questionData = {
        question:
          parsed.data.interviewType === 'Behavioral'
            ? `Tell me about a time you faced a confusing problem in a class or project for ${parsed.data.targetRole}. How did you break it down?`
            : `Walk me through how you would design or debug a starter feature for ${parsed.data.targetRole} using your current skills.`,
        focusHint: 'Explain your reasoning step by step, one trade-off, and what you learned.',
      };
    }
    res.json(questionData);
  } catch (err) {
    const formatted = formatAiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// AI: Mock Interview Evaluate Answer
app.post('/api/ai/mock-interview/evaluate', async (req: Request, res: Response) => {
  const parsed = z
    .object({
      profileId: z.string().min(1),
      targetRole: z.string().min(2).max(120),
      interviewType: z.enum(['Technical', 'Behavioral', 'System & Case']),
      question: z.string().min(5).max(800),
      answer: z.string().min(10).max(3000),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please write at least a couple of sentences before submitting.' });
    return;
  }
  const profile = getProfile(parsed.data.profileId);
  if (!profile) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  try {
    let evaluation;
    let fallbackUsed = false;
    try {
      evaluation = await evaluateInterviewAnswerWithAi(profile, parsed.data);
    } catch (aiErr) {
      if (!isTransientAiFailure(aiErr)) throw aiErr;
      fallbackUsed = true;
      evaluation = buildFallbackInterviewEvaluation(parsed.data);
    }
    const record = {
      id: `int-${Date.now()}`,
      ...evaluation,
      createdAt: new Date().toISOString(),
    };
    const updated: StudentProfile = {
      ...profile,
      interviewHistory: [record, ...profile.interviewHistory],
    };
    saveProfile(updated);
    res.json({ record, profile: updated, fallbackUsed });
  } catch (err) {
    const formatted = formatAiError(err);
    res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
  }
});

// Guaranteed JSON 404 for unmatched /api routes (prevents Vite HTML fallback)
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.', code: 'NOT_FOUND' });
});

// Global JSON error fallback for API routes
app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const formatted = formatAiError(err);
  res.status(formatted.status).json({ error: formatted.message, code: formatted.code });
});

// Prevent browser /favicon.ico 404 noise in console
app.get('/favicon.ico', (_req: Request, res: Response) => {
  res.status(204).end();
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');
  const distIndex = path.join(distDir, 'index.html');

  if (isProd && fs.existsSync(distIndex)) {
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/assets/') || req.path.startsWith('/src/assets/')) {
        res.status(404).end();
        return;
      }
      res.sendFile(distIndex);
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareerOS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
