export type ScreenId =
  | 'landing'
  | 'onboarding'
  | 'dashboard'
  | 'discovery'
  | 'roadmap'
  | 'skill-gap'
  | 'learning'
  | 'projects'
  | 'opportunities'
  | 'profile'
  | 'mentor'
  | 'interview'
  | 'readiness';

export type EducationStage =
  | 'Class 10'
  | 'Class 11-12'
  | 'College Year 1-2'
  | 'College Year 3-4'
  | 'Fresh Graduate';

export interface SkillItem {
  name: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  verifiedByProject?: boolean;
}

export interface CareerRecommendation {
  id: string;
  title: string;
  domain: string;
  matchPercentage: number;
  whyItFits: string;
  recommendedStreams?: string[];
  keySkills: string[];
  recommendedCourses?: {
    title: string;
    provider: string;
    level: string;
  }[];
  starterProjects?: {
    title: string;
    summary: string;
    difficulty: string;
  }[];
  avgTimelineMonths: number;
  entryRoles: string[];
  growthOutlook: string;
  dayInLife: string[];
  progressionLadder: {
    level: string;
    role: string;
    years: string;
    focus: string;
  }[];
}

export interface RoadmapMilestone {
  id: string;
  stage: 'Beginner' | 'Intermediate' | 'Advanced';
  title: string;
  description: string;
  skillsCovered: string[];
  prerequisites: string[];
  estimatedWeeks: number;
  completed: boolean;
}

export interface SkillGapEntry {
  skill: string;
  status: 'existing' | 'missing' | 'in_progress';
  priority: 'High' | 'Medium' | 'Low';
  recommendedResource: string;
  proofProject: string;
  estimatedHours: number;
}

export interface LearningTask {
  id: string;
  title: string;
  resourceName: string;
  provider: string;
  cadence: 'Daily' | 'Weekly';
  skillTarget: string;
  durationMinutes: number;
  completed: boolean;
  url?: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  summary: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  targetCareer: string;
  techStack: string[];
  learningObjectives: string[];
  implementationSteps: string[];
  status: 'Planned' | 'In Progress' | 'Completed';
  repoUrl?: string;
  demoUrl?: string;
  showcaseHighlights?: string;
  aiGenerated?: boolean;
}

export interface OpportunityItem {
  id: string;
  title: string;
  organizer: string;
  category: 'Hackathon' | 'Internship' | 'Workshop' | 'Competition' | 'Certification' | 'Entry-Level Job';
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  deadline: string;
  mode: 'Remote' | 'Hybrid' | 'In-Person';
  requiredSkills: string[];
  eligibility: string;
  description: string;
  prepChecklist: string[];
  isSample: true;
  sourceLabel: 'Sample Opportunity';
  saved?: boolean;
  applied?: boolean;
  aiMatchScore?: number;
  aiMatchReason?: string;
}

export interface MentorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  nextBestAction?: string;
  timestamp: string;
}

export interface MockInterviewRecord {
  id: string;
  targetRole: string;
  interviewType: 'Technical' | 'Behavioral' | 'System & Case';
  question: string;
  answer: string;
  score: number;
  strengths: string[];
  improvements: string[];
  modelGuidance: string;
  createdAt: string;
}

export interface ProfessionalIdentity {
  headline: string;
  bio: string;
  elevatorPitch: string;
  githubUsername: string;
  linkedinUrl: string;
  portfolioHeadline: string;
  checklist: {
    id: string;
    label: string;
    category: 'GitHub' | 'LinkedIn' | 'Portfolio';
    completed: boolean;
  }[];
  projectSummaries: {
    projectId: string;
    title: string;
    bulletSummary: string;
  }[];
}

export interface CareerTwin {
  summary: string;
  learningStyle: string;
  archetype: string;
  coreStrengths: string[];
  weeklyHoursAvailable: number;
  preferredWorkModes: string[];
  lastSynthesizedAt: string;
}

export interface ReadinessBreakdown {
  overallScore: number;
  tierLabel: 'Exploring Foundations' | 'Building Momentum' | 'Internship Competitive' | 'Job Ready';
  pillars: {
    id: 'skills' | 'projects' | 'roadmap' | 'identity';
    label: string;
    weight: number;
    score: number;
    explanation: string;
    nextAction: string;
  }[];
}

export interface StudentProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  educationStage: EducationStage;
  institution: string;
  streamOrMajor: string;
  interests: string[];
  strengths: string[];
  currentSkills: SkillItem[];
  targetCareer: string;
  careerGoals: string;
  onboardingCompleted: boolean;
  careerTwin: CareerTwin;
  recommendedCareers: CareerRecommendation[];
  roadmap: RoadmapMilestone[];
  skillGaps: SkillGapEntry[];
  learningTasks: LearningTask[];
  projects: ProjectItem[];
  savedOpportunityIds: string[];
  appliedOpportunityIds: string[];
  opportunityMatches: Record<string, { score: number; reason: string }>;
  professionalIdentity: ProfessionalIdentity;
  mentorHistory: MentorMessage[];
  interviewHistory: MockInterviewRecord[];
}
