import React from 'react';
import { ArrowRight } from 'lucide-react';
import { ReadinessRadarChart, ReadinessRing } from '../components/Charts';
import type { ScreenId, StudentProfile } from '../types/career';
import { computeReadiness } from '../utils/readiness';

interface ReadinessScreenProps {
  profile: StudentProfile;
  onNavigate: (screen: ScreenId) => void;
}

const PILLAR_SCREEN_MAP: Record<'skills' | 'projects' | 'roadmap' | 'identity', ScreenId> = {
  skills: 'skill-gap',
  projects: 'projects',
  roadmap: 'roadmap',
  identity: 'interview',
};

export const ReadinessScreen: React.FC<ReadinessScreenProps> = ({ profile, onNavigate }) => {
  const readiness = computeReadiness(profile);

  return (
    <div className="space-y-6">
      {/* Explainable Score Summary */}
      <div className="rounded-xl bg-[#0F1629] border border-slate-800/90 p-6 grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-4 flex flex-col items-center text-center gap-3">
          <ReadinessRing score={readiness.overallScore} size={156} strokeWidth={12} label="Overall" />
          <div>
            <p className="font-display text-lg font-bold text-slate-50">{readiness.tierLabel}</p>
            <p className="text-xs text-slate-400">
              Weighted readiness for {profile.targetCareer}
            </p>
          </div>
        </div>

        <div className="lg:col-span-4">
          <ReadinessRadarChart
            pillars={readiness.pillars.map((p) => ({ label: p.label, score: p.score }))}
          />
        </div>

        <div className="lg:col-span-4 space-y-3">
          <h2 className="font-display text-lg font-semibold text-slate-100">
            How Your Score Is Calculated
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            CareerOS computes an explainable readiness index directly from verified progress—never
            arbitrary numbers. Complete milestones, acquire missing skills, ship portfolio builds,
            and practice mock interviews to see immediate updates.
          </p>
          <div className="pt-2 space-y-1.5 text-xs text-slate-400 font-mono-num">
            {readiness.pillars.map((p) => (
              <div key={p.id} className="flex items-center justify-between">
                <span>{p.label}</span>
                <span className="text-slate-200">{p.weight}% weight</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Four Pillar Action Cards */}
      <div className="grid md:grid-cols-2 gap-5">
        {readiness.pillars.map((pillar) => {
          const targetScreen = PILLAR_SCREEN_MAP[pillar.id];
          return (
            <div
              key={pillar.id}
              className="rounded-xl bg-[#0F1629] border border-slate-800/90 p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-indigo-300 font-medium">
                    Weight {pillar.weight}%
                  </span>
                  <span className="font-mono-num text-xl font-semibold text-slate-50">
                    {pillar.score}/100
                  </span>
                </div>

                <h3 className="font-display text-lg font-semibold text-slate-100">
                  {pillar.label}
                </h3>

                <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 transition-all duration-300"
                    style={{ width: `${pillar.score}%` }}
                  />
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{pillar.explanation}</p>
              </div>

              <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between gap-3">
                <p className="text-xs text-slate-400">
                  <strong className="text-slate-200">Next Step:</strong> {pillar.nextAction}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate(targetScreen)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium whitespace-nowrap shrink-0"
                >
                  <span>Improve</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
