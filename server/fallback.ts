import type {
  CareerRecommendation,
  MockInterviewRecord,
  OpportunityItem,
  ProjectItem,
  RoadmapMilestone,
  SkillGapEntry,
  StudentProfile,
} from '../src/types/career';

interface OnboardingClues {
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
}

const PATH_CATALOG: Record<
  string,
  Omit<CareerRecommendation, 'id' | 'matchPercentage' | 'whyItFits'> & {
    keywords: string[];
    fitTemplate: string;
  }
> = {
  ai_product: {
    title: 'AI Product Engineer',
    domain: 'Software & Applied AI',
    keywords: ['computer', 'math', 'physics', 'tech', 'apps', 'gadgets', 'puzzle', 'logic', 'maker', 'python', 'javascript', 'html'],
    fitTemplate:
      'Connects logical problem solving and building with modern software tools to create practical intelligent applications.',
    recommendedStreams: ['PCM + Computer Science', 'B.Tech / B.Sc Computer Science', 'Software Engineering'],
    keySkills: ['Python', 'TypeScript', 'React', 'REST APIs', 'Structured AI Workflows'],
    recommendedCourses: [
      { title: 'CS50x: Introduction to Computer Science', provider: 'Harvard / edX', level: 'Beginner' },
      { title: 'TypeScript & Modern React Essentials', provider: 'React.dev & TS Handbook', level: 'Intermediate' },
    ],
    starterProjects: [
      {
        title: 'Smart Study Notes & Flashcard Helper',
        summary: 'Turn class notes into interactive review questions with clean topic tags.',
        difficulty: 'Beginner',
      },
      {
        title: 'Personal Habit & Goal Tracker Web App',
        summary: 'Build a responsive weekly planner with progress charts and local persistence.',
        difficulty: 'Intermediate',
      },
    ],
    avgTimelineMonths: 5,
    entryRoles: ['Full-Stack AI Intern', 'Junior Product Developer'],
    growthOutlook: 'Strong entry-level and internship demand across SaaS and EdTech teams.',
    dayInLife: [
      'Design clean user workflows that solve concrete everyday student or team problems',
      'Write reliable frontend components and typed backend API endpoints',
      'Test edge cases and iterate based on real user feedback',
    ],
    progressionLadder: [
      { level: 'L1', role: 'Engineering Intern', years: '0-1 yr', focus: 'Feature builds & clean code' },
      { level: 'L2', role: 'AI Product Engineer', years: '1-3 yrs', focus: 'End-to-end product delivery' },
      { level: 'L3', role: 'Senior Product Architect', years: '3-6 yrs', focus: 'System scale & reliability' },
      { level: 'L4', role: 'Lead / Staff Engineer', years: '6+ yrs', focus: 'Technical direction' },
    ],
  },
  ux_design: {
    title: 'Product & UX Designer',
    domain: 'Human-Computer Interaction',
    keywords: ['art', 'design', 'drawing', 'video', 'story', 'writing', 'creative', 'psychology', 'helping', 'canva', 'figma'],
    fitTemplate:
      'Channels your visual creativity, empathy, and storytelling instincts into designing intuitive digital products.',
    recommendedStreams: ['Design + Psychology / Humanities', 'B.Des / HCI', 'Computer Science + Design'],
    keySkills: ['User Research', 'Wireframing', 'Figma Prototyping', 'Visual Hierarchy', 'HTML/CSS Basics'],
    recommendedCourses: [
      { title: 'Foundations of User Experience Design', provider: 'Coursera / Google', level: 'Beginner' },
      { title: 'Figma UI Design Systems Workshop', provider: 'Figma Learn', level: 'Beginner' },
    ],
    starterProjects: [
      {
        title: 'Redesign Your School Timetable App',
        summary: 'Interview 3 classmates about schedule confusion and prototype a cleaner mobile flow.',
        difficulty: 'Beginner',
      },
      {
        title: 'Accessible Career Explorer Case Study',
        summary: 'Create wireframes and a 5-screen interactive prototype in Figma.',
        difficulty: 'Intermediate',
      },
    ],
    avgTimelineMonths: 4,
    entryRoles: ['UX Design Intern', 'Junior Product Designer'],
    growthOutlook: 'High demand across consumer apps, healthcare, and education startups.',
    dayInLife: [
      'Interview users to uncover confusing workflows and unmet needs',
      'Sketch low-fidelity wireframes and turn them into interactive prototypes',
      'Collaborate with engineers to polish spacing, contrast, and accessibility',
    ],
    progressionLadder: [
      { level: 'L1', role: 'Design Intern', years: '0-1 yr', focus: 'Wireframes & visual polish' },
      { level: 'L2', role: 'Product Designer', years: '1-3 yrs', focus: 'Owning user journeys' },
      { level: 'L3', role: 'Senior UX Lead', years: '3-6 yrs', focus: 'Design systems & strategy' },
      { level: 'L4', role: 'Head of Design', years: '6+ yrs', focus: 'Product vision' },
    ],
  },
  data_science: {
    title: 'Applied Data & Analytics Specialist',
    domain: 'Data Science & Decision Intelligence',
    keywords: ['math', 'economics', 'business', 'science', 'experiment', 'researcher', 'pattern', 'excel', 'python', 'biology'],
    fitTemplate:
      'Matches your curiosity for spotting patterns, running experiments, and turning numbers into clear decisions.',
    recommendedStreams: ['PCM / Applied Math + Economics', 'B.Sc Data Science / Statistics', 'B.Tech AI & Data'],
    keySkills: ['Spreadsheet Modeling', 'SQL', 'Python & Pandas', 'Data Visualization', 'Statistics'],
    recommendedCourses: [
      { title: 'CS50P: Programming with Python', provider: 'Harvard / edX', level: 'Beginner' },
      { title: 'Interactive SQL & Querying Basics', provider: 'SQLBolt', level: 'Beginner' },
    ],
    starterProjects: [
      {
        title: 'Campus Study & Sleep Insights Notebook',
        summary: 'Collect a week of study/sleep logs and chart productivity patterns.',
        difficulty: 'Beginner',
      },
      {
        title: 'Public Education Trends Dashboard',
        summary: 'Clean an open dataset with Python/SQL and present 3 visual findings.',
        difficulty: 'Intermediate',
      },
    ],
    avgTimelineMonths: 5,
    entryRoles: ['Data Analytics Intern', 'Junior Business Analyst'],
    growthOutlook: 'Consistent hiring across finance, climate, health, and technology sectors.',
    dayInLife: [
      'Query and clean multi-source datasets to answer real questions',
      'Build clear charts and summaries for non-technical teammates',
      'Test hypotheses and measure whether changes improved outcomes',
    ],
    progressionLadder: [
      { level: 'L1', role: 'Analytics Intern', years: '0-1 yr', focus: 'SQL & clean reporting' },
      { level: 'L2', role: 'Data Analyst / Scientist', years: '1-3 yrs', focus: 'Modeling & experimentation' },
      { level: 'L3', role: 'Lead Decision Scientist', years: '3-6 yrs', focus: 'Predictive pipelines' },
      { level: 'L4', role: 'Director of Analytics', years: '6+ yrs', focus: 'Org strategy' },
    ],
  },
  healthtech_bio: {
    title: 'Bioinformatics & HealthTech Specialist',
    domain: 'Life Sciences & Digital Health',
    keywords: ['biology', 'health', 'helping', 'science', 'researcher', 'experiment', 'psychology', 'explaining'],
    fitTemplate:
      'Combines interest in human health and life sciences with structured digital tools and visual communication.',
    recommendedStreams: ['PCB + Mathematics / CS', 'B.Tech Biotechnology / Bioinformatics', 'Digital Health'],
    keySkills: ['Biology Foundations', 'Python Basics', 'Data Storytelling', 'Health Informatics', 'Scientific Writing'],
    recommendedCourses: [
      { title: 'Bioinformatics & Health Data Foundations', provider: 'Coursera', level: 'Beginner' },
      { title: 'Python for Biological Data', provider: 'Rosalind / Stepik', level: 'Beginner' },
    ],
    starterProjects: [
      {
        title: 'Interactive Teen Nutrition & Sleep Guide',
        summary: 'Translate biology concepts into an accessible, visual web explainer.',
        difficulty: 'Beginner',
      },
      {
        title: 'Symptom & Wellness Pattern Tracker',
        summary: 'Analyze anonymized sample wellness logs and visualize trends.',
        difficulty: 'Intermediate',
      },
    ],
    avgTimelineMonths: 6,
    entryRoles: ['HealthTech Research Intern', 'Junior Bioinformatics Analyst'],
    growthOutlook: 'Rapidly growing field bridging healthcare, genomics, and digital tools.',
    dayInLife: [
      'Explore biological or wellness datasets using beginner Python scripts',
      'Translate medical research into clear insights for clinicians or patients',
      'Prototype accessible digital health tools',
    ],
    progressionLadder: [
      { level: 'L1', role: 'Research / HealthTech Intern', years: '0-1 yr', focus: 'Data prep & literature' },
      { level: 'L2', role: 'HealthTech Specialist', years: '1-3 yrs', focus: 'Applied analysis & tools' },
      { level: 'L3', role: 'Senior Bioinformatics Lead', years: '3-6 yrs', focus: 'Clinical pipelines' },
      { level: 'L4', role: 'Principal Health Architect', years: '6+ yrs', focus: 'Cross-lab systems' },
    ],
  },
  product_strategy: {
    title: 'Product Manager & Tech Strategist',
    domain: 'Product, Business & Leadership',
    keywords: ['economics', 'business', 'organizing', 'events', 'teams', 'connector', 'planner', 'speaking', 'writing', 'explaining'],
    fitTemplate:
      'Brings together your organization, communication, and big-picture thinking to guide what teams build next.',
    recommendedStreams: ['Commerce / Economics + Math', 'BBA / Engineering + Product', 'Management & Tech'],
    keySkills: ['User Discovery', 'Structured Writing', 'Prioritization', 'Metrics Literacy', 'Team Communication'],
    recommendedCourses: [
      { title: 'Digital Product Management Fundamentals', provider: 'Coursera / UVA', level: 'Beginner' },
      { title: 'Product Thinking & Case Studies', provider: 'Mind the Product', level: 'Beginner' },
    ],
    starterProjects: [
      {
        title: 'Campus Problem Teardown & Feature Spec',
        summary: 'Pick one app students struggle with, interview 5 peers, and write a 2-page fix spec.',
        difficulty: 'Beginner',
      },
      {
        title: 'Student Club Event Operations Playbook',
        summary: 'Design a measurable launch checklist and post-event survey analysis.',
        difficulty: 'Intermediate',
      },
    ],
    avgTimelineMonths: 4,
    entryRoles: ['Product Intern', 'Associate Business Analyst'],
    growthOutlook: 'Valued across startups and technology companies for bridging users and engineering.',
    dayInLife: [
      'Talk with users and review feedback to spot high-impact improvements',
      'Write clear one-page feature specs and align design and engineering',
      'Track launch metrics and decide what to refine next',
    ],
    progressionLadder: [
      { level: 'L1', role: 'Product Intern / APM', years: '0-1 yr', focus: 'Specs & user research' },
      { level: 'L2', role: 'Product Manager', years: '1-3 yrs', focus: 'Feature ownership' },
      { level: 'L3', role: 'Senior Product Manager', years: '3-6 yrs', focus: 'Product line strategy' },
      { level: 'L4', role: 'VP / Head of Product', years: '6+ yrs', focus: 'Portfolio vision' },
    ],
  },
};

