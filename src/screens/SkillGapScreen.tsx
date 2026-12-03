import React, { useState } from 'react';
import { ArrowUpRight, Loader2, Sparkles } from 'lucide-react';
import { careerApi } from '../services/api';
import type { ScreenId, SkillGapEntry, StudentProfile } from '../types/career';

interface SkillGapScreenProps {
  profile: StudentProfile;
  onUpdateProfile: (profile: StudentProfile) => void;
  onNavigate: (screen: ScreenId) => void;
}

export const SkillGapScreen: React.FC<SkillGapScreenProps> = ({
  profile,
  onUpdateProfile,
  onNavigate,
}) => {
  const [targetCareer, setTargetCareer] = useState(profile.targetCareer);
  const [statusFilter, setStatusFilter] = useState<'all' | 'missing' | 'in_progress' | 'existing'>('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const existingCount = profile.skillGaps.filter((g) => g.status === 'existing').length;
  const missingCount = profile.skillGaps.filter((g) => g.status === 'missing').length;
  const inProgressCount = profile.skillGaps.filter((g) => g.status === 'in_progress').length;
  const totalHoursRemaining = profile.skillGaps
    .filter((g) => g.status !== 'existing')
    .reduce((acc, g) => acc + g.estimatedHours, 0);

  const filteredGaps =
    statusFilter === 'all'
      ? profile.skillGaps
      : profile.skillGaps.filter((g) => g.status === statusFilter);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetCareer.trim()) return;
    setError(null);
    setLoading(true);
    try {
      const res = await careerApi.analyzeSkillGap(profile.id, targetCareer.trim());
      onUpdateProfile(res.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to run Skill Gap analysis.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateGapStatus = async (skillName: string, nextStatus: SkillGapEntry['status']) => {
    const updatedGaps = profile.skillGaps.map((g) =>
      g.skill === skillName ? { ...g, status: nextStatus } : g
    );
    const hasSkill = profile.currentSkills.some(
      (s) => s.name.toLowerCase() === skillName.toLowerCase()
    );
    const updatedSkills =
      nextStatus === 'existing' && !hasSkill
        ? [...profile.currentSkills, { name: skillName, level: 'Intermediate' as const, verifiedByProject: false }]
        : profile.currentSkills;

    const updatedProfile: StudentProfile = {
      ...profile,
      skillGaps: updatedGaps,
      currentSkills: updatedSkills,
    };
    onUpdateProfile(updatedProfile);
    try {
      const saved = await careerApi.saveProfile(updatedProfile);
      onUpdateProfile(saved.profile);
    } catch {
      // optimistic state preserved
    }
  };

  return (
    <div className="space-y-6">
      {/* Analyzer Header */}
      <div className="rounded-xl bg-[#0F1629] border border-slate-800/90 p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-50">
              Intelligent Skill Gap Analyzer
            </h2>
            <p className="text-sm text-slate-400">
              Compare your existing skills against {profile.targetCareer} requirements, prioritized
              by impact.
            </p>
          </div>
          <div className="flex items-center gap-5 text-xs">
            <div>
              <span className="text-slate-400">Existing: </span>
              <strong className="font-mono-num text-emerald-300">{existingCount}</strong>
            </div>
            <div>
              <span className="text-slate-400">In Progress: </span>
              <strong className="font-mono-num text-amber-300">{inProgressCount}</strong>
            </div>
            <div>
              <span className="text-slate-400">Missing: </span>
              <strong className="font-mono-num text-rose-300">{missingCount}</strong>
            </div>
            <div>
              <span className="text-slate-400">Est. Study: </span>
              <strong className="font-mono-num text-indigo-300">{totalHoursRemaining} hrs</strong>
            </div>
          </div>
        </div>

        <form onSubmit={handleAnalyze} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={targetCareer}
            onChange={(e) => setTargetCareer(e.target.value)}
            placeholder="Target role to benchmark against..."
            className="flex-1 rounded-lg bg-[#131C33] border border-slate-700/80 px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>{loading ? 'Analyzing Gaps...' : 'Re-Analyze Against Role'}</span>
          </button>
        </form>

        {error && (
          <div className="p-3.5 rounded-lg bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200">
            {error}
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0F1629] border border-slate-800">
          {(['all', 'missing', 'in_progress', 'existing'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === status
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              {status === 'all'
                ? 'All Skills'
                : status === 'in_progress'
                  ? 'In Progress'
                  : status === 'existing'
                    ? 'Existing'
                    : 'Missing Gaps'}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => onNavigate('projects')}
          className="text-xs font-medium text-indigo-300 hover:text-indigo-200 inline-flex items-center gap-1"
        >
          <span>Build a Proof Project in Studio</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Skill Gap Comparison Table / Grid */}
      <div className="rounded-xl bg-[#0F1629] border border-slate-800/90 divide-y divide-slate-800/80">
        {filteredGaps.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            No skills match this filter. Switch filter or re-analyze for your target role.
          </div>
        ) : (
          filteredGaps.map((gap) => (
            <div
              key={gap.skill}
              className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#131C33]/60 transition-colors"
            >
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`font-medium ${
                      gap.priority === 'High'
                        ? 'text-rose-300'
                        : gap.priority === 'Medium'
                          ? 'text-amber-300'
                          : 'text-slate-400'
                    }`}
                  >
                    {gap.priority} Priority
                  </span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="font-mono-num text-slate-400">{gap.estimatedHours} hrs est.</span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span
                    className={
                      gap.status === 'existing'
                        ? 'text-emerald-300 font-medium'
                        : gap.status === 'in_progress'
                          ? 'text-amber-300 font-medium'
                          : 'text-rose-300 font-medium'
                    }
                  >
                    {gap.status === 'existing'
                      ? 'Acquired'
                      : gap.status === 'in_progress'
                        ? 'In Progress'
                        : 'Missing'}
                  </span>
                </div>

                <h3 className="font-display text-lg font-semibold text-slate-50">{gap.skill}</h3>
                <p className="text-xs text-slate-300">
                  <span className="text-slate-500">Recommended Resource: </span>
                  {gap.recommendedResource}
                </p>
                <p className="text-xs text-indigo-300">
                  <span className="text-slate-500">Proof Project: </span>
                  {gap.proofProject}
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#080D1A] border border-slate-800 shrink-0 self-start lg:self-center">
                {(['missing', 'in_progress', 'existing'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleUpdateGapStatus(gap.skill, st)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      gap.status === st
                        ? st === 'existing'
                          ? 'bg-emerald-600 text-white'
                          : st === 'in_progress'
                            ? 'bg-amber-600 text-white'
                            : 'bg-rose-600 text-white'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {st === 'missing' ? 'Missing' : st === 'in_progress' ? 'Learning' : 'Acquired'}
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
