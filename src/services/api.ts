import type {
  CareerRecommendation,
  MentorMessage,
  MockInterviewRecord,
  OpportunityItem,
  ProfessionalIdentity,
  ProjectItem,
  RoadmapMilestone,
  SkillGapEntry,
  StudentProfile,
} from '../types/career';

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  const text = await res.text();
  let data: unknown = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      if (!res.ok) {
        throw new Error(`Server returned an unexpected response (${res.status}). Please retry.`);
      }
      throw new Error('Server returned an unexpected non-JSON response. Please try again.');
    }
  }

  if (!res.ok) {
    const errMsg =
      data && typeof data === 'object' && 'error' in data && typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed (${res.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}

export const careerApi = {
  getProfiles: () =>
    apiFetch<{ profiles: StudentProfile[]; activeProfileId: string }>('/api/profiles'),

  activateProfile: (id: string) =>
    apiFetch<{ profile: StudentProfile }>('/api/profile/activate', {
      method: 'POST',
      body: JSON.stringify({ id }),
    }),

  saveProfile: (profile: StudentProfile) =>
    apiFetch<{ profile: StudentProfile }>('/api/profile/save', {
      method: 'POST',
      body: JSON.stringify({ profile }),
    }),

  resetDemo: () =>
    apiFetch<{ profiles: StudentProfile[]; activeProfileId: string }>('/api/profile/reset', {
      method: 'POST',
    }),

  getOpportunities: () =>
    apiFetch<{ opportunities: OpportunityItem[] }>('/api/opportunities'),

  onboardTwin: (payload: {
    name?: string;
    email?: string;
    educationStage: string;
    institution?: string;
    streamOrMajor?: string;
    favoriteSubjects?: string[];
    hobbies?: string[];
    personalityTraits?: string[];
    interests?: string[];
    strengths?: string[];
    currentSkills?: string[];
    targetCareer?: string;
    careerGoals?: string;
    weeklyHoursAvailable: number;
    unsureOfDirection?: boolean;
  }) =>
    apiFetch<{ profile: StudentProfile; fallbackUsed?: boolean; aiError?: string; notice?: string }>(
      '/api/ai/onboard-twin',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  discoverCareers: (profileId: string, query: string) =>
    apiFetch<{
      recommendations: CareerRecommendation[];
      profile: StudentProfile;
      fallbackUsed?: boolean;
      aiError?: string;
      notice?: string;
    }>('/api/ai/career-discover', {
      method: 'POST',
      body: JSON.stringify({ profileId, query }),
    }),

  regenerateRoadmap: (profileId: string, targetCareer: string) =>
    apiFetch<{
      roadmap: RoadmapMilestone[];
      profile: StudentProfile;
      fallbackUsed?: boolean;
      aiError?: string;
      notice?: string;
    }>('/api/ai/roadmap', {
      method: 'POST',
      body: JSON.stringify({ profileId, targetCareer }),
    }),

  analyzeSkillGap: (profileId: string, targetCareer: string) =>
    apiFetch<{
      skillGaps: SkillGapEntry[];
      profile: StudentProfile;
      fallbackUsed?: boolean;
      aiError?: string;
      notice?: string;
    }>('/api/ai/skill-gap', {
      method: 'POST',
      body: JSON.stringify({ profileId, targetCareer }),
    }),

  generateProject: (payload: {
    profileId: string;
    targetCareer: string;
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
    focusObjective: string;
  }) =>
    apiFetch<{ project: ProjectItem; profile: StudentProfile }>('/api/ai/generate-project', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  matchOpportunities: (profileId: string) =>
    apiFetch<{ matches: Record<string, { score: number; reason: string }>; profile: StudentProfile }>(
      '/api/ai/opportunity-match',
      {
        method: 'POST',
        body: JSON.stringify({ profileId }),
      }
    ),

  enhanceIdentity: (profileId: string) =>
    apiFetch<{ professionalIdentity: ProfessionalIdentity; profile: StudentProfile }>(
      '/api/ai/profile-enhance',
      {
        method: 'POST',
        body: JSON.stringify({ profileId }),
      }
    ),

  mentorChat: (profileId: string, message: string) =>
    apiFetch<{ assistantMessage: MentorMessage; profile: StudentProfile }>('/api/ai/mentor-chat', {
      method: 'POST',
      body: JSON.stringify({ profileId, message }),
    }),

  startMockInterview: (payload: {
    profileId: string;
    targetRole: string;
    interviewType: 'Technical' | 'Behavioral' | 'System & Case';
  }) =>
    apiFetch<{ question: string; focusHint: string }>('/api/ai/mock-interview/start', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  evaluateMockInterview: (payload: {
    profileId: string;
    targetRole: string;
    interviewType: 'Technical' | 'Behavioral' | 'System & Case';
    question: string;
    answer: string;
  }) =>
    apiFetch<{ record: MockInterviewRecord; profile: StudentProfile }>(
      '/api/ai/mock-interview/evaluate',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),
};
