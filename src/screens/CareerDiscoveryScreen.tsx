import React, { useState } from 'react';
import { CheckCircle2, Compass, Layers, Loader2, RefreshCw, Search, Sparkles } from 'lucide-react';
import { careerApi } from '../services/api';
import type { CareerRecommendation, ScreenId, StudentProfile } from '../types/career';

interface CareerDiscoveryScreenProps {
  profile: StudentProfile;
  onUpdateProfile: (profile: StudentProfile) => void;
  onNavigate: (screen: ScreenId) => void;
}

export const CareerDiscoveryScreen: React.FC<CareerDiscoveryScreenProps> = ({
  profile,
  onUpdateProfile,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [switchingTarget, setSwitchingTarget] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedCareer, setSelectedCareer] = useState<CareerRecommendation | null>(
    profile.recommendedCareers[0] ?? null
  );

  const runDiscovery = async () => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      const res = await careerApi.discoverCareers(profile.id, query.trim());
      onUpdateProfile(res.profile);
      setNotice(res.notice || null);
      if (res.recommendations.length > 0) {
        setSelectedCareer(res.recommendations[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to discover new careers right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleDiscover = async (e: React.FormEvent) => {
    e.preventDefault();
    await runDiscovery();
  };

  const handleSetTargetCareer = async (careerTitle: string) => {
    setError(null);
    setSwitchingTarget(true);
    try {
      const updated = { ...profile, targetCareer: careerTitle };
      const saved = await careerApi.saveProfile(updated);
      onUpdateProfile(saved.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update target career.');
    } finally {
      setSwitchingTarget(false);
    }
  };

  const handleCommitAndBuildRoadmap = async (careerTitle: string) => {
    setError(null);
    setSwitchingTarget(true);
    try {
      const [rmRes, gapRes] = await Promise.all([
        careerApi.regenerateRoadmap(profile.id, careerTitle),
        careerApi.analyzeSkillGap(profile.id, careerTitle),
      ]);
      const merged: StudentProfile = {
        ...rmRes.profile,
        targetCareer: careerTitle,
        skillGaps: gapRes.skillGaps,
      };
      const saved = await careerApi.saveProfile(merged);
      onUpdateProfile(saved.profile);
      onNavigate('roadmap');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not rebuild roadmap for this career.');
    } finally {
      setSwitchingTarget(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* AI Career Discovery Prompt Bar */}
      <div className="rounded-xl bg-[#0F1629] border border-slate-800/90 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-50">
              Career Discovery & Path Simulator
            </h2>
            <p className="text-sm text-slate-400">
              Explore AI-matched paths tailored to your Career Twin, or ask for alternatives across
              domains.
            </p>
          </div>
          <span className="text-xs text-slate-400 whitespace-nowrap">
            Active Target: <strong className="text-indigo-300">{profile.targetCareer}</strong>
          </span>
        </div>

        <form onSubmit={handleDiscover} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Explore careers (e.g., 'careers combining design and AI', 'Class 11 PCM vs Commerce paths')"
              className="w-full rounded-lg bg-[#131C33] border border-slate-700/80 pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{loading ? 'Discovering...' : 'Discover Paths with AI'}</span>
          </button>
        </form>

        {notice && (
          <div className="mt-4 p-3.5 rounded-lg bg-amber-950/40 border border-amber-500/40 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span>{notice}</span>
            <button
              type="button"
              disabled={loading}
              onClick={runDiscovery}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-medium text-amber-100 whitespace-nowrap self-start sm:self-auto"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry with Live AI</span>
            </button>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3.5 rounded-lg bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span>{error}</span>
            <button
              type="button"
              disabled={loading}
              onClick={runDiscovery}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-xs font-medium text-rose-100 whitespace-nowrap self-start sm:self-auto"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}
      </div>

      {/* Discovery Cards + Simulator Split */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left List of Recommended Careers */}
        <div className="lg:col-span-5 space-y-3">
          {profile.recommendedCareers.map((career) => {
            const isSelected = selectedCareer?.id === career.id || selectedCareer?.title === career.title;
            const isTarget = profile.targetCareer.toLowerCase() === career.title.toLowerCase();
            return (
              <button
                key={career.id || career.title}
                type="button"
                onClick={() => setSelectedCareer(career)}
                className={`w-full text-left p-5 rounded-xl border transition-colors ${
                  isSelected
                    ? 'bg-[#151F38] border-indigo-500/70'
                    : 'bg-[#0F1629] border-slate-800/90 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-400">
                      {career.domain} · {career.avgTimelineMonths} mo ramp
                    </p>
                    <h3 className="mt-1 font-display text-lg font-semibold text-slate-100">
                      {career.title}
                    </h3>
                  </div>
                  <span className="font-mono-num text-sm font-semibold text-indigo-300 whitespace-nowrap shrink-0">
                    {career.matchPercentage}% Match
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-300 leading-relaxed">{career.whyItFits}</p>
                <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="text-slate-400 truncate">{career.keySkills.slice(0, 3).join(' · ')}</span>
                  {isTarget && (
                    <span className="text-emerald-300 font-medium inline-flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Current Target
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Interactive Career Simulator */}
        <div className="lg:col-span-7 rounded-xl bg-[#0F1629] border border-slate-800/90 p-6 space-y-6">
          {!selectedCareer ? (
            <div className="py-12 text-center text-sm text-slate-400">
              Select a recommended career path to launch the interactive Career Simulator.
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-800/80 pb-5">
                <div>
                  <p className="text-xs font-medium text-indigo-300">
                    Career Simulator · {selectedCareer.domain}
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-bold text-slate-50">
                    {selectedCareer.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">{selectedCareer.growthOutlook}</p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={switchingTarget}
                    onClick={() => handleSetTargetCareer(selectedCareer.title)}
                    className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[#131C33] hover:bg-[#192340] border border-slate-700 text-slate-200 whitespace-nowrap"
                  >
                    Set as Target
                  </button>
                  <button
                    type="button"
                    disabled={switchingTarget}
                    onClick={() => handleCommitAndBuildRoadmap(selectedCareer.title)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white whitespace-nowrap disabled:opacity-60"
                  >
                    {switchingTarget ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Compass className="w-3.5 h-3.5" />
                    )}
                    <span>Switch & Build AI Roadmap</span>
                  </button>
                </div>
              </div>

              {/* Why It Fits */}
              <div>
                <h4 className="text-xs font-semibold text-slate-300 mb-1.5">
                  Why This Fits Your Career Twin
                </h4>
                <p className="text-sm text-slate-200 leading-relaxed">{selectedCareer.whyItFits}</p>
              </div>

              {/* Required Core Skills + Entry Roles */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-[#131C33] border border-slate-800">
                  <p className="text-xs font-medium text-slate-400 mb-1.5">Required Skills</p>
                  <p className="text-sm text-slate-100 leading-relaxed">
                    {selectedCareer.keySkills.join(' · ')}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-[#131C33] border border-slate-800">
                  <p className="text-xs font-medium text-slate-400 mb-1.5">
                    {selectedCareer.recommendedStreams && selectedCareer.recommendedStreams.length > 0
                      ? 'Recommended Streams & Entry Roles'
                      : 'Entry-Level Stepping Stones'}
                  </p>
                  <p className="text-sm text-slate-100 leading-relaxed">
                    {[
                      ...(selectedCareer.recommendedStreams ?? []),
                      ...selectedCareer.entryRoles,
                    ].join(' · ')}
                  </p>
                </div>
              </div>

              {/* Recommended Courses & Starter Projects when available */}
              {((selectedCareer.recommendedCourses && selectedCareer.recommendedCourses.length > 0) ||
                (selectedCareer.starterProjects && selectedCareer.starterProjects.length > 0)) && (
                <div className="grid sm:grid-cols-2 gap-4">
                  {selectedCareer.recommendedCourses && selectedCareer.recommendedCourses.length > 0 && (
                    <div className="p-4 rounded-lg bg-[#131C33] border border-slate-800 space-y-2">
                      <p className="text-xs font-medium text-indigo-300">Recommended Courses</p>
                      <ul className="space-y-1.5 text-xs text-slate-200">
                        {selectedCareer.recommendedCourses.map((c, idx) => (
                          <li key={idx}>
                            <span className="font-medium">{c.title}</span>{' '}
                            <span className="text-slate-400">({c.provider} · {c.level})</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {selectedCareer.starterProjects && selectedCareer.starterProjects.length > 0 && (
                    <div className="p-4 rounded-lg bg-[#131C33] border border-slate-800 space-y-2">
                      <p className="text-xs font-medium text-violet-300">Starter Projects</p>
                      <ul className="space-y-1.5 text-xs text-slate-200">
                        {selectedCareer.starterProjects.map((p, idx) => (
                          <li key={idx}>
                            <span className="font-medium">{p.title}</span>{' '}
                            <span className="text-slate-400">— {p.summary}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              {/* Typical Day-to-Day Responsibilities */}
              <div>
                <h4 className="text-xs font-semibold text-slate-300 mb-2">
                  Typical Responsibilities
                </h4>
                <ul className="space-y-2">
                  {selectedCareer.dayInLife.map((resp, idx) => (
                    <li key={idx} className="text-sm text-slate-300 flex items-start gap-2.5">
                      <span className="font-mono-num text-xs text-indigo-400 mt-0.5">
                        0{idx + 1}.
                      </span>
                      <span>{resp}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Career Progression Ladder */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Layers className="w-4 h-4 text-violet-400" />
                  <h4 className="text-xs font-semibold text-slate-300">
                    Simulated Career Progression
                  </h4>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  {selectedCareer.progressionLadder.map((step, i) => (
                    <div
                      key={i}
                      className="p-3.5 rounded-lg bg-[#131C33] border border-slate-800/90"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                        <span className="font-mono-num text-indigo-300">{step.level}</span>
                        <span className="font-mono-num">{step.years}</span>
                      </div>
                      <p className="text-sm font-semibold text-slate-100">{step.role}</p>
                      <p className="mt-1 text-xs text-slate-400">{step.focus}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
