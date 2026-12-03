import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Compass,
  FolderGit2,
  GraduationCap,
  HelpCircle,
  Loader2,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { careerApi } from '../services/api';
import type { CareerRecommendation, EducationStage, StudentProfile } from '../types/career';

interface OnboardingScreenProps {
  onComplete: (newProfile: StudentProfile) => void;
  onCancel: () => void;
}

const STAGES: { value: EducationStage; hint: string }[] = [
  { value: 'Class 10', hint: 'Exploring streams & subjects' },
  { value: 'Class 11-12', hint: 'Choosing college paths' },
  { value: 'College Year 1-2', hint: 'Discovering skills & builds' },
  { value: 'College Year 3-4', hint: 'Targeting internships & jobs' },
  { value: 'Fresh Graduate', hint: 'Launching first career role' },
];

const SUBJECT_OPTIONS = [
  'Mathematics',
  'Computer Science',
  'Physics & Tech',
  'Biology & Health',
  'Art & Design',
  'Economics & Business',
  'Writing & Literature',
  'Psychology & Society',
  "I'm not sure yet",
];

const HOBBY_OPTIONS = [
  'Building or fixing things',
  'Solving puzzles & logic games',
  'Drawing, design or video editing',
  'Writing stories or journals',
  'Helping or teaching friends',
  'Organizing events or teams',
  'Exploring new apps & gadgets',
  'Running science or data experiments',
  'Still figuring out my hobbies',
];

const PERSONALITY_OPTIONS = [
  { label: 'Hands-on Maker', desc: 'I like creating tangible things and seeing them work' },
  { label: 'Curious Researcher', desc: 'I enjoy digging deep into how and why things happen' },
  { label: 'Creative Storyteller', desc: 'I express ideas visually, in writing, or through design' },
  { label: 'People Connector', desc: 'I get energy from collaborating, listening, and leading' },
  { label: 'Structured Organizer', desc: 'I like clear plans, patterns, and neat systems' },
  { label: "I'm not sure yet", desc: 'I mix a little of everything—surprise me!' },
];

const STRENGTH_OPTIONS = [
  'Explaining ideas clearly',
  'Spotting patterns & logic',
  'Coming up with fresh ideas',
  'Staying calm & organizing',
  'Building step-by-step',
  'Understanding people',
  "I'm not sure yet",
];

