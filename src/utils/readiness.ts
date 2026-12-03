import type { ReadinessBreakdown, StudentProfile } from '../types/career';

export function computeReadiness(profile: StudentProfile): ReadinessBreakdown {
  // 1. Skills Pillar (35%)
  const totalGaps = Math.max(profile.skillGaps.length, 1);
  const existingGaps = profile.skillGaps.filter((g) => g.status === 'existing').length;
  const inProgressGaps = profile.skillGaps.filter((g) => g.status === 'in_progress').length;
  const verifiedSkillsCount = profile.currentSkills.filter((s) => s.verifiedByProject).length;
  const rawSkillPct =
    ((existingGaps + inProgressGaps * 0.45) / totalGaps) * 75 +
    Math.min(25, verifiedSkillsCount * 8 + profile.currentSkills.length * 3);
  const skillsScore = Math.min(100, Math.round(rawSkillPct));

  // 2. Projects Pillar (30%)
  const completedProjects = profile.projects.filter((p) => p.status === 'Completed').length;
  const inProgressProjects = profile.projects.filter((p) => p.status === 'In Progress').length;
  const projectsScore = Math.min(100, Math.round(completedProjects * 34 + inProgressProjects * 16));

  // 3. Roadmap & Learning Pillar (20%)
  const totalMilestones = Math.max(profile.roadmap.length, 1);
  const completedMilestones = profile.roadmap.filter((m) => m.completed).length;
  const totalTasks = Math.max(profile.learningTasks.length, 1);
  const completedTasks = profile.learningTasks.filter((t) => t.completed).length;
  const roadmapScore = Math.min(
    100,
    Math.round((completedMilestones / totalMilestones) * 70 + (completedTasks / totalTasks) * 30)
  );

  // 4. Identity & Interview Readiness Pillar (15%)
  const totalChecks = Math.max(profile.professionalIdentity.checklist.length, 1);
  const completedChecks = profile.professionalIdentity.checklist.filter((c) => c.completed).length;
  const avgInterviewScore =
    profile.interviewHistory.length > 0
      ? profile.interviewHistory.reduce((acc, item) => acc + item.score, 0) / profile.interviewHistory.length
      : 0;
  const identityScore = Math.min(
    100,
    Math.round(
      (completedChecks / totalChecks) * 55 +
        (profile.professionalIdentity.githubUsername ? 10 : 0) +
        (profile.interviewHistory.length > 0 ? Math.min(35, avgInterviewScore * 0.35) : 0)
    )
  );

  const overallScore = Math.round(
    skillsScore * 0.35 + projectsScore * 0.3 + roadmapScore * 0.2 + identityScore * 0.15
  );

  const tierLabel: ReadinessBreakdown['tierLabel'] =
    overallScore >= 80
      ? 'Job Ready'
      : overallScore >= 60
        ? 'Internship Competitive'
        : overallScore >= 35
          ? 'Building Momentum'
          : 'Exploring Foundations';

  const topMissingSkill = profile.skillGaps.find((g) => g.status === 'missing');
  const nextMilestone = profile.roadmap.find((m) => !m.completed);
  const nextProject = profile.projects.find((p) => p.status !== 'Completed');
  const nextChecklist = profile.professionalIdentity.checklist.find((c) => !c.completed);

  return {
    overallScore,
    tierLabel,
    pillars: [
      {
        id: 'skills',
        label: 'Core Skill Coverage',
        weight: 35,
        score: skillsScore,
        explanation: `${existingGaps} of ${profile.skillGaps.length} target skills covered, ${verifiedSkillsCount} project-verified.`,
        nextAction: topMissingSkill
          ? `Close high-priority gap: ${topMissingSkill.skill}`
          : 'All current roadmap skills covered — deepen advanced depth.',
      },
      {
        id: 'projects',
        label: 'Practical Proof Projects',
        weight: 30,
        score: projectsScore,
        explanation: `${completedProjects} completed and ${inProgressProjects} in-progress portfolio builds.`,
        nextAction: nextProject
          ? `Advance "${nextProject.title}" to Completed`
          : 'Generate a stretch capstone in Project Studio.',
      },
      {
        id: 'roadmap',
        label: 'Roadmap & Weekly Rhythm',
        weight: 20,
        score: roadmapScore,
        explanation: `${completedMilestones}/${profile.roadmap.length} milestones and ${completedTasks}/${profile.learningTasks.length} study tasks done.`,
        nextAction: nextMilestone
          ? `Complete milestone: ${nextMilestone.title}`
          : 'Regenerate an advanced-stage roadmap.',
      },
      {
        id: 'identity',
        label: 'Identity & Interview Polish',
        weight: 15,
        score: identityScore,
        explanation: `${completedChecks}/${profile.professionalIdentity.checklist.length} profile checks · ${profile.interviewHistory.length} mock interviews logged.`,
        nextAction:
          profile.interviewHistory.length === 0
            ? 'Complete your first AI Mock Interview session'
            : nextChecklist
              ? nextChecklist.label
              : 'Practice a System & Case mock interview.',
      },
    ],
  };
}
