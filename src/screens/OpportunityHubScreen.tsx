import React, { useMemo, useState } from 'react';
import { Bookmark, CheckCircle2, Info, Loader2, Search, Sparkles, X } from 'lucide-react';
import { careerApi } from '../services/api';
import type { OpportunityItem, StudentProfile } from '../types/career';

interface OpportunityHubScreenProps {
  profile: StudentProfile;
  opportunities: OpportunityItem[];
  onUpdateProfile: (profile: StudentProfile) => void;
}

const CATEGORIES = [
  'All',
  'Hackathon',
  'Internship',
  'Entry-Level Job',
  'Workshop',
  'Competition',
  'Certification',
] as const;

const LEVELS = ['All', 'Beginner', 'Intermediate', 'Advanced'] as const;

export const OpportunityHubScreen: React.FC<OpportunityHubScreenProps> = ({
  profile,
  opportunities,
  onUpdateProfile,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [level, setLevel] = useState<(typeof LEVELS)[number]>('All');
  const [onlySaved, setOnlySaved] = useState(false);
  const [matching, setMatching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prepOpp, setPrepOpp] = useState<OpportunityItem | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return opportunities
      .filter((opp) => {
        if (category !== 'All' && opp.category !== category) return false;
        if (level !== 'All' && opp.level !== level) return false;
        if (onlySaved && !profile.savedOpportunityIds.includes(opp.id)) return false;
        if (
          q &&
          !opp.title.toLowerCase().includes(q) &&
          !opp.organizer.toLowerCase().includes(q) &&
          !opp.requiredSkills.some((s) => s.toLowerCase().includes(q))
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const sa = profile.opportunityMatches[a.id]?.score ?? 0;
        const sb = profile.opportunityMatches[b.id]?.score ?? 0;
        return sb - sa;
      });
  }, [opportunities, category, level, onlySaved, search, profile.savedOpportunityIds, profile.opportunityMatches]);

  const handleRunAiMatcher = async () => {
    setError(null);
    setMatching(true);
    try {
      const res = await careerApi.matchOpportunities(profile.id);
      onUpdateProfile(res.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to run Smart Opportunity Matcher.');
    } finally {
      setMatching(false);
    }
  };

  const toggleSaved = async (oppId: string) => {
    const exists = profile.savedOpportunityIds.includes(oppId);
    const savedOpportunityIds = exists
      ? profile.savedOpportunityIds.filter((id) => id !== oppId)
      : [...profile.savedOpportunityIds, oppId];
    const updated = { ...profile, savedOpportunityIds };
    onUpdateProfile(updated);
    try {
      const res = await careerApi.saveProfile(updated);
      onUpdateProfile(res.profile);
    } catch {
      // keep optimistic UI
    }
  };

  const toggleApplied = async (oppId: string) => {
    const exists = profile.appliedOpportunityIds.includes(oppId);
    const appliedOpportunityIds = exists
      ? profile.appliedOpportunityIds.filter((id) => id !== oppId)
      : [...profile.appliedOpportunityIds, oppId];
    const updated = { ...profile, appliedOpportunityIds };
    onUpdateProfile(updated);
    try {
      const res = await careerApi.saveProfile(updated);
      onUpdateProfile(res.profile);
    } catch {
      // keep optimistic UI
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Smart Opportunity Matcher */}
      <div className="rounded-xl bg-[#0F1629] border border-slate-800/90 p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-50">
              Opportunity Hub & Internship Matcher
            </h2>
            <p className="text-sm text-slate-400">
              Hackathons, workshops, certifications, internships, and entry-level roles matched to
              your Career Twin.
            </p>
          </div>
          <button
            type="button"
            disabled={matching}
            onClick={handleRunAiMatcher}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {matching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>{matching ? 'Scoring Matches...' : 'Run Smart Opportunity Matcher'}</span>
          </button>
        </div>

        {/* Sample Data Transparency Notice */}
        <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#131C33] border border-slate-800 text-xs text-slate-300">
          <Info className="w-4 h-4 text-indigo-300 shrink-0 mt-0.5" />
          <p>
            Listings below are clearly labeled <strong className="text-slate-100">Sample Opportunity</strong>{' '}
            curated demo entries designed for safe exploration and application preparation—no live
            external job boards are fabricated.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-lg bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200">
            {error}
          </div>
        )}

        {/* Search & Filters */}
        <div className="grid md:grid-cols-12 gap-3 pt-2">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, organizer, or skill..."
              className="w-full rounded-lg bg-[#131C33] border border-slate-700/80 pl-10 pr-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="md:col-span-3">
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => setCategory(e.target.value as (typeof CATEGORIES)[number])}
              className="w-full rounded-lg bg-[#131C33] border border-slate-700/80 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  Category: {c}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              aria-label="Filter by experience level"
              value={level}
              onChange={(e) => setLevel(e.target.value as (typeof LEVELS)[number])}
              className="w-full rounded-lg bg-[#131C33] border border-slate-700/80 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  Level: {l}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <button
              type="button"
              onClick={() => setOnlySaved((v) => !v)}
              className={`w-full px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                onlySaved
                  ? 'bg-indigo-600/20 border-indigo-500 text-indigo-200'
                  : 'bg-[#131C33] border-slate-700/80 text-slate-300 hover:text-white'
              }`}
            >
              Saved ({profile.savedOpportunityIds.length})
            </button>
          </div>
        </div>
      </div>

      {/* Opportunities Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl bg-[#0F1629] border border-slate-800/90 p-10 text-center text-sm text-slate-400">
          No sample opportunities match your current filters. Clear search or switch category.
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-5">
          {filtered.map((opp) => {
            const match = profile.opportunityMatches[opp.id];
            const isSaved = profile.savedOpportunityIds.includes(opp.id);
            const isApplied = profile.appliedOpportunityIds.includes(opp.id);

            return (
              <div
                key={opp.id}
                className="rounded-xl bg-[#0F1629] border border-slate-800/90 p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-xs text-slate-400">
                      <span className="text-indigo-300 font-medium">{opp.category}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{opp.level}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{opp.mode}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="text-amber-300/90">{opp.sourceLabel}</span>
                    </div>
                    {match && (
                      <span className="font-mono-num text-xs font-semibold text-emerald-300 whitespace-nowrap shrink-0">
                        {match.score}% Match
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="font-display text-lg font-semibold text-slate-50">{opp.title}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {opp.organizer} · Deadline <span className="font-mono-num">{opp.deadline}</span>
                    </p>
                  </div>

                  <p className="text-sm text-slate-300 leading-relaxed">{opp.description}</p>

                  <div className="text-xs space-y-1">
                    <p className="text-slate-400">
                      <span className="text-slate-500">Eligibility: </span>
                      {opp.eligibility}
                    </p>
                    <p className="text-slate-300">
                      <span className="text-slate-500">Skills: </span>
                      {opp.requiredSkills.join(' · ')}
                    </p>
                  </div>

                  {match && (
                    <div className="p-3 rounded-lg bg-[#131C33] border border-indigo-500/25 text-xs text-indigo-200">
                      Why it matches: {match.reason}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleSaved(opp.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        isSaved
                          ? 'bg-indigo-600/20 border-indigo-500 text-indigo-200'
                          : 'bg-[#131C33] border-slate-700/80 text-slate-300 hover:text-white'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>{isSaved ? 'Saved' : 'Save'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleApplied(opp.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                        isApplied
                          ? 'bg-emerald-600/20 border-emerald-500 text-emerald-200'
                          : 'bg-[#131C33] border-slate-700/80 text-slate-300 hover:text-white'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isApplied ? 'Prep Tracked' : 'Mark Prepared'}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setPrepOpp(opp)}
                    className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium whitespace-nowrap"
                  >
                    Application Prep
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Application Prep Modal */}
      {prepOpp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="max-w-lg w-full rounded-xl bg-[#0F1629] border border-slate-700 p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-amber-300">{prepOpp.sourceLabel} · {prepOpp.category}</p>
                <h3 className="font-display text-xl font-bold text-slate-50 mt-1">
                  {prepOpp.title}
                </h3>
                <p className="text-xs text-slate-400">{prepOpp.organizer}</p>
              </div>
              <button
                type="button"
                onClick={() => setPrepOpp(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                aria-label="Close application prep modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-slate-300 mb-2">
                Preparation Checklist Before Applying
              </h4>
              <ul className="space-y-2">
                {prepOpp.prepChecklist.map((step, i) => (
                  <li
                    key={i}
                    className="p-3 rounded-lg bg-[#131C33] border border-slate-800 text-xs text-slate-200 flex items-start gap-2.5"
                  >
                    <span className="font-mono-num text-indigo-400">0{i + 1}.</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="text-xs text-slate-400">
              Your matching skills:{' '}
              <span className="text-slate-200">
                {profile.currentSkills.map((s) => s.name).join(' · ') || 'Update your skills in Skill Gap Analyzer'}
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  if (!profile.appliedOpportunityIds.includes(prepOpp.id)) {
                    toggleApplied(prepOpp.id);
                  }
                  setPrepOpp(null);
                }}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
              >
                Save & Mark Prepared
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
