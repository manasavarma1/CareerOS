import React, { useState } from 'react';
import { ExternalLink, Loader2, Sparkles } from 'lucide-react';
import { careerApi } from '../services/api';
import type { ProjectItem, StudentProfile } from '../types/career';

interface ProjectStudioScreenProps {
  profile: StudentProfile;
  onUpdateProfile: (profile: StudentProfile) => void;
}

export const ProjectStudioScreen: React.FC<ProjectStudioScreenProps> = ({
  profile,
  onUpdateProfile,
}) => {
  const [targetCareer, setTargetCareer] = useState(profile.targetCareer);
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [focusObjective, setFocusObjective] = useState('');
  const [viewMode, setViewMode] = useState<'studio' | 'showcase'>('studio');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await careerApi.generateProject({
        profileId: profile.id,
        targetCareer: targetCareer.trim() || profile.targetCareer,
        difficulty,
        focusObjective: focusObjective.trim(),
      });
      onUpdateProfile(res.profile);
      setFocusObjective('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate project right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (projectId: string, status: ProjectItem['status']) => {
    const updatedProjects = profile.projects.map((p) =>
      p.id === projectId ? { ...p, status } : p
    );
    const updatedProfile = { ...profile, projects: updatedProjects };
    onUpdateProfile(updatedProfile);
    try {
      const saved = await careerApi.saveProfile(updatedProfile);
      onUpdateProfile(saved.profile);
    } catch {
      // optimistic UI preserved
    }
  };

  const completedProjects = profile.projects.filter((p) => p.status === 'Completed');

  return (
    <div className="space-y-6">
      {/* AI Project Generator Card */}
      <div className="rounded-xl bg-[#0F1629] border border-slate-800/90 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-50">
              AI Project Studio & Portfolio Showcase
            </h2>
            <p className="text-sm text-slate-400">
              Generate tailored projects that close your skill gaps, track implementation steps,
              and showcase finished builds.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#080D1A] border border-slate-800 self-start">
            <button
              type="button"
              onClick={() => setViewMode('studio')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                viewMode === 'studio' ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              Build Studio ({profile.projects.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('showcase')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                viewMode === 'showcase' ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              Portfolio Showcase ({completedProjects.length})
            </button>
          </div>
        </div>

        <form onSubmit={handleGenerate} className="grid sm:grid-cols-12 gap-3 items-end pt-2 border-t border-slate-800/80">
          <div className="sm:col-span-4">
            <label htmlFor="pg-career" className="block text-xs font-medium text-slate-300 mb-1">
              Target Career
            </label>
            <input
              id="pg-career"
              type="text"
              value={targetCareer}
              onChange={(e) => setTargetCareer(e.target.value)}
              className="w-full rounded-lg bg-[#131C33] border border-slate-700/80 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="pg-diff" className="block text-xs font-medium text-slate-300 mb-1">
              Difficulty
            </label>
            <select
              id="pg-diff"
              value={difficulty}
              onChange={(e) =>
                setDifficulty(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')
              }
              className="w-full rounded-lg bg-[#131C33] border border-slate-700/80 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="pg-obj" className="block text-xs font-medium text-slate-300 mb-1">
              Focus Skill / Theme (optional)
            </label>
            <input
              id="pg-obj"
              type="text"
              value={focusObjective}
              onChange={(e) => setFocusObjective(e.target.value)}
              placeholder="e.g., Practice React state + REST APIs"
              className="w-full rounded-lg bg-[#131C33] border border-slate-700/80 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium whitespace-nowrap disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{loading ? 'Generating...' : 'Generate Idea'}</span>
            </button>
          </div>
        </form>

        {error && (
          <div className="p-3.5 rounded-lg bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200">
            {error}
          </div>
        )}
      </div>

      {/* Studio List or Portfolio Showcase */}
      {viewMode === 'studio' ? (
        <div className="grid lg:grid-cols-2 gap-6">
          {profile.projects.map((proj) => (
            <div
              key={proj.id}
              className="rounded-xl bg-[#0F1629] border border-slate-800/90 p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-slate-400">
                    {proj.difficulty} · {proj.targetCareer}
                    {proj.aiGenerated ? ' · AI Scoped' : ''}
                  </p>
                  <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#080D1A] border border-slate-800">
                    {(['Planned', 'In Progress', 'Completed'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleStatusChange(proj.id, st)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                          proj.status === st
                            ? st === 'Completed'
                              ? 'bg-emerald-600 text-white'
                              : st === 'In Progress'
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-700 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-50">{proj.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">{proj.summary}</p>
                </div>

                <div className="text-xs">
                  <span className="text-slate-500">Suggested Stack: </span>
                  <span className="text-indigo-300 font-medium">{proj.techStack.join(' · ')}</span>
                </div>

                {proj.learningObjectives.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-slate-300 mb-1">Learning Objectives</p>
                    <ul className="space-y-1 text-xs text-slate-400">
                      {proj.learningObjectives.map((obj, idx) => (
                        <li key={idx}>• {obj}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <p className="text-xs font-semibold text-slate-300 mb-1.5">Implementation Steps</p>
                  <ol className="space-y-1.5 text-xs text-slate-300">
                    {proj.implementationSteps.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-mono-num text-indigo-400">0{idx + 1}.</span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>

              {proj.repoUrl && (
                <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="text-slate-400 truncate">{proj.repoUrl}</span>
                  <a
                    href={proj.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-indigo-300 hover:text-indigo-200 shrink-0"
                  >
                    <span>Repository</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {completedProjects.length === 0 ? (
            <div className="rounded-xl bg-[#0F1629] border border-slate-800/90 p-10 text-center space-y-3">
              <p className="text-sm text-slate-300">
                No projects marked Completed yet. Switch any project in Build Studio to Completed
                to publish it to your showcase.
              </p>
              <button
                type="button"
                onClick={() => setViewMode('studio')}
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-medium"
              >
                Return to Build Studio
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {completedProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="rounded-xl bg-[#0F1629] border border-emerald-500/30 p-6 space-y-3"
                >
                  <p className="text-xs text-emerald-300 font-medium">
                    Completed Portfolio Project · {proj.difficulty}
                  </p>
                  <h3 className="font-display text-xl font-bold text-slate-50">{proj.title}</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">{proj.summary}</p>
                  {proj.showcaseHighlights && (
                    <p className="text-xs text-slate-200 pt-2 border-t border-slate-800/80">
                      Outcome: {proj.showcaseHighlights}
                    </p>
                  )}
                  <p className="text-xs text-indigo-300">{proj.techStack.join(' · ')}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