const OPTIONAL_SKILLS = [
  'Python',
  'HTML/CSS',
  'JavaScript',
  'Excel / Sheets',
  'Canva / Figma',
  'Public Speaking',
  'Writing & Research',
  'None yet — starting fresh',
];

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onComplete, onCancel }) => {
  const [phase, setPhase] = useState<'quiz' | 'explore'>('quiz');
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Quiz state — zero required prior knowledge
  const [name, setName] = useState('');
  const [educationStage, setEducationStage] = useState<EducationStage>('Class 10');
  const [unsureOfDirection, setUnsureOfDirection] = useState(true);
  const [streamOrMajor, setStreamOrMajor] = useState('');
  const [targetCareer, setTargetCareer] = useState('');

  const [favoriteSubjects, setFavoriteSubjects] = useState<string[]>([]);
  const [hobbies, setHobbies] = useState<string[]>([]);
  const [personalityTraits, setPersonalityTraits] = useState<string[]>([]);
  const [strengths, setStrengths] = useState<string[]>([]);
  const [currentSkills, setCurrentSkills] = useState<string[]>([]);
  const [weeklyHours, setWeeklyHours] = useState(8);

  const [submitting, setSubmitting] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);

  // Synthesized AI profile for Interactive Exploration before committing
  const [discoveredProfile, setDiscoveredProfile] = useState<StudentProfile | null>(null);
  const [selectedPath, setSelectedPath] = useState<CareerRecommendation | null>(null);

  const toggleMulti = (
    list: string[],
    setList: (v: string[]) => void,
    value: string,
    exclusiveValue?: string
  ) => {
    if (exclusiveValue && value === exclusiveValue) {
      setList(list.includes(value) ? [] : [value]);
      return;
    }
    const cleaned = exclusiveValue ? list.filter((i) => i !== exclusiveValue) : list;
    setList(cleaned.includes(value) ? cleaned.filter((i) => i !== value) : [...cleaned, value]);
  };

  const handleDiscoverPaths = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const cleanedSkills = currentSkills.filter((s) => s !== 'None yet — starting fresh');
      const res = await careerApi.onboardTwin({
        name: name.trim() || 'Student Explorer',
        educationStage,
        streamOrMajor: unsureOfDirection ? '' : streamOrMajor.trim(),
        favoriteSubjects,
        hobbies,
        personalityTraits,
        strengths,
        currentSkills: cleanedSkills,
        targetCareer: unsureOfDirection ? '' : targetCareer.trim(),
        weeklyHoursAvailable: weeklyHours,
        unsureOfDirection,
      });
      setDiscoveredProfile(res.profile);
      setSelectedPath(res.profile.recommendedCareers[0] ?? null);
      setFallbackNotice(res.notice || null);
      setPhase('explore');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to generate career discovery paths right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleChoosePathAndEnter = async (pathTitle?: string) => {
    if (!discoveredProfile) return;
    setError(null);

    const chosen = pathTitle || selectedPath?.title || discoveredProfile.targetCareer;
    // If they kept the #1 default path or want to enter undecided, enter immediately
    if (!pathTitle || chosen.toLowerCase() === discoveredProfile.targetCareer.toLowerCase()) {
      onComplete(discoveredProfile);
      return;
    }

    // If they clicked another path during exploration, tailor roadmap + skill gaps to it
    setCommitting(true);
    try {
      const [rmRes, gapRes] = await Promise.all([
        careerApi.regenerateRoadmap(discoveredProfile.id, chosen),
        careerApi.analyzeSkillGap(discoveredProfile.id, chosen),
      ]);
      const chosenRec = discoveredProfile.recommendedCareers.find((r) => r.title === chosen);
      const tailored: StudentProfile = {
        ...rmRes.profile,
        targetCareer: chosen,
        streamOrMajor:
          chosenRec?.recommendedStreams?.[0] || discoveredProfile.streamOrMajor,
        skillGaps: gapRes.skillGaps,
      };
      const saved = await careerApi.saveProfile(tailored);
      onComplete(saved.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not tailor roadmap to this path.');
      setCommitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#080D1A] text-slate-100 flex flex-col">
      <header className="border-b border-slate-800/80 px-6 py-4 flex items-center justify-between">
        <span className="font-display text-lg font-bold tracking-tight text-slate-50">
          CareerOS
        </span>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs font-medium text-slate-400 hover:text-slate-100 transition-colors"
        >
          Back to Workspace
        </button>
      </header>

      {phase === 'quiz' ? (
        <div className="flex-1 max-w-3xl w-full mx-auto px-6 py-10">
          {/* Progress Header */}
          <div className="mb-8 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Quick Guided Discovery · Step {step} of 3</span>
              <span className="font-mono-num">{Math.round((step / 3) * 100)}%</span>
            </div>
            <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-500 transition-all duration-300"
                style={{ width: `${(step / 3) * 100}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl bg-[#0F1629] border border-slate-800/90 p-6 sm:p-8 space-y-6">
            {error && (
              <div className="p-4 rounded-lg bg-rose-950/50 border border-rose-500/40 text-sm text-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span>{error}</span>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleDiscoverPaths}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-xs font-medium text-rose-100 whitespace-nowrap self-start sm:self-auto"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry</span>
                </button>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <p className="text-xs font-medium text-indigo-300 mb-1">
                    No prior career clarity required
                  </p>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-50 [text-wrap:balance]">
                    Let’s start with where you are right now.
                  </h1>
                  <p className="mt-1.5 text-sm text-slate-400">
                    Whether you’re figuring out Class 11 subjects or exploring college options, AI
                    will suggest streams and careers tailored to you.
                  </p>
                </div>

                <div>
                  <label htmlFor="onb-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                    What should we call you? (Optional)
                  </label>
                  <input
                    id="onb-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Riya, Kabir, or leave blank"
                    className="w-full rounded-lg bg-[#131C33] border border-slate-700/80 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-300 mb-2">
                    Your Current Stage
                  </span>
                  <div className="grid sm:grid-cols-3 gap-2.5">
                    {STAGES.map((st) => (
                      <button
                        key={st.value}
                        type="button"
                        onClick={() => setEducationStage(st.value)}
                        className={`p-3 rounded-lg text-left border transition-colors ${
                          educationStage === st.value
                            ? 'bg-indigo-600/20 border-indigo-500 text-indigo-100'
                            : 'bg-[#131C33] border-slate-700/80 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <p className="text-xs font-semibold">{st.value}</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">{st.hint}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-300 mb-2">
                    Do you already have a stream or career in mind?
                  </span>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setUnsureOfDirection(true)}
                      className={`p-4 rounded-xl text-left border transition-colors flex items-start gap-3 ${
                        unsureOfDirection
                          ? 'bg-indigo-600/20 border-indigo-500 text-slate-100'
                          : 'bg-[#131C33] border-slate-700/80 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <HelpCircle className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-semibold">I’m not sure yet</p>
                        <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                          Help me discover suitable streams, careers, and starter projects from my
                          interests.
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setUnsureOfDirection(false)}
                      className={`p-4 rounded-xl text-left border transition-colors flex items-start gap-3 ${
                        !unsureOfDirection
                          ? 'bg-indigo-600/20 border-indigo-500 text-slate-100'
                          : 'bg-[#131C33] border-slate-700/80 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <Compass className="w-5 h-5 text-violet-400 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-semibold">I have some ideas</p>
                        <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                          I’ll share a stream or career I’m curious about, and see alternatives too.
                        </p>
                      </div>
                    </button>
                  </div>
                </div>

                {!unsureOfDirection && (
                  <div className="grid sm:grid-cols-2 gap-4 pt-1">
                    <div>
                      <label htmlFor="onb-stream" className="block text-xs font-medium text-slate-300 mb-1.5">
                        Current Stream / Major (optional)
                      </label>
                      <input
                        id="onb-stream"
                        type="text"
                        value={streamOrMajor}
                        onChange={(e) => setStreamOrMajor(e.target.value)}
                        placeholder="e.g., Science PCM, Commerce, B.Tech"
                        className="w-full rounded-lg bg-[#131C33] border border-slate-700/80 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label htmlFor="onb-career" className="block text-xs font-medium text-slate-300 mb-1.5">
                        Career Idea (optional)
                      </label>
                      <input
                        id="onb-career"
                        type="text"
                        value={targetCareer}
                        onChange={(e) => setTargetCareer(e.target.value)}
                        placeholder="e.g., UX Design, Data Science, Medicine"
                        className="w-full rounded-lg bg-[#131C33] border border-slate-700/80 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h1 className="font-display text-2xl font-bold text-slate-50">
                    What do you naturally enjoy?
                  </h1>
                  <p className="mt-1 text-sm text-slate-400">
                    Pick whatever feels close—you can always select “I’m not sure yet”.
                  </p>
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-300 mb-2">
                    Subjects You Like (or don’t mind spending time on)
                  </span>
                  <div className="grid sm:grid-cols-3 gap-2">
                    {SUBJECT_OPTIONS.map((subj) => {
                      const active = favoriteSubjects.includes(subj);
                      return (
                        <button
                          key={subj}
                          type="button"
                          onClick={() =>
                            toggleMulti(
                              favoriteSubjects,
                              setFavoriteSubjects,
                              subj,
                              "I'm not sure yet"
                            )
                          }
                          className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium border transition-colors ${
                            active
                              ? 'bg-indigo-600/20 border-indigo-500 text-indigo-100'
                              : 'bg-[#131C33] border-slate-700/80 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <span className="truncate">{subj}</span>
                          {active && <Check className="w-3.5 h-3.5 text-indigo-300 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-300 mb-2">
                    Hobbies & Everyday Activities
                  </span>
                  <div className="grid sm:grid-cols-3 gap-2">
                    {HOBBY_OPTIONS.map((hobby) => {
                      const active = hobbies.includes(hobby);
                      return (
                        <button
                          key={hobby}
                          type="button"
                          onClick={() =>
                            toggleMulti(
                              hobbies,
                              setHobbies,
                              hobby,
                              'Still figuring out my hobbies'
                            )
                          }
                          className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium border transition-colors ${
                            active
                              ? 'bg-violet-600/20 border-violet-500 text-violet-100'
                              : 'bg-[#131C33] border-slate-700/80 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <span className="truncate">{hobby}</span>
                          {active && <Check className="w-3.5 h-3.5 text-violet-300 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-300 mb-2">
                    Which Personality Style Sounds Most Like You?
                  </span>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {PERSONALITY_OPTIONS.map((p) => {
                      const active = personalityTraits.includes(p.label);
                      return (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() =>
                            toggleMulti(
                              personalityTraits,
                              setPersonalityTraits,
                              p.label,
                              "I'm not sure yet"
                            )
                          }
                          className={`p-3 rounded-lg text-left border transition-colors ${
                            active
                              ? 'bg-indigo-600/20 border-indigo-500 text-slate-100'
                              : 'bg-[#131C33] border-slate-700/80 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <p className="text-xs font-semibold">{p.label}</p>
                          <p className="mt-0.5 text-[11px] text-slate-400">{p.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h1 className="font-display text-2xl font-bold text-slate-50">
                    Your natural strengths & comfort pace
                  </h1>
                  <p className="mt-1 text-sm text-slate-400">
                    Almost done! Gemini will combine these clues to suggest multiple career paths
                    you can explore before deciding anything.
                  </p>
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-300 mb-2">
                    What do friends or teachers usually count on you for?
                  </span>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {STRENGTH_OPTIONS.map((str) => {
                      const active = strengths.includes(str);
                      return (
                        <button
                          key={str}
                          type="button"
                          onClick={() =>
                            toggleMulti(strengths, setStrengths, str, "I'm not sure yet")
                          }
                          className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium border transition-colors ${
                            active
                              ? 'bg-indigo-600/20 border-indigo-500 text-indigo-100'
                              : 'bg-[#131C33] border-slate-700/80 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <span>{str}</span>
                          {active && <Check className="w-3.5 h-3.5 text-indigo-300 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-slate-300 mb-2">
                    Tried any of these before? (Totally optional)
                  </span>
                  <div className="grid sm:grid-cols-2 gap-2">
                    {OPTIONAL_SKILLS.map((sk) => {
                      const active = currentSkills.includes(sk);
                      return (
                        <button
                          key={sk}
                          type="button"
                          onClick={() =>
                            toggleMulti(
                              currentSkills,
                              setCurrentSkills,
                              sk,
                              'None yet — starting fresh'
                            )
                          }
                          className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                            active
                              ? 'bg-violet-600/20 border-violet-500 text-violet-100'
                              : 'bg-[#131C33] border-slate-700/80 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <span>{sk}</span>
                          {active && <Check className="w-3.5 h-3.5 text-violet-300 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs text-slate-300 mb-2">
                    <span>How many hours a week can you comfortably explore?</span>
                    <span className="font-mono-num text-indigo-300 font-semibold">
                      {weeklyHours} hrs / week
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={25}
                    value={weeklyHours}
                    onChange={(e) => setWeeklyHours(Number(e.target.value))}
                    className="w-full accent-indigo-500"
                  />
                </div>
              </div>
            )}

            {/* Quiz Step Controls */}
            <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between gap-4">
              <button
                type="button"
                disabled={step === 1 || submitting}
                onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3) : s))}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-[#131C33] border border-slate-700/80 text-slate-300 hover:text-white disabled:opacity-40"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>

              {step < 3 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : s))}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white"
                >
                  <span>Next</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleDiscoverPaths}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Discovering Paths with AI...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Discover My Career Paths</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* Interactive AI Career Discovery Exploration Stage */
        discoveredProfile && (
          <div className="flex-1 max-w-[1200px] w-full mx-auto px-6 py-8 space-y-6">
            {/* Twin Summary Banner */}
            <div className="rounded-xl bg-[#0F1629] border border-indigo-500/30 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-1.5 max-w-2xl">
                <p className="text-xs font-medium text-indigo-300">
                  AI Career Twin · {discoveredProfile.careerTwin.archetype}
                </p>
                <h1 className="font-display text-2xl font-bold text-slate-50">
                  We found {discoveredProfile.recommendedCareers.length} paths worth exploring,{' '}
                  {discoveredProfile.name}
                </h1>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {discoveredProfile.careerTwin.summary}
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <button
                  type="button"
                  disabled={committing}
                  onClick={() => handleChoosePathAndEnter()}
                  className="px-4 py-2.5 rounded-lg bg-[#131C33] hover:bg-[#192340] border border-slate-700 text-xs font-medium text-slate-200 whitespace-nowrap"
                >
                  Keep Exploring in Workspace
                </button>
                {selectedPath && (
                  <button
                    type="button"
                    disabled={committing}
                    onClick={() => handleChoosePathAndEnter(selectedPath.title)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium whitespace-nowrap disabled:opacity-60"
                  >
                    {committing ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Tailoring Roadmap...</span>
                      </>
                    ) : (
                      <>
                        <span>Start with {selectedPath.title}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {fallbackNotice && (
              <div className="p-4 rounded-lg bg-amber-950/40 border border-amber-500/40 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span>{fallbackNotice}</span>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleDiscoverPaths}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-medium text-amber-100 whitespace-nowrap self-start sm:self-auto disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  <span>{submitting ? 'Refreshing...' : 'Retry with Live AI'}</span>
                </button>
              </div>
            )}

            {error && (
              <div className="p-4 rounded-lg bg-rose-950/50 border border-rose-500/40 text-sm text-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span>{error}</span>
                <button
                  type="button"
                  disabled={committing || submitting}
                  onClick={() => handleChoosePathAndEnter(selectedPath?.title)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-xs font-medium text-rose-100 whitespace-nowrap self-start sm:self-auto"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry</span>
                </button>
              </div>
            )}

            {/* Path Selector + Detailed Explorer */}
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-4 space-y-3">
                <p className="text-xs font-medium text-slate-400 px-1">
                  Click any path to compare streams, skills, courses, and projects:
                </p>
                {discoveredProfile.recommendedCareers.map((rec, idx) => {
                  const active = selectedPath?.title === rec.title;
                  return (
                    <button
                      key={rec.id || rec.title}
                      type="button"
                      onClick={() => setSelectedPath(rec)}
                      className={`w-full text-left p-4 rounded-xl border transition-colors ${
                        active
                          ? 'bg-[#151F38] border-indigo-500'
                          : 'bg-[#0F1629] border-slate-800/90 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-slate-400">0{idx + 1} · {rec.domain}</span>
                        <span className="font-mono-num text-indigo-300 font-semibold">
                          {rec.matchPercentage}% Fit
                        </span>
                      </div>
                      <h3 className="font-display text-base font-semibold text-slate-50">
                        {rec.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-400 line-clamp-2">{rec.whyItFits}</p>
                    </button>
                  );
                })}
              </div>

              {selectedPath && (
                <div className="lg:col-span-8 rounded-xl bg-[#0F1629] border border-slate-800/90 p-6 space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-800/80 pb-5">
                    <div>
                      <p className="text-xs text-indigo-300 font-medium">
                        {selectedPath.domain} · {selectedPath.avgTimelineMonths} month starter ramp
                      </p>
                      <h2 className="mt-1 font-display text-2xl font-bold text-slate-50">
                        {selectedPath.title}
                      </h2>
                      <p className="mt-2 text-sm text-slate-200 leading-relaxed">
                        {selectedPath.whyItFits}
                      </p>
                    </div>
                    <span className="font-mono-num text-lg font-semibold text-indigo-300 shrink-0">
                      {selectedPath.matchPercentage}% Fit
                    </span>
                  </div>

                  {/* Recommended Streams & Skills */}
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-lg bg-[#131C33] border border-slate-800 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
                        <GraduationCap className="w-4 h-4" />
                        <span>Recommended Streams / Majors</span>
                      </div>
                      <p className="text-sm text-slate-100 leading-relaxed">
                        {(selectedPath.recommendedStreams && selectedPath.recommendedStreams.length > 0
                          ? selectedPath.recommendedStreams
                          : [selectedPath.domain]
                        ).join(' · ')}
                      </p>
                    </div>

                    <div className="p-4 rounded-lg bg-[#131C33] border border-slate-800 space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-semibold text-violet-300">
                        <Compass className="w-4 h-4" />
                        <span>Skills You Would Learn</span>
                      </div>
                      <p className="text-sm text-slate-100 leading-relaxed">
                        {selectedPath.keySkills.join(' · ')}
                      </p>
                    </div>
                  </div>

                  {/* Recommended Courses */}
                  {selectedPath.recommendedCourses && selectedPath.recommendedCourses.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                        <BookOpen className="w-4 h-4 text-indigo-400" />
                        <span>Starter Courses to Try</span>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        {selectedPath.recommendedCourses.map((course, idx) => (
                          <div
                            key={idx}
                            className="p-3.5 rounded-lg bg-[#131C33] border border-slate-800"
                          >
                            <p className="text-sm font-medium text-slate-100">{course.title}</p>
                            <p className="mt-1 text-xs text-slate-400">
                              {course.provider} · {course.level}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Starter Projects */}
                  {selectedPath.starterProjects && selectedPath.starterProjects.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                        <FolderGit2 className="w-4 h-4 text-violet-400" />
                        <span>Beginner Projects to Test-Drive This Career</span>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        {selectedPath.starterProjects.map((proj, idx) => (
                          <div
                            key={idx}
                            className="p-3.5 rounded-lg bg-[#131C33] border border-slate-800"
                          >
                            <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                              <span className="text-violet-300 font-medium">{proj.difficulty}</span>
                            </div>
                            <p className="text-sm font-medium text-slate-100">{proj.title}</p>
                            <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                              {proj.summary}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Day in Life */}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-300">
                      What You’d Actually Do Day-to-Day
                    </p>
                    <ul className="space-y-1.5">
                      {selectedPath.dayInLife.map((task, idx) => (
                        <li key={idx} className="text-xs text-slate-300 flex items-start gap-2">
                          <span className="font-mono-num text-indigo-400">0{idx + 1}.</span>
                          <span>{task}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
};
