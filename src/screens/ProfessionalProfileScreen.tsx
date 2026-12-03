import React, { useState } from 'react';
import { Check, Circle, Loader2, Save, Sparkles } from 'lucide-react';
import { careerApi } from '../services/api';
import type { StudentProfile } from '../types/career';

interface ProfessionalProfileScreenProps {
  profile: StudentProfile;
  onUpdateProfile: (profile: StudentProfile) => void;
}

export const ProfessionalProfileScreen: React.FC<ProfessionalProfileScreenProps> = ({
  profile,
  onUpdateProfile,
}) => {
  const [identity, setIdentity] = useState(profile.professionalIdentity);
  const [enhancing, setEnhancing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Sync if user switches student profile
  React.useEffect(() => {
    setIdentity(profile.professionalIdentity);
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const updated = { ...profile, professionalIdentity: identity };
      const res = await careerApi.saveProfile(updated);
      onUpdateProfile(res.profile);
      setNotice('Professional profile saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleEnhanceAi = async () => {
    setError(null);
    setNotice(null);
    setEnhancing(true);
    try {
      const res = await careerApi.enhanceIdentity(profile.id);
      setIdentity(res.professionalIdentity);
      onUpdateProfile(res.profile);
      setNotice('Generated tailored headline, bio, elevator pitch, and project summaries.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate AI profile improvements.');
    } finally {
      setEnhancing(false);
    }
  };

  const handleToggleChecklist = async (chkId: string) => {
    const nextChecklist = identity.checklist.map((c) =>
      c.id === chkId ? { ...c, completed: !c.completed } : c
    );
    const nextIdentity = { ...identity, checklist: nextChecklist };
    setIdentity(nextIdentity);
    const updated = { ...profile, professionalIdentity: nextIdentity };
    onUpdateProfile(updated);
    try {
      const res = await careerApi.saveProfile(updated);
      onUpdateProfile(res.profile);
    } catch {
      // optimistic UI preserved
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-[#0F1629] border border-slate-800/90 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-50">
            Professional Identity & Presence
          </h2>
          <p className="text-sm text-slate-400">
            Craft crisp portfolio copy, elevator pitches, and GitHub/LinkedIn improvements backed
            by your real builds.
          </p>
        </div>
        <button
          type="button"
          disabled={enhancing}
          onClick={handleEnhanceAi}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          {enhancing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          <span>{enhancing ? 'Drafting Copy...' : 'Polish Identity with AI'}</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3.5 rounded-lg bg-emerald-950/50 border border-emerald-500/40 text-xs text-emerald-200">
          {notice}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 rounded-xl bg-[#0F1629] border border-slate-800/90 p-6 space-y-5"
        >
          <div>
            <label htmlFor="prof-headline" className="block text-xs font-medium text-slate-300 mb-1.5">
              Professional Headline (LinkedIn / Portfolio)
            </label>
            <input
              id="prof-headline"
              type="text"
              value={identity.headline}
              onChange={(e) => setIdentity({ ...identity, headline: e.target.value })}
              className="w-full rounded-lg bg-[#131C33] border border-slate-700/80 px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="prof-bio" className="block text-xs font-medium text-slate-300 mb-1.5">
              About / Portfolio Bio
            </label>
            <textarea
              id="prof-bio"
              rows={3}
              value={identity.bio}
              onChange={(e) => setIdentity({ ...identity, bio: e.target.value })}
              className="w-full rounded-lg bg-[#131C33] border border-slate-700/80 px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="prof-pitch" className="block text-xs font-medium text-slate-300 mb-1.5">
              60-Second Spoken Introduction (Hackathons & Networking)
            </label>
            <textarea
              id="prof-pitch"
              rows={4}
              value={identity.elevatorPitch}
              onChange={(e) => setIdentity({ ...identity, elevatorPitch: e.target.value })}
              className="w-full rounded-lg bg-[#131C33] border border-slate-700/80 px-3.5 py-2.5 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-gh" className="block text-xs font-medium text-slate-300 mb-1.5">
                GitHub Username
              </label>
              <input
                id="prof-gh"
                type="text"
                value={identity.githubUsername}
                onChange={(e) => setIdentity({ ...identity, githubUsername: e.target.value })}
                placeholder="username"
                className="w-full rounded-lg bg-[#131C33] border border-slate-700/80 px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label htmlFor="prof-li" className="block text-xs font-medium text-slate-300 mb-1.5">
                LinkedIn Profile URL
              </label>
              <input
                id="prof-li"
                type="text"
                value={identity.linkedinUrl}
                onChange={(e) => setIdentity({ ...identity, linkedinUrl: e.target.value })}
                placeholder="https://linkedin.com/in/..."
                className="w-full rounded-lg bg-[#131C33] border border-slate-700/80 px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
            </button>
          </div>
        </form>

        {/* Right Column: GitHub & LinkedIn Checklist + Project Summaries */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-xl bg-[#0F1629] border border-slate-800/90 p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold text-slate-100">
              GitHub & LinkedIn Readiness Checklist
            </h3>
            <div className="divide-y divide-slate-800/80">
              {identity.checklist.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleToggleChecklist(item.id)}
                  className="w-full py-3 flex items-start gap-3 text-left"
                >
                  <span
                    className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center border shrink-0 ${
                      item.completed
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-[#131C33] border-slate-700 text-slate-400'
                    }`}
                  >
                    {item.completed ? <Check className="w-3 h-3" /> : <Circle className="w-2.5 h-2.5" />}
                  </span>
                  <div>
                    <p className={`text-xs font-medium ${item.completed ? 'text-slate-400 line-through' : 'text-slate-200'}`}>
                      {item.label}
                    </p>
                    <p className="text-[11px] text-slate-500">{item.category}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-[#0F1629] border border-slate-800/90 p-6 space-y-3">
            <h3 className="font-display text-lg font-semibold text-slate-100">
              Resume-Ready Project Summaries
            </h3>
            {identity.projectSummaries.length === 0 ? (
              <p className="text-xs text-slate-400">
                Click "Polish Identity with AI" above to generate crisp 1-sentence bullet summaries
                for your projects.
              </p>
            ) : (
              <div className="space-y-3">
                {identity.projectSummaries.map((ps) => (
                  <div key={ps.projectId || ps.title} className="p-3.5 rounded-lg bg-[#131C33] border border-slate-800">
                    <p className="text-xs font-semibold text-indigo-300">{ps.title}</p>
                    <p className="mt-1 text-xs text-slate-200 leading-relaxed">{ps.bulletSummary}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
