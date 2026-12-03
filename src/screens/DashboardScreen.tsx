import React from 'react';
import { ArrowRight, BookOpen, Briefcase, Compass, FolderGit2, GitBranch, MessageSquare, Target } from 'lucide-react';
import { ReadinessRing } from '../components/Charts';
import type { OpportunityItem, ScreenId, StudentProfile } from '../types/career';
import { computeReadiness } from '../utils/readiness';

interface DashboardScreenProps {
  profile: StudentProfile;
  opportunities: OpportunityItem[];
  onNavigate: (screen: ScreenId) => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  profile,
  opportunities,
  onNavigate,
}) => {
  const readiness = computeReadiness(profile);
  const completedMilestones = profile.roadmap.filter((m) => m.completed).length;
  const nextMilestone = profile.roadmap.find((m) => !m.completed);
  const topMissingSkill = profile.skillGaps.find((g) => g.status !== 'existing');
  const completedProjects = profile.projects.filter((p) => p.status === 'Completed').length;
  const pendingTasks = profile.learningTasks.filter((t) => !t.completed).slice(0, 3);
  const topOpportunities = opportunities.slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Top Career Twin + Readiness Split */}
      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 rounded-xl bg-[#0F1629] border border-slate-800/90 p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-indigo-300">
                AI Career Twin · {profile.careerTwin.archetype}
              </p>
              <h2 className="font-display text-2xl font-bold text-slate-50">
                Welcome back, {profile.name.split(' ')[0]}
              </h2>
              <p className="text-xs text-slate-400">
                {profile.educationStage} · {profile.streamOrMajor} · Target: {profile.targetCareer}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('discovery')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#131C33] hover:bg-[#192340] border border-slate-700/80 text-slate-200 whitespace-nowrap shrink-0"
            >
              <Compass className="w-3.5 h-3.5 text-indigo-400" />
              <span>Explore Paths</span>
            </button>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">{profile.careerTwin.summary}</p>

          <div className="grid sm:grid-cols-3 gap-4 pt-4 border-t border-slate-800/80">
            <div>
              <p className="text-xs text-slate-400">Learning Style</p>
              <p className="mt-1 text-xs font-medium text-slate-200">{profile.careerTwin.learningStyle}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Core Strengths</p>
              <p className="mt-1 text-xs font-medium text-slate-200">
                {profile.careerTwin.coreStrengths.join(' · ')}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Weekly Capacity</p>
              <p className="mt-1 font-mono-num text-xs font-medium text-slate-200">
                {profile.careerTwin.weeklyHoursAvailable} hrs / week
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-xl bg-[#0F1629] border border-slate-800/90 p-6 flex flex-col items-center justify-between text-center gap-4">
          <div className="w-full flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Career Readiness</span>
            <span className="text-xs font-medium text-indigo-300">{readiness.tierLabel}</span>
          </div>
          <ReadinessRing score={readiness.overallScore} label="Ready Score" />
          <button
            type="button"
            onClick={() => onNavigate('readiness')}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
          >
            <span>Inspect Readiness Breakdown</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Key Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('roadmap')}
          className="text-left p-4 rounded-xl bg-[#0F1629] hover:bg-[#131C33] border border-slate-800/90 transition-colors"
        >
          <p className="text-xs text-slate-400">Roadmap Milestones</p>
          <p className="mt-1 font-mono-num text-2xl font-semibold text-slate-50">
            {completedMilestones}/{profile.roadmap.length}
          </p>
          <p className="mt-1 text-xs text-indigo-300">Open roadmap →</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('skill-gap')}
          className="text-left p-4 rounded-xl bg-[#0F1629] hover:bg-[#131C33] border border-slate-800/90 transition-colors"
        >
          <p className="text-xs text-slate-400">Active Skill Gaps</p>
          <p className="mt-1 font-mono-num text-2xl font-semibold text-slate-50">
            {profile.skillGaps.filter((g) => g.status !== 'existing').length}
          </p>
          <p className="mt-1 text-xs text-indigo-300">Review gaps →</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('projects')}
          className="text-left p-4 rounded-xl bg-[#0F1629] hover:bg-[#131C33] border border-slate-800/90 transition-colors"
        >
          <p className="text-xs text-slate-400">Portfolio Projects</p>
          <p className="mt-1 font-mono-num text-2xl font-semibold text-slate-50">
            {completedProjects} <span className="text-sm font-normal text-slate-400">/ {profile.projects.length}</span>
          </p>
          <p className="mt-1 text-xs text-indigo-300">Open studio →</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('interview')}
          className="text-left p-4 rounded-xl bg-[#0F1629] hover:bg-[#131C33] border border-slate-800/90 transition-colors"
        >
          <p className="text-xs text-slate-400">Mock Interviews</p>
          <p className="mt-1 font-mono-num text-2xl font-semibold text-slate-50">
            {profile.interviewHistory.length}
          </p>
          <p className="mt-1 text-xs text-indigo-300">Practice interview →</p>
        </button>
      </div>

      {/* Next Best Actions + Study Tasks + Matched Opportunities */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl bg-[#0F1629] border border-slate-800/90 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-slate-100">
              Recommended Next Best Actions
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('mentor')}
              className="text-xs font-medium text-indigo-300 hover:text-indigo-200 inline-flex items-center gap-1"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Ask AI Mentor</span>
            </button>
          </div>

          <div className="divide-y divide-slate-800/80">
            {nextMilestone && (
              <div className="py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-indigo-300">Roadmap Milestone · {nextMilestone.stage}</p>
                  <p className="text-sm font-medium text-slate-100 truncate">{nextMilestone.title}</p>
                  <p className="text-xs text-slate-400 truncate">{nextMilestone.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('roadmap')}
                  className="px-3 py-1.5 rounded-lg bg-[#131C33] hover:bg-[#192340] border border-slate-700/80 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0"
                >
                  <GitBranch className="w-3.5 h-3.5 inline mr-1.5 text-indigo-400" />
                  Continue
                </button>
              </div>
            )}

            {topMissingSkill && (
              <div className="py-3.5 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs text-amber-300">
                    Skill Gap · {topMissingSkill.priority} Priority
                  </p>
                  <p className="text-sm font-medium text-slate-100 truncate">
                    Learn {topMissingSkill.skill}
                  </p>
                  <p className="text-xs text-slate-400 truncate">
                    Proof project: {topMissingSkill.proofProject}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('skill-gap')}
                  className="px-3 py-1.5 rounded-lg bg-[#131C33] hover:bg-[#192340] border border-slate-700/80 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0"
                >
                  <Target className="w-3.5 h-3.5 inline mr-1.5 text-amber-400" />
                  Inspect
                </button>
              </div>
            )}

            <div className="py-3.5 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs text-violet-300">Portfolio Proof</p>
                <p className="text-sm font-medium text-slate-100 truncate">
                  Generate or ship a {profile.targetCareer} build
                </p>
                <p className="text-xs text-slate-400 truncate">
                  Completed projects directly boost your Readiness Engine score.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className="px-3 py-1.5 rounded-lg bg-[#131C33] hover:bg-[#192340] border border-slate-700/80 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0"
              >
                <FolderGit2 className="w-3.5 h-3.5 inline mr-1.5 text-violet-400" />
                Project Studio
              </button>
            </div>
          </div>
        </div>

        {/* Weekly Study Queue + Sample Opportunities */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-xl bg-[#0F1629] border border-slate-800/90 p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-100">
                Up Next in Learning Hub
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('learning')}
                className="text-xs font-medium text-indigo-300 hover:text-indigo-200 inline-flex items-center gap-1"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>All Tasks</span>
              </button>
            </div>
            {pendingTasks.length === 0 ? (
              <p className="text-xs text-slate-400">All scheduled learning tasks completed.</p>
            ) : (
              <div className="divide-y divide-slate-800/80">
                {pendingTasks.map((task) => (
                  <div key={task.id} className="py-2.5">
                    <p className="text-sm text-slate-200 font-medium">{task.title}</p>
                    <p className="text-xs text-slate-400">
                      {task.cadence} · {task.durationMinutes} min · {task.skillTarget}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl bg-[#0F1629] border border-slate-800/90 p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-100">
                Sample Matched Opportunities
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('opportunities')}
                className="text-xs font-medium text-indigo-300 hover:text-indigo-200 inline-flex items-center gap-1"
              >
                <Briefcase className="w-3.5 h-3.5" />
                <span>View Hub</span>
              </button>
            </div>
            <div className="divide-y divide-slate-800/80">
              {topOpportunities.map((opp) => {
                const match = profile.opportunityMatches[opp.id];
                return (
                  <div key={opp.id} className="py-2.5">
                    <p className="text-sm font-medium text-slate-100">{opp.title}</p>
                    <p className="text-xs text-slate-400">
                      {opp.category} · {opp.level} · Deadline {opp.deadline} · {opp.sourceLabel}
                      {match ? ` · ${match.score}% Match` : ''}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
