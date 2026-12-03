import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Circle,
  Compass,
  FolderGit2,
  GitBranch,
  Loader2,
  Maximize2,
  Minimize2,
  RefreshCw,
  Target,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  buildJourneyStages,
  type JourneyStageId,
  RoadmapFlowchart,
  type SelectedFlowNode,
} from '../components/RoadmapFlowchart';
import { careerApi } from '../services/api';
import type { RoadmapMilestone, ScreenId, StudentProfile } from '../types/career';
import { computeReadiness } from '../utils/readiness';

interface CareerRoadmapScreenProps {
  profile: StudentProfile;
  onUpdateProfile: (profile: StudentProfile) => void;
  onNavigate?: (screen: ScreenId) => void;
}

const STAGE_FILTERS: ('All' | 'Beginner' | 'Intermediate' | 'Advanced')[] = [
  'All',
  'Beginner',
  'Intermediate',
  'Advanced',
];

export const CareerRoadmapScreen: React.FC<CareerRoadmapScreenProps> = ({
  profile,
  onUpdateProfile,
  onNavigate,
}) => {
  const journey = useMemo(() => buildJourneyStages(profile), [profile]);
  const readiness = useMemo(() => computeReadiness(profile), [profile]);

  const [selectedNode, setSelectedNode] = useState<SelectedFlowNode>({
    kind: 'stage',
    stageId: journey.currentStageId,
  });
  const [stageFilter, setStageFilter] = useState<'All' | 'Beginner' | 'Intermediate' | 'Advanced'>('All');
  const [targetInput, setTargetInput] = useState(profile.targetCareer);
  const [loading, setLoading] = useState(false);
  const [switchingBranch, setSwitchingBranch] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [expandedCanvas, setExpandedCanvas] = useState(false);

  // Zoom & Pan state
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(0.76);
  const [isPanning, setIsPanning] = useState(false);
  const panOrigin = useRef<{ x: number; y: number; scrollLeft: number; scrollTop: number } | null>(null);

  useEffect(() => {
    setTargetInput(profile.targetCareer);
  }, [profile.targetCareer]);

  useEffect(() => {
    setSelectedNode({ kind: 'stage', stageId: journey.currentStageId });
    setNotice(null);
    setError(null);
  }, [profile.id]);

  // Fit diagram cleanly to viewport width on mount or expand toggle
  const fitToViewport = () => {
    const el = viewportRef.current;
    if (!el) return;
    const avail = Math.max(320, el.clientWidth - 28);
    const fitted = Math.min(1.0, Math.max(0.36, Number((avail / 1040).toFixed(2))));
    setZoom(fitted);
  };

  useEffect(() => {
    fitToViewport();
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      // keep mobile screens fitted automatically when narrow
      if (el.clientWidth < 680) {
        const fitted = Math.min(0.95, Math.max(0.34, Number(((el.clientWidth - 20) / 1040).toFixed(2))));
        setZoom(fitted);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [expandedCanvas]);

  const milestoneCompletedCount = profile.roadmap.filter((m) => m.completed).length;
  const totalWeeks = profile.roadmap.reduce((acc, m) => acc + m.estimatedWeeks, 0);
  const remainingWeeks = profile.roadmap
    .filter((m) => !m.completed)
    .reduce((acc, m) => acc + m.estimatedWeeks, 0);
  const stageCompletedCount = journey.stageOrder.filter(
    (id) => journey.stages[id].status === 'completed'
  ).length;
  const flowPct = Math.round((stageCompletedCount / journey.stageOrder.length) * 100);

  const handleToggleMilestone = async (milestoneId: string) => {
    const updatedRoadmap: RoadmapMilestone[] = profile.roadmap.map((m) =>
      m.id === milestoneId ? { ...m, completed: !m.completed } : m
    );
    const updatedProfile: StudentProfile = { ...profile, roadmap: updatedRoadmap };
    onUpdateProfile(updatedProfile);
    try {
      const saved = await careerApi.saveProfile(updatedProfile);
      if (saved?.profile) onUpdateProfile(saved.profile);
    } catch {
      // keep optimistic update
    }
  };

  const handleTogglePortfolioCheck = async (checkId: string) => {
    const updatedChecklist = profile.professionalIdentity.checklist.map((item) =>
      item.id === checkId ? { ...item, completed: !item.completed } : item
    );
    const updatedProfile: StudentProfile = {
      ...profile,
      professionalIdentity: {
        ...profile.professionalIdentity,
        checklist: updatedChecklist,
      },
    };
    onUpdateProfile(updatedProfile);
    try {
      const saved = await careerApi.saveProfile(updatedProfile);
      if (saved?.profile) onUpdateProfile(saved.profile);
    } catch {
      // optimistic fallback
    }
  };

  const adaptCareerFlowchart = async (careerTitle: string, isBranchSwitch = false) => {
    if (!careerTitle.trim()) return;
    setError(null);
    setNotice(null);
    if (isBranchSwitch) setSwitchingBranch(true);
    else setLoading(true);

    try {
      const rmRes = await careerApi.regenerateRoadmap(profile.id, careerTitle.trim());
      const gapRes = await careerApi.analyzeSkillGap(profile.id, careerTitle.trim());
      const chosenRec = profile.recommendedCareers.find(
        (r) => r.title.toLowerCase() === careerTitle.trim().toLowerCase()
      );
      const merged: StudentProfile = {
        ...rmRes.profile,
        targetCareer: careerTitle.trim(),
        streamOrMajor: chosenRec?.recommendedStreams?.[0] || rmRes.profile.streamOrMajor,
        skillGaps: gapRes.skillGaps,
      };
      const saved = await careerApi.saveProfile(merged);
      onUpdateProfile(saved.profile);
      setTargetInput(careerTitle.trim());
      setNotice(rmRes.notice || gapRes.notice || null);
      setSelectedNode({ kind: 'stage', stageId: 'skills' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to adapt career flowchart right now.');
    } finally {
      setLoading(false);
      setSwitchingBranch(false);
    }
  };

  const handleRegenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    await adaptCareerFlowchart(targetInput, false);
  };

  const handleJumpToCurrentStage = () => {
    setSelectedNode({ kind: 'stage', stageId: journey.currentStageId });
    const el = viewportRef.current;
    if (!el) return;
    const idx = journey.stageOrder.indexOf(journey.currentStageId);
    const ratio = idx / (journey.stageOrder.length - 1);
    el.scrollTo({
      top: Math.max(0, (el.scrollHeight - el.clientHeight) * ratio),
      behavior: 'smooth',
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button') || target.closest('a') || target.closest('input')) return;
    const el = viewportRef.current;
    if (!el) return;
    setIsPanning(true);
    panOrigin.current = {
      x: e.clientX,
      y: e.clientY,
      scrollLeft: el.scrollLeft,
      scrollTop: el.scrollTop,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanning || !panOrigin.current || !viewportRef.current) return;
    const dx = e.clientX - panOrigin.current.x;
    const dy = e.clientY - panOrigin.current.y;
    viewportRef.current.scrollLeft = panOrigin.current.scrollLeft - dx;
    viewportRef.current.scrollTop = panOrigin.current.scrollTop - dy;
  };

  const handlePointerUp = () => {
    setIsPanning(false);
    panOrigin.current = null;
  };

  const renderInspectorContent = () => {
    if (selectedNode.kind === 'branch') {
      const career = selectedNode.career;
      const isCurrentTarget = career.title.toLowerCase() === profile.targetCareer.toLowerCase();
      return (
        <div className="space-y-5">
          <div>
            <p className="text-xs font-medium text-purple-300">
              Pathway Branch · {career.domain} · {career.matchPercentage}% Match
            </p>
            <h3 className="mt-1 font-display text-xl font-bold text-slate-50">{career.title}</h3>
            <p className="mt-2 text-xs text-slate-300 leading-relaxed">{career.whyItFits}</p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-[#131C33] border border-slate-800">
              <p className="text-slate-400">Starter Ramp</p>
              <p className="mt-1 font-mono-num text-sm font-semibold text-cyan-300">
                {career.avgTimelineMonths} months
              </p>
            </div>
            <div className="p-3 rounded-lg bg-[#131C33] border border-slate-800">
              <p className="text-slate-400">Entry Roles</p>
              <p className="mt-1 text-slate-100 font-medium truncate">
                {career.entryRoles[0] || 'Intern / Junior'}
              </p>
            </div>
          </div>

          {career.recommendedStreams && career.recommendedStreams.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-300">Recommended Streams & Majors</p>
              <p className="text-xs text-slate-200 leading-relaxed">
                {career.recommendedStreams.join(' · ')}
              </p>
            </div>
          )}

          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-slate-300">Essential Skills</p>
            <p className="text-xs text-cyan-200/90 leading-relaxed">{career.keySkills.join(' · ')}</p>
          </div>

          {career.recommendedCourses && career.recommendedCourses.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-blue-400" />
                <span>Recommended Courses</span>
              </p>
              <ul className="space-y-1.5">
                {career.recommendedCourses.map((c, i) => (
                  <li key={i} className="text-xs text-slate-300">
                    <span className="text-slate-100 font-medium">{c.title}</span> · {c.provider} ({c.level})
                  </li>
                ))}
              </ul>
            </div>
          )}

          {career.starterProjects && career.starterProjects.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <FolderGit2 className="w-3.5 h-3.5 text-purple-400" />
                <span>Starter Projects</span>
              </p>
              <ul className="space-y-2">
                {career.starterProjects.map((p, i) => (
                  <li key={i} className="p-2.5 rounded-lg bg-[#131C33] border border-slate-800/80 text-xs">
                    <p className="font-medium text-slate-100">{p.title}</p>
                    <p className="mt-0.5 text-slate-400">{p.summary}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="pt-2 space-y-2">
            <button
              type="button"
              disabled={switchingBranch || loading}
              onClick={() => adaptCareerFlowchart(career.title, true)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors disabled:opacity-60"
            >
              {switchingBranch ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Adapting Flowchart Pathways...</span>
                </>
              ) : (
                <>
                  <GitBranch className="w-3.5 h-3.5" />
                  <span>
                    {isCurrentTarget
                      ? 'Refresh This Pathway with AI'
                      : `Switch Flowchart to ${career.title}`}
                  </span>
                </>
              )}
            </button>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('discovery')}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#131C33] hover:bg-[#192340] border border-slate-700 text-xs font-medium text-slate-200"
              >
                <span>Compare All Paths in Simulator</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      );
    }

    if (selectedNode.kind === 'milestone') {
      const ms = profile.roadmap.find((m) => m.id === selectedNode.milestoneId);
      if (!ms) {
        return (
          <div className="text-xs text-slate-400 py-6">
            Select any stage or milestone node in the diagram to inspect details.
          </div>
        );
      }
      const matchedGap = profile.skillGaps.find((g) =>
        ms.skillsCovered.some(
          (sk) =>
            g.skill.toLowerCase().includes(sk.toLowerCase()) ||
            sk.toLowerCase().includes(g.skill.toLowerCase())
        )
      );

      return (
        <div className="space-y-5">
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className={ms.completed ? 'text-cyan-300 font-medium' : 'text-blue-300 font-medium'}>
                {ms.stage} Stage · {ms.completed ? 'Completed' : 'In Progress'}
              </span>
              <span className="font-mono-num text-slate-400">{ms.estimatedWeeks} weeks est.</span>
            </div>
            <h3 className="mt-1.5 font-display text-xl font-bold text-slate-50">{ms.title}</h3>
            <p className="mt-2 text-xs text-slate-300 leading-relaxed">{ms.description}</p>
          </div>

          <button
            type="button"
            onClick={() => handleToggleMilestone(ms.id)}
            className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium border transition-colors ${
              ms.completed
                ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-200 hover:bg-cyan-500/25'
                : 'bg-indigo-600 hover:bg-indigo-500 border-indigo-500 text-white'
            }`}
          >
            {ms.completed ? <Check className="w-4 h-4" /> : <Circle className="w-3.5 h-3.5" />}
            <span>{ms.completed ? 'Completed — Click to Reopen' : 'Mark Milestone Completed'}</span>
          </button>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-300">Skills & Prerequisites</p>
            <div className="p-3 rounded-lg bg-[#131C33] border border-slate-800 space-y-2 text-xs">
              <div>
                <span className="text-slate-400">Skills Covered: </span>
                <span className="text-cyan-200">{ms.skillsCovered.join(' · ') || 'General'}</span>
              </div>
              {ms.prerequisites.length > 0 && (
                <div>
                  <span className="text-slate-400">Prerequisites: </span>
                  <span className="text-slate-200">{ms.prerequisites.join(' · ')}</span>
                </div>
              )}
            </div>
          </div>

          {matchedGap && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-300">Recommended Resource & Proof Project</p>
              <div className="p-3.5 rounded-lg bg-[#131C33] border border-slate-800 space-y-2 text-xs">
                <div>
                  <span className="text-slate-400">Resource: </span>
                  <span className="text-slate-100">{matchedGap.recommendedResource}</span>
                </div>
                <div>
                  <span className="text-slate-400">Proof Project: </span>
                  <span className="text-purple-300">{matchedGap.proofProject}</span>
                </div>
                <div className="font-mono-num text-slate-400">
                  Est. study time: {matchedGap.estimatedHours} hrs
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setSelectedNode({ kind: 'stage', stageId: selectedNode.parentStageId })}
            className="w-full px-4 py-2 rounded-lg bg-[#131C33] hover:bg-[#192340] border border-slate-700 text-xs font-medium text-slate-200"
          >
            View Parent Stage Summary
          </button>
        </div>
      );
    }

    // Stage Inspector for all 8 stages
    const stageId: JourneyStageId = selectedNode.stageId;
    const summary = journey.stages[stageId];

    return (
      <div className="space-y-5">
        <div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono-num text-cyan-300">
              Stage {summary.stepNumber} · {summary.status === 'completed' ? 'Completed' : summary.status === 'current' ? 'Current Step' : 'Upcoming'}
            </span>
            <span className="font-mono-num text-slate-400">{summary.estimatedLabel}</span>
          </div>
          <h3 className="mt-1.5 font-display text-xl font-bold text-slate-50">{summary.title}</h3>
          <p className="mt-1 text-xs text-slate-400">{summary.metricText}</p>
        </div>

        {stageId === 'interests' && (
          <div className="space-y-4 text-xs">
            <p className="text-slate-300 leading-relaxed">{profile.careerTwin.summary}</p>
            <div className="p-3.5 rounded-lg bg-[#131C33] border border-slate-800 space-y-2">
              <div>
                <span className="text-slate-400">Interests: </span>
                <span className="text-slate-100">{profile.interests.join(' · ')}</span>
              </div>
              <div>
                <span className="text-slate-400">Strengths: </span>
                <span className="text-cyan-200">{profile.strengths.join(' · ')}</span>
              </div>
              <div>
                <span className="text-slate-400">Learning Pace: </span>
                <span className="font-mono-num text-slate-100">
                  {profile.careerTwin.weeklyHoursAvailable} hrs/week
                </span>
              </div>
            </div>
          </div>
        )}

        {stageId === 'options' && (
          <div className="space-y-3 text-xs">
            <p className="text-slate-300 leading-relaxed">
              Click any branching pathway node on the flowchart—or select below—to inspect streams, starter courses, and switch your roadmap without locking prematurely.
            </p>
            <div className="space-y-2">
              {profile.recommendedCareers.slice(0, 3).map((rec) => (
                <button
                  key={rec.id || rec.title}
                  type="button"
                  onClick={() => setSelectedNode({ kind: 'branch', career: rec })}
                  className="w-full p-3 rounded-lg bg-[#131C33] hover:bg-[#192340] border border-slate-800 text-left transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-100">{rec.title}</span>
                    <span className="font-mono-num text-cyan-300">{rec.matchPercentage}% Fit</span>
                  </div>
                  <p className="mt-1 text-slate-400 truncate">{rec.keySkills.slice(0, 3).join(' · ')}</p>
                </button>
              ))}
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('discovery')}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium"
              >
                <span>Open Career Discovery Simulator</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {stageId === 'choose' && (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-lg bg-[#131C33] border border-slate-800 space-y-1.5">
              <p className="text-slate-400">Current Decision Gate Target</p>
              <p className="text-sm font-semibold text-cyan-200">{profile.targetCareer}</p>
              <p className="text-slate-300">Stream / Major: {profile.streamOrMajor}</p>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Your target is never permanent—switch to any recommended branch above or enter a custom goal below to dynamically rebuild all downstream flowchart nodes.
            </p>
            <div className="space-y-2">
              {profile.recommendedCareers.slice(0, 3).map((rec) => {
                const active = rec.title.toLowerCase() === profile.targetCareer.toLowerCase();
                return (
                  <button
                    key={rec.id || rec.title}
                    type="button"
                    disabled={switchingBranch}
                    onClick={() => adaptCareerFlowchart(rec.title, true)}
                    className={`w-full px-3.5 py-2.5 rounded-lg border text-left flex items-center justify-between transition-colors ${
                      active
                        ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-200'
                        : 'bg-[#131C33] border-slate-800 hover:border-purple-400/60 text-slate-200'
                    }`}
                  >
                    <span className="truncate font-medium">{rec.title}</span>
                    <span className="font-mono-num shrink-0 ml-2">
                      {active ? 'Active' : 'Switch'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {stageId === 'skills' && (
          <div className="space-y-4 text-xs">
            <div className="space-y-2">
              <p className="font-semibold text-slate-300">Skill Milestones (Click to Complete)</p>
              {journey.skillMilestones.map((m) => (
                <div
                  key={m.id}
                  className="p-3 rounded-lg bg-[#131C33] border border-slate-800 flex items-start gap-2.5"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleMilestone(m.id)}
                    className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                      m.completed
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                        : 'border-slate-600 text-slate-400 hover:border-cyan-400'
                    }`}
                  >
                    {m.completed && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedNode({ kind: 'milestone', milestoneId: m.id, parentStageId: 'skills' })
                      }
                      className="text-left font-medium text-slate-100 hover:text-cyan-300"
                    >
                      {m.title}
                    </button>
                    <p className="mt-0.5 text-slate-400">
                      {m.skillsCovered.join(' · ')} · <span className="font-mono-num">{m.estimatedWeeks} wks</span>
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <p className="font-semibold text-slate-300">Key Skill Gaps & Resources</p>
              {profile.skillGaps.slice(0, 3).map((g) => (
                <div key={g.skill} className="p-2.5 rounded-lg bg-[#131C33] border border-slate-800/80">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-100">{g.skill}</span>
                    <span className="font-mono-num text-purple-300">{g.priority} · {g.estimatedHours}h</span>
                  </div>
                  <p className="mt-0.5 text-slate-400 truncate">{g.recommendedResource}</p>
                </div>
              ))}
            </div>

            {onNavigate && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('skill-gap')}
                  className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium"
                >
                  Skill Gap Analyzer
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('learning')}
                  className="px-3 py-2 rounded-lg bg-[#131C33] hover:bg-[#192340] border border-slate-700 text-slate-200 font-medium"
                >
                  Learning Hub
                </button>
              </div>
            )}
          </div>
        )}

        {stageId === 'projects' && (
          <div className="space-y-4 text-xs">
            {journey.projectMilestones.length > 0 && (
              <div className="space-y-2">
                <p className="font-semibold text-slate-300">Project Milestones (Click to Complete)</p>
                {journey.projectMilestones.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 rounded-lg bg-[#131C33] border border-slate-800 flex items-start gap-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleMilestone(m.id)}
                      className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                        m.completed
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                          : 'border-slate-600 text-slate-400 hover:border-cyan-400'
                      }`}
                    >
                      {m.completed && <Check className="w-3.5 h-3.5" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedNode({ kind: 'milestone', milestoneId: m.id, parentStageId: 'projects' })
                        }
                        className="text-left font-medium text-slate-100 hover:text-cyan-300"
                      >
                        {m.title}
                      </button>
                      <p className="mt-0.5 text-slate-400">
                        {m.skillsCovered.join(' · ')} · <span className="font-mono-num">{m.estimatedWeeks} wks</span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <p className="font-semibold text-slate-300">Your Portfolio Projects ({profile.projects.length})</p>
              {profile.projects.slice(0, 3).map((proj) => (
                <div key={proj.id} className="p-3 rounded-lg bg-[#131C33] border border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-100 truncate">{proj.title}</span>
                    <span className="text-cyan-300 shrink-0">{proj.status}</span>
                  </div>
                  <p className="mt-1 text-slate-400 line-clamp-2">{proj.summary}</p>
                </div>
              ))}
            </div>

            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium"
              >
                <span>Open Project Studio & Showcase</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {stageId === 'portfolio' && (
          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-lg bg-[#131C33] border border-slate-800 space-y-1.5">
              <p className="text-slate-400">Current Headline</p>
              <p className="text-slate-100 font-medium">{profile.professionalIdentity.headline}</p>
            </div>
            <div className="space-y-2">
              <p className="font-semibold text-slate-300">Identity & Portfolio Tasks</p>
              {profile.professionalIdentity.checklist.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleTogglePortfolioCheck(item.id)}
                  className="w-full p-2.5 rounded-lg bg-[#131C33] border border-slate-800 hover:border-cyan-400/60 flex items-start gap-2.5 text-left"
                >
                  <span
                    className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                      item.completed ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300' : 'border-slate-600'
                    }`}
                  >
                    {item.completed && <Check className="w-3 h-3" />}
                  </span>
                  <span className={item.completed ? 'text-slate-400 line-through' : 'text-slate-200'}>
                    {item.label}
                  </span>
                </button>
              ))}
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium"
              >
                <span>Open Professional Identity Studio</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {stageId === 'opportunities' && (
          <div className="space-y-4 text-xs">
            {journey.advancedMilestones.length > 0 && (
              <div className="space-y-2">
                <p className="font-semibold text-slate-300">Launch & Opportunity Milestones</p>
                {journey.advancedMilestones.map((m) => (
                  <div
                    key={m.id}
                    className="p-3 rounded-lg bg-[#131C33] border border-slate-800 flex items-start gap-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleMilestone(m.id)}
                      className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                        m.completed
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                          : 'border-slate-600 text-slate-400 hover:border-cyan-400'
                      }`}
                    >
                      {m.completed && <Check className="w-3.5 h-3.5" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-slate-100">{m.title}</p>
                      <p className="mt-0.5 text-slate-400">{m.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="p-3.5 rounded-lg bg-[#131C33] border border-slate-800 space-y-1.5">
              <p className="text-slate-400">Tracked Activity</p>
              <p className="text-slate-100 font-mono-num">
                {profile.savedOpportunityIds.length} saved · {profile.appliedOpportunityIds.length} applied
              </p>
            </div>

            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('opportunities')}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium"
              >
                <span>Explore Hackathons & Internships</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {stageId === 'ready' && (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-lg bg-[#131C33] border border-cyan-500/30 flex items-center justify-between">
              <div>
                <p className="text-slate-400">Readiness Tier</p>
                <p className="mt-0.5 text-sm font-semibold text-cyan-200">{readiness.tierLabel}</p>
              </div>
              <span className="font-mono-num text-2xl font-bold text-slate-50">
                {readiness.overallScore}%
              </span>
            </div>

            <div className="space-y-2.5">
              {readiness.pillars.map((p) => (
                <div key={p.id} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300">{p.label}</span>
                    <span className="font-mono-num text-slate-100">{p.score}/100</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-cyan-400 rounded-full" style={{ width: `${p.score}%` }} />
                  </div>
                </div>
              ))}
            </div>

            {onNavigate && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('interview')}
                  className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium"
                >
                  Mock Interview
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('readiness')}
                  className="px-3 py-2 rounded-lg bg-[#131C33] hover:bg-[#192340] border border-slate-700 text-slate-200 font-medium"
                >
                  Full Readiness Report
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header & AI Pathway Adaptation */}
      <div className="rounded-xl bg-[#0F1629] border border-slate-800/90 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-cyan-300">
              Interactive Career Flowchart · {profile.educationStage} ·{' '}
              {profile.careerTwin.weeklyHoursAvailable} hrs/week pace
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-50 [text-wrap:balance]">
              Career Journey for {profile.targetCareer}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div>
              <p className="text-xs text-slate-400">Journey Flow</p>
              <p className="font-mono-num text-lg font-semibold text-cyan-300">
                {stageCompletedCount}/{journey.stageOrder.length} stages ({flowPct}%)
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Milestones</p>
              <p className="font-mono-num text-lg font-semibold text-slate-50">
                {milestoneCompletedCount}/{profile.roadmap.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Remaining Est.</p>
              <p className="font-mono-num text-lg font-semibold text-indigo-300">
                {remainingWeeks} / {totalWeeks} wks
              </p>
            </div>
          </div>
        </div>

        <div className="h-1.5 w-full bg-slate-800/90 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 transition-all duration-300"
            style={{ width: `${Math.max(6, flowPct)}%` }}
          />
        </div>

        <form onSubmit={handleRegenerate} className="flex flex-col sm:flex-row gap-3 pt-1">
          <input
            type="text"
            value={targetInput}
            onChange={(e) => setTargetInput(e.target.value)}
            placeholder="Explore a custom career goal (e.g., UX Engineer, Data Scientist, Product Manager)..."
            className="flex-1 rounded-lg bg-[#131C33] border border-slate-700/80 px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500"
          />
          <button
            type="submit"
            disabled={loading || switchingBranch}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            <span>{loading ? 'Adapting Flowchart...' : 'Adapt Flowchart with AI'}</span>
          </button>
        </form>

        {notice && (
          <div className="p-3.5 rounded-lg bg-amber-950/40 border border-amber-500/40 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span>{notice}</span>
            <button
              type="button"
              disabled={loading}
              onClick={() => adaptCareerFlowchart(targetInput, false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-medium text-amber-100 whitespace-nowrap self-start sm:self-auto"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry with Live AI</span>
            </button>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-lg bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span>{error}</span>
            <button
              type="button"
              disabled={loading}
              onClick={() => adaptCareerFlowchart(targetInput, false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-xs font-medium text-rose-100 whitespace-nowrap self-start sm:self-auto"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}
      </div>

      {/* Flowchart Navigation, Filter & Zoom Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0F1629] border border-slate-800">
            {STAGE_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStageFilter(st)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  stageFilter === st
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleJumpToCurrentStage}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F1629] hover:bg-[#151F38] border border-slate-800 text-xs font-medium text-cyan-300 whitespace-nowrap shrink-0"
          >
            <Target className="w-3.5 h-3.5" />
            <span>Current Step</span>
          </button>
        </div>

        {/* Zoom & Canvas Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0F1629] border border-slate-800">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))))}
              aria-label="Zoom out flowchart"
              className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono-num text-xs text-slate-200 px-2 min-w-[48px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.35, Number((z + 0.1).toFixed(2))))}
              aria-label="Zoom in flowchart"
              className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={fitToViewport}
              className="px-2.5 py-1 rounded text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 whitespace-nowrap"
            >
              Fit
            </button>
          </div>

          <button
            type="button"
            onClick={() => setExpandedCanvas((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F1629] hover:bg-[#151F38] border border-slate-800 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0"
          >
            {expandedCanvas ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{expandedCanvas ? 'Split Inspector' : 'Expand Diagram'}</span>
          </button>
        </div>
      </div>

      {/* Interactive Flowchart Canvas + Node Inspector */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Flowchart Canvas */}
        <div
          className={`${
            expandedCanvas ? 'lg:col-span-12' : 'lg:col-span-8'
          } rounded-xl border border-slate-800/90 bg-[#090F1E] overflow-hidden flex flex-col`}
        >
          {/* Canvas Legend Strip (unboxed text, semantic state + shape key) */}
          <div className="px-4 py-2.5 border-b border-slate-800/80 bg-[#0B1224] flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-400">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 text-cyan-300">
                <span className="w-2.5 h-0.5 bg-cyan-400 inline-block" /> Completed Flow
              </span>
              <span className="inline-flex items-center gap-1.5 text-blue-300">
                <span className="w-2.5 h-0.5 bg-blue-400 inline-block" /> Active Step
              </span>
              <span className="inline-flex items-center gap-1.5 text-purple-300">
                <span className="w-2.5 h-0.5 bg-purple-400 inline-block" /> Career Branch
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <span className="w-2.5 h-0.5 bg-slate-600 inline-block" /> Upcoming
              </span>
            </div>
            <span className="text-slate-400">
              Click any node to inspect · Drag canvas to pan
            </span>
          </div>

          <div
            ref={viewportRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className={`relative overflow-auto p-3 sm:p-4 max-h-[760px] ${
              isPanning ? 'cursor-grabbing' : 'cursor-grab'
            }`}
            style={{
              backgroundImage: 'radial-gradient(rgba(148, 163, 184, 0.14) 1px, transparent 1px)',
              backgroundSize: '22px 22px',
            }}
          >
            <div className="mx-auto w-fit">
              <RoadmapFlowchart
                profile={profile}
                selectedNode={selectedNode}
                zoom={zoom}
                highlightStageFilter={stageFilter}
                onSelectNode={setSelectedNode}
                onToggleMilestone={handleToggleMilestone}
              />
            </div>
          </div>
        </div>

        {/* Sticky Node Details Inspector */}
        <aside
          className={`${
            expandedCanvas ? 'lg:col-span-12' : 'lg:col-span-4 lg:sticky lg:top-6'
          } rounded-xl bg-[#0F1629] border border-slate-800/90 p-5`}
        >
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-3 mb-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
              <Compass className="w-3.5 h-3.5 text-cyan-400" />
              <span>Node Details & Actions</span>
            </div>
            <span className="font-mono-num text-[11px] text-slate-500">
              {selectedNode.kind === 'stage'
                ? `${journey.stages[selectedNode.stageId].stepNumber} / 08`
                : selectedNode.kind === 'branch'
                ? 'Branch'
                : 'Milestone'}
            </span>
          </div>

          {renderInspectorContent()}
        </aside>
      </div>
    </div>
  );
};