function scoreCatalogEntry(cluesText: string, entry: (typeof PATH_CATALOG)[string]): number {
  let hits = 0;
  for (const kw of entry.keywords) {
    if (cluesText.includes(kw)) hits++;
  }
  return Math.min(94, 72 + hits * 4);
}

export function buildFallbackOnboardingPlan(input: OnboardingClues): {
  careerTwinSummary: string;
  archetype: string;
  learningStyle: string;
  coreStrengths: string[];
  recommendedTargetCareer: string;
  recommendations: CareerRecommendation[];
  roadmap: RoadmapMilestone[];
  skillGaps: SkillGapEntry[];
} {
  const cluesText = [
    input.streamOrMajor,
    input.targetCareer,
    ...input.favoriteSubjects,
    ...input.hobbies,
    ...input.personalityTraits,
    ...input.interests,
    ...input.strengths,
    ...input.currentSkills,
  ]
    .join(' ')
    .toLowerCase();

  const ranked = Object.entries(PATH_CATALOG)
    .map(([key, item]) => ({
      key,
      item,
      score: scoreCatalogEntry(cluesText, item),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const recommendations: CareerRecommendation[] = ranked.map(({ key, item, score }, idx) => ({
    id: `career-fb-${key}-${idx}`,
    title: idx === 0 && input.targetCareer && !input.unsureOfDirection ? input.targetCareer : item.title,
    domain: item.domain,
    matchPercentage: score - idx * 2,
    whyItFits: item.fitTemplate,
    recommendedStreams: item.recommendedStreams,
    keySkills: item.keySkills,
    recommendedCourses: item.recommendedCourses,
    starterProjects: item.starterProjects,
    avgTimelineMonths: item.avgTimelineMonths,
    entryRoles: item.entryRoles,
    growthOutlook: item.growthOutlook,
    dayInLife: item.dayInLife,
    progressionLadder: item.progressionLadder,
  }));

  const top = recommendations[0];
  const primaryCareer = top.title;
  const knownSet = new Set(input.currentSkills.map((s) => s.toLowerCase()));

  const roadmap: RoadmapMilestone[] = [
    {
      id: `rm-fb-1-${Date.now()}`,
      stage: 'Beginner',
      title: `Explore Foundations for ${primaryCareer}`,
      description: `Review core concepts, recommended streams (${(top.recommendedStreams || []).slice(0, 2).join(' / ')}), and try an introductory course.`,
      skillsCovered: top.keySkills.slice(0, 2),
      prerequisites: ['Curiosity & weekly study rhythm'],
      estimatedWeeks: 3,
      completed: false,
    },
    {
      id: `rm-fb-2-${Date.now()}`,
      stage: 'Beginner',
      title: `Build Starter Project: ${top.starterProjects?.[0]?.title || 'Mini Portfolio Build'}`,
      description:
        top.starterProjects?.[0]?.summary ||
        `Create a small hands-on project to test-drive day-to-day ${primaryCareer} skills.`,
      skillsCovered: top.keySkills.slice(0, 3),
      prerequisites: [`Explore Foundations for ${primaryCareer}`],
      estimatedWeeks: 3,
      completed: false,
    },
    {
      id: `rm-fb-3-${Date.now()}`,
      stage: 'Intermediate',
      title: `Deepen Core Toolkit (${top.keySkills.slice(1, 4).join(', ')})`,
      description: `Complete structured exercises and close your highest-priority skill gaps at ${input.weeklyHoursAvailable} hrs/week.`,
      skillsCovered: top.keySkills.slice(1, 4),
      prerequisites: ['Starter Project'],
      estimatedWeeks: 4,
      completed: false,
    },
    {
      id: `rm-fb-4-${Date.now()}`,
      stage: 'Intermediate',
      title: `Ship Flagship Build: ${top.starterProjects?.[1]?.title || 'Applied Capstone'}`,
      description:
        top.starterProjects?.[1]?.summary ||
        `Document a complete problem-to-solution project and publish it to your portfolio.`,
      skillsCovered: top.keySkills.slice(2, 5),
      prerequisites: ['Deepen Core Toolkit'],
      estimatedWeeks: 4,
      completed: false,
    },
    {
      id: `rm-fb-5-${Date.now()}`,
      stage: 'Advanced',
      title: 'Profile Polish, Hackathons & Mock Interviews',
      description: `Prepare applications for entry opportunities (${top.entryRoles.join(', ')}) and complete 3 mock interviews.`,
      skillsCovered: ['Portfolio Storytelling', 'Interview Readiness'],
      prerequisites: ['Ship Flagship Build'],
      estimatedWeeks: 3,
      completed: false,
    },
  ];

  const skillGaps: SkillGapEntry[] = top.keySkills.map((skill, idx) => {
    const has = knownSet.has(skill.toLowerCase());
    return {
      skill,
      status: has ? 'existing' : 'missing',
      priority: idx < 2 ? 'High' : idx < 4 ? 'Medium' : 'Low',
      recommendedResource:
        top.recommendedCourses?.[idx % (top.recommendedCourses.length || 1)]?.title ||
        `${skill} Starter Track`,
      proofProject:
        top.starterProjects?.[idx % (top.starterProjects.length || 1)]?.title ||
        `${skill} Mini Demo`,
      estimatedHours: has ? 0 : 12 + idx * 2,
    };
  });

  const subjectSnippet =
    input.favoriteSubjects.length > 0 ? input.favoriteSubjects.slice(0, 2).join(' and ') : 'broad curiosity';
  const personalitySnippet =
    input.personalityTraits[0] || 'Adaptable Explorer';

  return {
    careerTwinSummary: `${input.name} is a ${input.educationStage} learner with a "${personalitySnippet}" style drawn toward ${subjectSnippet}. Exploring ${recommendations.map((r) => r.title).slice(0, 2).join(' and ')} provides a strong balance of hands-on learning and future growth.`,
    archetype: personalitySnippet === "I'm not sure yet" ? 'Versatile Career Explorer' : personalitySnippet,
    learningStyle: 'Guided exploration through bite-sized courses and hands-on starter projects',
    coreStrengths:
      input.strengths.length > 0
        ? input.strengths.filter((s) => s !== "I'm not sure yet").slice(0, 3)
        : ['Curiosity', 'Adaptability', 'Structured Learning'],
    recommendedTargetCareer: primaryCareer,
    recommendations,
    roadmap,
    skillGaps,
  };
}

export function buildFallbackDiscoverCareers(
  profile: StudentProfile,
  query: string
): CareerRecommendation[] {
  const combined = `${query} ${profile.interests.join(' ')} ${profile.strengths.join(' ')}`.toLowerCase();
  return Object.entries(PATH_CATALOG)
    .map(([key, item]) => ({
      key,
      item,
      score: scoreCatalogEntry(combined, item),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ key, item, score }, idx) => ({
      id: `career-disc-${key}-${Date.now()}-${idx}`,
      title: item.title,
      domain: item.domain,
      matchPercentage: score,
      whyItFits: item.fitTemplate,
      recommendedStreams: item.recommendedStreams,
      keySkills: item.keySkills,
      recommendedCourses: item.recommendedCourses,
      starterProjects: item.starterProjects,
      avgTimelineMonths: item.avgTimelineMonths,
      entryRoles: item.entryRoles,
      growthOutlook: item.growthOutlook,
      dayInLife: item.dayInLife,
      progressionLadder: item.progressionLadder,
    }));
}

export function buildFallbackRoadmap(targetCareer: string, profile?: StudentProfile): RoadmapMilestone[] {
  const stage = profile?.educationStage || 'College Year 1-2';
  const hours = profile?.careerTwin?.weeklyHoursAvailable || 8;
  const known = profile?.currentSkills?.map((s) => s.name).slice(0, 3) || [];
  const missingGaps =
    profile?.skillGaps?.filter((g) => g.status !== 'existing').map((g) => g.skill).slice(0, 4) || [];
  const interests = profile?.interests?.slice(0, 2) || [];

  const matched = Object.values(PATH_CATALOG).find((c) =>
    targetCareer.toLowerCase().includes(c.title.toLowerCase().split(' ')[0].toLowerCase())
  );
  const roleSkills = missingGaps.length > 0 ? missingGaps : matched?.keySkills || ['Core Concepts', 'Applied Tools', 'Portfolio Storytelling'];
  const stageLabel = stage === 'Class 10' || stage === 'Class 11-12' ? 'Stream & Foundations' : 'Core Foundations';
  const paceNote = `${hours} hrs/week pace`;

  return [
    {
      id: `rm-fb-${Date.now()}-1`,
      stage: 'Beginner',
      title: `${stageLabel} for ${targetCareer}`,
      description: `Map your existing background (${known.join(', ') || 'starter curiosity'}) to core ${targetCareer} concepts at a ${paceNote}.`,
      skillsCovered: roleSkills.slice(0, 2),
      prerequisites: known.length > 0 ? known.slice(0, 2) : ['Beginner curiosity'],
      estimatedWeeks: hours >= 10 ? 2 : 3,
      completed: false,
    },
    {
      id: `rm-fb-${Date.now()}-2`,
      stage: 'Beginner',
      title: `Close Priority Gap: ${roleSkills[0] || 'Foundational Practice'}`,
      description: `Complete hands-on exercises in ${roleSkills[0] || 'core tools'} tailored for ${stage}${interests.length ? ` combining ${interests.join(' & ')}` : ''}.`,
      skillsCovered: [roleSkills[0] || 'Applied Practice', 'Documentation'],
      prerequisites: [`${stageLabel} for ${targetCareer}`],
      estimatedWeeks: 3,
      completed: false,
    },
    {
      id: `rm-fb-${Date.now()}-3`,
      stage: 'Intermediate',
      title: matched?.starterProjects?.[0]?.title
        ? `Build Starter Project: ${matched.starterProjects[0].title}`
        : `Guided ${targetCareer} Starter Build`,
      description:
        matched?.starterProjects?.[0]?.summary ||
        `Ship one small end-to-end starter project applying ${roleSkills.slice(0, 2).join(' and ')}.`,
      skillsCovered: roleSkills.slice(0, 3),
      prerequisites: [`Close Priority Gap: ${roleSkills[0] || 'Foundational Practice'}`],
      estimatedWeeks: 3,
      completed: false,
    },
    {
      id: `rm-fb-${Date.now()}-4`,
      stage: 'Intermediate',
      title: `Portfolio Capstone & ${roleSkills[1] || 'System Depth'}`,
      description: `Design and publish a flagship ${targetCareer} project demonstrating problem decomposition and measurable outcomes.`,
      skillsCovered: roleSkills.slice(1, 4),
      prerequisites: ['Starter Project'],
      estimatedWeeks: 4,
      completed: false,
    },
    {
      id: `rm-fb-${Date.now()}-5`,
      stage: 'Advanced',
      title: 'Hackathons, Internships & Interview Readiness',
      description: `Polish GitHub & LinkedIn positioning for ${targetCareer}, complete mock interviews, and apply to stage-appropriate opportunities.`,
      skillsCovered: ['Portfolio Storytelling', 'Interview Readiness'],
      prerequisites: ['Portfolio Capstone'],
      estimatedWeeks: 3,
      completed: false,
    },
  ];
}

export function buildFallbackSkillGaps(profile: StudentProfile, targetCareer: string): SkillGapEntry[] {
  const matched = Object.values(PATH_CATALOG).find((c) =>
    targetCareer.toLowerCase().includes(c.title.toLowerCase().split(' ')[0])
  );
  const skills = matched?.keySkills || ['Problem Solving', 'Core Domain Tools', 'Project Execution', 'SQL / Data Literacy', 'Technical Communication'];
  const existingNames = new Set(profile.currentSkills.map((s) => s.name.toLowerCase()));

  return skills.map((skill, idx) => {
    const has = existingNames.has(skill.toLowerCase());
    return {
      skill,
      status: has ? 'existing' : 'missing',
      priority: idx < 2 ? 'High' : idx < 4 ? 'Medium' : 'Low',
      recommendedResource: `${skill} Official Guided Track`,
      proofProject: `${targetCareer} ${skill} Mini-Build`,
      estimatedHours: has ? 0 : 14,
    };
  });
}

export function buildFallbackProject(params: {
  targetCareer: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  focusObjective: string;
}): ProjectItem {
  return {
    id: `proj-fb-${Date.now()}`,
    title: `${params.targetCareer} Starter Blueprint${params.focusObjective ? `: ${params.focusObjective}` : ''}`,
    summary: `A scoped ${params.difficulty.toLowerCase()} project designed to demonstrate practical ${params.targetCareer} skills.`,
    difficulty: params.difficulty,
    targetCareer: params.targetCareer,
    techStack: ['Core Language', 'Git & GitHub', 'Documentation'],
    learningObjectives: [
      `Practice structured problem solving for ${params.targetCareer}`,
      'Deliver a clean, demonstrable portfolio artifact',
    ],
    implementationSteps: [
      'Define the target user problem in 3 clear sentences',
      'Build the smallest working core feature first',
      'Add input validation, clean layout, and edge-case checks',
      'Write a clear README explaining what you built and learned',
    ],
    status: 'Planned',
    aiGenerated: false,
  };
}

export function buildFallbackOpportunityMatches(
  profile: StudentProfile,
  opportunities: OpportunityItem[]
): Record<string, { score: number; reason: string }> {
  const skillsLower = profile.currentSkills.map((s) => s.name.toLowerCase());
  const out: Record<string, { score: number; reason: string }> = {};
  for (const opp of opportunities) {
    const overlap = opp.requiredSkills.filter((req) =>
      skillsLower.some((s) => req.toLowerCase().includes(s) || s.includes(req.toLowerCase()))
    );
    const base = opp.level === 'Beginner' ? 78 : opp.level === 'Intermediate' ? 70 : 62;
    const score = Math.min(95, base + overlap.length * 6);
    out[opp.id] = {
      score,
      reason:
        overlap.length > 0
          ? `Matches your existing ${overlap.join(', ')} background and ${profile.educationStage} stage.`
          : `Good stretch ${opp.category.toLowerCase()} aligned with your ${profile.targetCareer} direction.`,
    };
  }
  return out;
}

export function buildFallbackMentorReply(profile: StudentProfile, message: string) {
  const nextMilestone = profile.roadmap.find((m) => !m.completed);
  const topGap = profile.skillGaps.find((g) => g.status !== 'existing');
  return {
    reply: `Based on your ${profile.educationStage} profile and ${profile.targetCareer} direction, focus on steady weekly momentum rather than trying to learn everything at once. Regarding "${message.slice(0, 80)}", your highest leverage right now is pairing one concrete skill (${topGap?.skill || 'foundational practice'}) with a small tangible output.`,
    nextBestAction: nextMilestone
      ? `Work 45 minutes on "${nextMilestone.title}" in your Career Roadmap.`
      : 'Explore a starter project in Project Studio.',
  };
}

export function buildFallbackInterviewEvaluation(params: {
  targetRole: string;
  interviewType: 'Technical' | 'Behavioral' | 'System & Case';
  question: string;
  answer: string;
}): Omit<MockInterviewRecord, 'id' | 'createdAt'> {
  const wordCount = params.answer.trim().split(/\s+/).length;
  const score = Math.min(88, Math.max(58, 55 + Math.floor(wordCount / 4)));
  return {
    targetRole: params.targetRole,
    interviewType: params.interviewType,
    question: params.question,
    answer: params.answer,
    score,
    strengths: [
      'Addressed the core prompt directly',
      wordCount >= 35 ? 'Provided clear supporting detail' : 'Concise initial framing',
    ],
    improvements: [
      'Include a specific measurable outcome or metric',
      'Explicitly explain one trade-off or decision you made',
    ],
    modelGuidance:
      'Structure your answer in 3 parts: brief context (1 sentence), concrete actions you took (2-3 sentences), and measurable result or lesson learned (1 sentence).',
  };
}

export function buildFallbackIdentityEnhance(profile: StudentProfile) {
  const topSkills = profile.currentSkills.slice(0, 3).map((s) => s.name).join(', ') || 'foundational problem solving';
  return {
    headline: `${profile.educationStage} | Exploring ${profile.targetCareer} · ${profile.streamOrMajor}`,
    bio: `${profile.educationStage} student building practical experience toward ${profile.targetCareer} with focus on ${topSkills}.`,
    elevatorPitch: `Hi, I am ${profile.name}, a ${profile.educationStage} learner focused on ${profile.targetCareer}. I am developing hands-on capability in ${topSkills} through structured projects and continuous iteration.`,
    portfolioHeadline: `Applied ${profile.targetCareer} projects, learning milestones, and verified skill proofs.`,
    projectSummaries: profile.projects.slice(0, 3).map((proj) => ({
      projectId: proj.id,
      title: proj.title,
      bulletSummary: `Built ${proj.title} (${proj.difficulty}) using ${proj.techStack.slice(0, 3).join(', ') || 'core tools'} to solve a real-world ${profile.targetCareer} workflow.`,
    })),
  };
}

