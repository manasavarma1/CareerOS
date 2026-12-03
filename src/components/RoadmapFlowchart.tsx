import React, { useMemo } from 'react';
import {
  Award,
  Briefcase,
  Check,
  Compass,
  FolderGit2,
  GitBranch,
  Layers,
  Sparkles,
  UserCheck,
  Wrench,
} from 'lucide-react';
import type { CareerRecommendation, RoadmapMilestone, StudentProfile } from '../types/career';
import { computeReadiness } from '../utils/readiness';

export type JourneyStageId =
  | 'interests'
  | 'options'
  | 'choose'
  | 'skills'
  | 'projects'
  | 'portfolio'
  | 'opportunities'
  | 'ready';

export type NodeStatus = 'completed' | 'current' | 'upcoming';

export type SelectedFlowNode =
  | { kind: 'stage'; stageId: JourneyStageId }
  | { kind: 'branch'; career: CareerRecommendation }
  | { kind: 'milestone'; milestoneId: string; parentStageId: 'skills' | 'projects' | 'opportunities' };

export interface StageSummary {
  id: JourneyStageId;
  stepNumber: string;
  title: string;
  subtitle: string;
  status: NodeStatus;
  metricText: string;
  estimatedLabel: string;
}

interface RoadmapFlowchartProps {
  profile: StudentProfile;
  selectedNode: SelectedFlowNode;
  zoom: number;
  highlightStageFilter: 'All' | 'Beginner' | 'Intermediate' | 'Advanced';
  onSelectNode: (node: SelectedFlowNode) => void;
  onToggleMilestone: (milestoneId: string) => void;
}

const CANVAS_W = 1040;

export function buildJourneyStages(profile: StudentProfile): {
  stages: Record<JourneyStageId, StageSummary>;
  stageOrder: JourneyStageId[];
  currentStageId: JourneyStageId;
  skillMilestones: RoadmapMilestone[];
  projectMilestones: RoadmapMilestone[];
  advancedMilestones: RoadmapMilestone[];
  readinessScore: number;
} {
  const readiness = computeReadiness(profile);
  const beginner = profile.roadmap.filter((m) => m.stage === 'Beginner');
  const intermediate = profile.roadmap.filter((m) => m.stage === 'Intermediate');
  const advanced = profile.roadmap.filter((m) => m.stage === 'Advanced');

  const skillMilestones = beginner.length > 0 ? beginner.slice(0, 3) : profile.roadmap.slice(0, 1);
  const overflowFromBeginner = beginner.length > 3 ? beginner.slice(3) : [];
  const projectMilestones = [...overflowFromBeginner, ...intermediate].slice(0, 3);
  const advancedMilestones = advanced.slice(0, 2);

  const checklistDone = profile.professionalIdentity.checklist.filter((c) => c.completed).length;
  const checklistTotal = profile.professionalIdentity.checklist.length;
  const completedProjectsCount = profile.projects.filter((p) => p.status === 'Completed').length;

  const rawCompletion: Record<JourneyStageId, boolean> = {
    interests: profile.onboardingCompleted || profile.interests.length > 0,
    options: profile.recommendedCareers.length > 0,
    choose: Boolean(profile.targetCareer && profile.targetCareer.toLowerCase() !== 'undecided'),
    skills:
      skillMilestones.length > 0
        ? skillMilestones.every((m) => m.completed)
        : profile.skillGaps.filter((g) => g.status === 'existing').length >= 2,
    projects:
      (projectMilestones.length > 0 ? projectMilestones.every((m) => m.completed) : true) &&
      (completedProjectsCount >= 1 || projectMilestones.length > 0),
    portfolio:
      checklistTotal > 0 ? checklistDone >= Math.ceil(checklistTotal * 0.6) : Boolean(profile.professionalIdentity.githubUsername),
    opportunities:
      (advancedMilestones.length > 0 ? advancedMilestones.every((m) => m.completed) : true) &&
      (profile.appliedOpportunityIds.length > 0 || (advancedMilestones.length > 0 && advancedMilestones.every((m) => m.completed))),
    ready: readiness.overallScore >= 80,
  };

  // Determine first incomplete stage in journey order as "current"
  const stageOrder: JourneyStageId[] = [
    'interests',
    'options',
    'choose',
    'skills',
    'projects',
    'portfolio',
    'opportunities',
    'ready',
  ];

  let currentStageId: JourneyStageId = 'ready';
  let foundCurrent = false;
  const statusMap = {} as Record<JourneyStageId, NodeStatus>;

  for (const id of stageOrder) {
    if (!foundCurrent && !rawCompletion[id]) {
      statusMap[id] = 'current';
      currentStageId = id;
      foundCurrent = true;
    } else if (!foundCurrent && rawCompletion[id]) {
      statusMap[id] = 'completed';
    } else {
      statusMap[id] = rawCompletion[id] ? 'completed' : 'upcoming';
    }
  }
  if (!foundCurrent) {
    statusMap.ready = 'completed';
    currentStageId = 'ready';
  }

  const skillWeeks = skillMilestones.reduce((s, m) => s + m.estimatedWeeks, 0) || 4;
  const projectWeeks = projectMilestones.reduce((s, m) => s + m.estimatedWeeks, 0) || 4;
  const advWeeks = advancedMilestones.reduce((s, m) => s + m.estimatedWeeks, 0) || 3;

  const stages: Record<JourneyStageId, StageSummary> = {
    interests: {
      id: 'interests',
      stepNumber: '01',
      title: 'Discover Your Interests',
      subtitle: profile.careerTwin.archetype,
      status: statusMap.interests,
      metricText: `${profile.interests.length} interests · ${profile.strengths.length} strengths`,
      estimatedLabel: 'Week 1',
    },
    options: {
      id: 'options',
      stepNumber: '02',
      title: 'Explore Career Options',
      subtitle: `${profile.recommendedCareers.length} AI-matched pathways`,
      status: statusMap.options,
      metricText: 'Compare streams & roles',
      estimatedLabel: 'Week 1-2',
    },
    choose: {
      id: 'choose',
      stepNumber: '03',
      title: 'Choose Your Career Path',
      subtitle: profile.targetCareer || 'Select a target branch',
      status: statusMap.choose,
      metricText: profile.streamOrMajor,
      estimatedLabel: 'Decision Gate',
    },
    skills: {
      id: 'skills',
      stepNumber: '04',
      title: 'Build Essential Skills',
      subtitle: `${skillMilestones.filter((m) => m.completed).length}/${skillMilestones.length} skill milestones done`,
      status: statusMap.skills,
      metricText: `${profile.skillGaps.filter((g) => g.status !== 'existing').length} skill gaps active`,
      estimatedLabel: `${skillWeeks} wks est.`,
    },
    projects: {
      id: 'projects',
      stepNumber: '05',
      title: 'Complete Practical Projects',
      subtitle: `${completedProjectsCount}/${profile.projects.length} portfolio builds shipped`,
      status: statusMap.projects,
      metricText: `${projectMilestones.filter((m) => m.completed).length}/${projectMilestones.length} milestones done`,
      estimatedLabel: `${projectWeeks} wks est.`,
    },
    portfolio: {
      id: 'portfolio',
      stepNumber: '06',
      title: 'Build Your Portfolio',
      subtitle: `${checklistDone}/${checklistTotal} identity checks`,
      status: statusMap.portfolio,
      metricText: profile.professionalIdentity.githubUsername
        ? `github.com/${profile.professionalIdentity.githubUsername}`
        : 'GitHub & LinkedIn setup',
      estimatedLabel: '2 wks est.',
    },
    opportunities: {
      id: 'opportunities',
      stepNumber: '07',
      title: 'Explore Hackathons & Internships',
      subtitle: `${profile.savedOpportunityIds.length} saved · ${profile.appliedOpportunityIds.length} applied`,
      status: statusMap.opportunities,
      metricText:
        advancedMilestones.length > 0
          ? `${advancedMilestones.filter((m) => m.completed).length}/${advancedMilestones.length} prep tracks`
          : 'Live applications',
      estimatedLabel: `${advWeeks} wks est.`,
    },
    ready: {
      id: 'ready',
      stepNumber: '08',
      title: 'Become Career Ready',
      subtitle: `${readiness.tierLabel} · ${readiness.overallScore}/100`,
      status: statusMap.ready,
      metricText: `${profile.interviewHistory.length} mock interviews logged`,
      estimatedLabel: 'Target Goal',
    },
  };

  return {
    stages,
    stageOrder,
    currentStageId,
    skillMilestones,
    projectMilestones,
    advancedMilestones,
    readinessScore: readiness.overallScore,
  };
}

function edgeStroke(state: NodeStatus | 'branch-active' | 'branch-alt') {
  switch (state) {
    case 'completed':
      return {
        stroke: '#22D3EE', // Cyan
        marker: 'url(#arrow-cyan)',
        filter: 'url(#glow-cyan)',
        animated: true,
        dashed: false,
      };
    case 'current':
      return {
        stroke: '#60A5FA', // Blue
        marker: 'url(#arrow-blue)',
        filter: 'url(#glow-blue)',
        animated: true,
        dashed: true,
      };
    case 'branch-active':
      return {
        stroke: '#22D3EE',
        marker: 'url(#arrow-cyan)',
        filter: 'url(#glow-cyan)',
        animated: true,
        dashed: false,
      };
    case 'branch-alt':
      return {
        stroke: '#A855F7', // Purple
        marker: 'url(#arrow-purple)',
        filter: undefined,
        animated: false,
        dashed: true,
      };
    default:
      return {
        stroke: '#334155',
        marker: 'url(#arrow-slate)',
        filter: undefined,
        animated: false,
        dashed: true,
      };
  }
}

function statusColors(status: NodeStatus, selected: boolean) {
  if (selected) {
    return {
      fill: '#131F3D',
      stroke: '#22D3EE',
      strokeWidth: 2.2,
      filter: 'url(#glow-cyan)',
      labelColor: 'text-cyan-300',
      badgeText: 'Selected',
    };
  }
  if (status === 'completed') {
    return {
      fill: '#0E1C2F',
      stroke: '#06B6D4',
      strokeWidth: 1.6,
      filter: undefined,
      labelColor: 'text-cyan-300',
      badgeText: 'Completed',
    };
  }
  if (status === 'current') {
    return {
      fill: '#131D3A',
      stroke: '#3B82F6',
      strokeWidth: 2,
      filter: 'url(#glow-blue)',
      labelColor: 'text-blue-300',
      badgeText: 'Current Step',
    };
  }
  return {
    fill: '#0D1426',
    stroke: '#28354E',
    strokeWidth: 1.3,
    filter: undefined,
    labelColor: 'text-slate-400',
    badgeText: 'Upcoming',
  };
}

export const RoadmapFlowchart: React.FC<RoadmapFlowchartProps> = ({
  profile,
  selectedNode,
  zoom,
  highlightStageFilter,
  onSelectNode,
  onToggleMilestone,
}) => {
  const computed = useMemo(() => buildJourneyStages(profile), [profile]);
  const { stages, skillMilestones, projectMilestones, advancedMilestones } = computed;

  const branches = profile.recommendedCareers.slice(0, 3);
  const branchCenters = useMemo(() => {
    if (branches.length === 1) return [{ x: 520, w: 300 }];
    if (branches.length === 2) return [{ x: 325, w: 288 }, { x: 715, w: 288 }];
    return [
      { x: 180, w: 274 },
      { x: 520, w: 274 },
      { x: 860, w: 274 },
    ];
  }, [branches.length]);

  // Dynamic Row Geometry (keeps all SVG ports 100% locked regardless of milestone count)
  const s1 = { x: 520, y: 28, w: 316, h: 76 };
  const s2 = { x: 520, y: 146, w: 324, h: 76 };
  const branchTop = 272;
  const branchH = 96;
  const s3 = { x: 520, y: 416, w: 364, h: 118 }; // Diamond Decision Node

  const msNodeW = 446;
  const msNodeH = 74;
  const msGap = 14;
  const msCenterX = 762; // spans 539..985

  const row5Count = Math.max(1, skillMilestones.length);
  const row5H = Math.max(108, row5Count * msNodeH + (row5Count - 1) * msGap);
  const row5Top = 576;
  const s4 = { x: 236, cy: row5Top + row5H / 2, w: 312, h: 96 };

  const row6Count = Math.max(1, projectMilestones.length);
  const row6H = Math.max(108, row6Count * msNodeH + (row6Count - 1) * msGap);
  const row6Top = row5Top + row5H + 54;
  const s5 = { x: 236, cy: row6Top + row6H / 2, w: 312, h: 96 };

  const row7Top = row6Top + row6H + 62;
  const row7H = 98;
  const row7Cy = row7Top + row7H / 2;

  const s6 = { x: 180, y: row7Top, w: 276, h: row7H };
  const s7 = { x: 520, y: row7Top, w: 276, h: row7H };
  const s8 = { x: 860, y: row7Top, w: 276, h: row7H };

  const advTop = row7Top + row7H + 46;
  const advH = 72;
  const advGap = 14;
  const hasAdv = advancedMilestones.length > 0;
  const totalCanvasH = hasAdv
    ? advTop + advancedMilestones.length * advH + (advancedMilestones.length - 1) * advGap + 36
    : row7Top + row7H + 44;

  const isStageSelected = (id: JourneyStageId) =>
    selectedNode.kind === 'stage' && selectedNode.stageId === id;

  const isDimmedByFilter = (stageKind: 'Beginner' | 'Intermediate' | 'Advanced' | 'Core') => {
    if (highlightStageFilter === 'All') return false;
    if (stageKind === 'Core') return false;
    return highlightStageFilter !== stageKind;
  };

  // Connector Renderer Helper
  const renderConnector = (
    key: string,
    d: string,
    state: NodeStatus | 'branch-active' | 'branch-alt'
  ) => {
    const style = edgeStroke(state);
    return (
      <g key={key}>
        {style.animated && (
          <path
            d={d}
            fill="none"
            stroke={style.stroke}
            strokeWidth={5}
            strokeOpacity={0.14}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
        <path
          d={d}
          fill="none"
          stroke={style.stroke}
          strokeWidth={style.animated ? 2.2 : 1.5}
          strokeDasharray={style.dashed ? '6 5' : undefined}
          strokeLinecap="round"
          strokeLinejoin="round"
          markerEnd={style.marker}
          filter={style.filter}
          className={style.animated ? 'animate-flow-dash' : undefined}
          style={style.animated ? { strokeDasharray: style.dashed ? '8 6' : '10 4' } : undefined}
        />
      </g>
    );
  };

  const renderLineNoArrow = (
    key: string,
    d: string,
    state: NodeStatus | 'branch-active' | 'branch-alt'
  ) => {
    const style = edgeStroke(state);
    return (
      <path
        key={key}
        d={d}
        fill="none"
        stroke={style.stroke}
        strokeWidth={style.animated ? 2.1 : 1.4}
        strokeDasharray={style.dashed ? '6 5' : undefined}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={style.animated ? 'animate-flow-dash' : undefined}
        style={style.animated ? { strokeDasharray: '10 4' } : undefined}
      />
    );
  };

  const renderStageIcon = (id: JourneyStageId, className = 'w-4 h-4') => {
    switch (id) {
      case 'interests':
        return <Sparkles className={className} />;
      case 'options':
        return <GitBranch className={className} />;
      case 'choose':
        return <Compass className={className} />;
      case 'skills':
        return <Wrench className={className} />;
      case 'projects':
        return <Layers className={className} />;
      case 'portfolio':
        return <FolderGit2 className={className} />;
      case 'opportunities':
        return <Briefcase className={className} />;
      case 'ready':
        return <Award className={className} />;
    }
  };

  return (
    <div
      className="relative select-none"
      style={{
        width: CANVAS_W * zoom,
        height: totalCanvasH * zoom,
      }}
    >
      <div
        className="origin-top-left transition-transform duration-150 ease-out"
        style={{
          width: CANVAS_W,
          height: totalCanvasH,
          transform: `scale(${zoom})`,
        }}
      >
        {/* Background SVG Layer: Connectors, Arrows, Brackets & Flowchart Geometric Shapes */}
        <svg
          width={CANVAS_W}
          height={totalCanvasH}
          viewBox={`0 0 ${CANVAS_W} ${totalCanvasH}`}
          className="absolute inset-0 pointer-events-none"
        >
          <defs>
            <filter id="glow-cyan" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="glow-blue" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <marker id="arrow-cyan" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#22D3EE" />
            </marker>
            <marker id="arrow-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#60A5FA" />
            </marker>
            <marker id="arrow-purple" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#A855F7" />
            </marker>
            <marker id="arrow-slate" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 9 5 L 0 9 z" fill="#475569" />
            </marker>
          </defs>

          {/* 1 -> 2 Connector */}
          {renderConnector(
            'e-1-2',
            `M ${s1.x} ${s1.y + s1.h} L ${s2.x} ${s2.y - 3}`,
            stages.interests.status === 'completed' ? 'completed' : 'current'
          )}

          {/* 2 -> Branching Career Option Bracket Connectors */}
          {branches.length > 0 ? (
            <>
              {renderLineNoArrow(
                'e-2-stem',
                `M ${s2.x} ${s2.y + s2.h} L ${s2.x} ${s2.y + s2.h + 20}`,
                stages.options.status === 'completed' ? 'completed' : 'upcoming'
              )}
              {branches.map((career, idx) => {
                const bc = branchCenters[idx];
                const isTarget = career.title.toLowerCase() === profile.targetCareer.toLowerCase();
                const forkY = s2.y + s2.h + 20;
                const d =
                  Math.abs(bc.x - s2.x) < 2
                    ? `M ${s2.x} ${forkY} L ${bc.x} ${branchTop - 3}`
                    : `M ${s2.x} ${forkY} L ${bc.x > s2.x ? bc.x - 12 : bc.x + 12} ${forkY} Q ${bc.x} ${forkY} ${bc.x} ${forkY + 12} L ${bc.x} ${branchTop - 3}`;
                return renderConnector(`e-2-b-${idx}`, d, isTarget ? 'branch-active' : 'branch-alt');
              })}

              {/* Converging Bracket Connectors -> Stage 3 Diamond */}
              {branches.map((career, idx) => {
                const bc = branchCenters[idx];
                const isTarget = career.title.toLowerCase() === profile.targetCareer.toLowerCase();
                const bottomY = branchTop + branchH;
                const joinY = bottomY + 22;
                const d =
                  Math.abs(bc.x - s3.x) < 2
                    ? `M ${bc.x} ${bottomY} L ${s3.x} ${s3.y - 4}`
                    : `M ${bc.x} ${bottomY} L ${bc.x} ${joinY - 10} Q ${bc.x} ${joinY} ${bc.x < s3.x ? bc.x + 12 : bc.x - 12} ${joinY} L ${s3.x} ${joinY} L ${s3.x} ${s3.y - 4}`;
                return renderConnector(`e-b-3-${idx}`, d, isTarget ? 'branch-active' : 'branch-alt');
              })}
            </>
          ) : (
            renderConnector(
              'e-2-3-direct',
              `M ${s2.x} ${s2.y + s2.h} L ${s3.x} ${s3.y - 4}`,
              stages.options.status === 'completed' ? 'completed' : 'upcoming'
            )
          )}

          {/* 3 (Diamond) -> 4 (Skills) Connector */}
          {renderConnector(
            'e-3-4',
            `M ${s3.x} ${s3.y + s3.h} L ${s3.x} ${s3.y + s3.h + 18} Q ${s3.x} ${s3.y + s3.h + 28} ${s3.x - 14} ${s3.y + s3.h + 28} L ${s4.x + 14} ${s3.y + s3.h + 28} Q ${s4.x} ${s3.y + s3.h + 28} ${s4.x} ${s3.y + s3.h + 38} L ${s4.x} ${s4.cy - s4.h / 2 - 3}`,
            stages.choose.status === 'completed'
              ? stages.skills.status === 'completed'
                ? 'completed'
                : 'current'
              : 'upcoming'
          )}

          {/* Stage 4 Rightward Bracket Connectors -> AI Skill Milestones */}
          {(() => {
            const portX = s4.x + s4.w / 2;
            const spineX = portX + 68;
            const targetLeftX = msCenterX - msNodeW / 2 - 4;
            const dStem = `M ${portX} ${s4.cy} L ${spineX} ${s4.cy}`;
            const anyDone = skillMilestones.some((m) => m.completed);
            return (
              <g>
                {renderLineNoArrow('e-4-ms-stem', dStem, anyDone ? 'completed' : stages.skills.status)}
                {skillMilestones.map((m, idx) => {
                  const my = row5Top + idx * (msNodeH + msGap) + msNodeH / 2;
                  const pathD =
                    Math.abs(my - s4.cy) < 2
                      ? `M ${spineX} ${s4.cy} L ${targetLeftX} ${my}`
                      : `M ${spineX} ${s4.cy} L ${spineX} ${my > s4.cy ? my - 10 : my + 10} Q ${spineX} ${my} ${spineX + 10} ${my} L ${targetLeftX} ${my}`;
                  return renderConnector(
                    `e-4-ms-${m.id}`,
                    pathD,
                    m.completed ? 'completed' : stages.skills.status === 'current' ? 'current' : 'upcoming'
                  );
                })}
              </g>
            );
          })()}

          {/* 4 -> 5 Main Spine Connector */}
          {renderConnector(
            'e-4-5',
            `M ${s4.x} ${s4.cy + s4.h / 2} L ${s5.x} ${s5.cy - s5.h / 2 - 3}`,
            stages.skills.status === 'completed'
              ? stages.projects.status === 'completed'
                ? 'completed'
                : 'current'
              : 'upcoming'
          )}

          {/* Stage 5 Rightward Bracket Connectors -> AI Project Milestones */}
          {projectMilestones.length > 0 &&
            (() => {
              const portX = s5.x + s5.w / 2;
              const spineX = portX + 68;
              const targetLeftX = msCenterX - msNodeW / 2 - 4;
              const dStem = `M ${portX} ${s5.cy} L ${spineX} ${s5.cy}`;
              const anyDone = projectMilestones.some((m) => m.completed);
              return (
                <g>
                  {renderLineNoArrow('e-5-ms-stem', dStem, anyDone ? 'completed' : stages.projects.status)}
                  {projectMilestones.map((m, idx) => {
                    const my = row6Top + idx * (msNodeH + msGap) + msNodeH / 2;
                    const pathD =
                      Math.abs(my - s5.cy) < 2
                        ? `M ${spineX} ${s5.cy} L ${targetLeftX} ${my}`
                        : `M ${spineX} ${s5.cy} L ${spineX} ${my > s5.cy ? my - 10 : my + 10} Q ${spineX} ${my} ${spineX + 10} ${my} L ${targetLeftX} ${my}`;
                    return renderConnector(
                      `e-5-ms-${m.id}`,
                      pathD,
                      m.completed ? 'completed' : stages.projects.status === 'current' ? 'current' : 'upcoming'
                    );
                  })}
                </g>
              );
            })()}

          {/* 5 -> 6 Orthogonal Step-Left Connector */}
          {renderConnector(
            'e-5-6',
            `M ${s5.x} ${s5.cy + s5.h / 2} L ${s5.x} ${row7Top - 26} Q ${s5.x} ${row7Top - 16} ${s5.x - 10} ${row7Top - 16} L ${s6.x + 10} ${row7Top - 16} Q ${s6.x} ${row7Top - 16} ${s6.x} ${row7Top - 6} L ${s6.x} ${s6.y - 3}`,
            stages.projects.status === 'completed'
              ? stages.portfolio.status === 'completed'
                ? 'completed'
                : 'current'
              : 'upcoming'
          )}

          {/* 6 -> 7 Horizontal Animated Arrow */}
          {renderConnector(
            'e-6-7',
            `M ${s6.x + s6.w / 2} ${row7Cy} L ${s7.x - s7.w / 2 - 4} ${row7Cy}`,
            stages.portfolio.status === 'completed'
              ? stages.opportunities.status === 'completed'
                ? 'completed'
                : 'current'
              : 'upcoming'
          )}

          {/* 7 -> 8 Horizontal Animated Arrow */}
          {renderConnector(
            'e-7-8',
            `M ${s7.x + s7.w / 2} ${row7Cy} L ${s8.x - s8.w / 2 - 4} ${row7Cy}`,
            stages.opportunities.status === 'completed'
              ? stages.ready.status === 'completed'
                ? 'completed'
                : 'current'
              : 'upcoming'
          )}

          {/* 7 -> Advanced Milestones Downward Bracket */}
          {hasAdv &&
            (() => {
              const startY = row7Top + row7H;
              const leftSpineX = s7.x - 160;
              const targetLeftX = s7.x - 120;
              return (
                <g>
                  {advancedMilestones.map((m, idx) => {
                    const cy = advTop + idx * (advH + advGap) + advH / 2;
                    const d = `M ${s7.x} ${startY} L ${s7.x} ${startY + 18} L ${leftSpineX + 10} ${startY + 18} Q ${leftSpineX} ${startY + 18} ${leftSpineX} ${startY + 28} L ${leftSpineX} ${cy - 10} Q ${leftSpineX} ${cy} ${leftSpineX + 10} ${cy} L ${targetLeftX - 4} ${cy}`;
                    return renderConnector(
                      `e-7-adv-${m.id}`,
                      d,
                      m.completed ? 'completed' : stages.opportunities.status === 'current' ? 'current' : 'upcoming'
                    );
                  })}
                </g>
              );
            })()}

          {/* === FLOWCHART GEOMETRIC NODE BACKGROUNDS === */}

          {/* Stage 01: Terminal Capsule */}
          {(() => {
            const c = statusColors(stages.interests.status, isStageSelected('interests'));
            return (
              <rect
                x={s1.x - s1.w / 2}
                y={s1.y}
                width={s1.w}
                height={s1.h}
                rx={38}
                fill={c.fill}
                stroke={c.stroke}
                strokeWidth={c.strokeWidth}
                filter={c.filter}
              />
            );
          })()}

          {/* Stage 02: Chamfered Hexagon Process Node */}
          {(() => {
            const c = statusColors(stages.options.status, isStageSelected('options'));
            const x1 = s2.x - s2.w / 2;
            const x2 = s2.x + s2.w / 2;
            const y1 = s2.y;
            const y2 = s2.y + s2.h;
            const ym = s2.y + s2.h / 2;
            const cut = 22;
            return (
              <polygon
                points={`${x1 + cut},${y1} ${x2 - cut},${y1} ${x2},${ym} ${x2 - cut},${y2} ${x1 + cut},${y2} ${x1},${ym}`}
                fill={c.fill}
                stroke={c.stroke}
                strokeWidth={c.strokeWidth}
                filter={c.filter}
              />
            );
          })()}

          {/* Career Branch Nodes: Parallelogram / Slanted Pathway Nodes */}
          {branches.map((career, idx) => {
            const bc = branchCenters[idx];
            const isTarget = career.title.toLowerCase() === profile.targetCareer.toLowerCase();
            const isSel =
              selectedNode.kind === 'branch' &&
              selectedNode.career.title.toLowerCase() === career.title.toLowerCase();
            const x1 = bc.x - bc.w / 2;
            const x2 = bc.x + bc.w / 2;
            const y1 = branchTop;
            const y2 = branchTop + branchH;
            const skew = 14;
            return (
              <polygon
                key={`shape-b-${career.id || idx}`}
                points={`${x1 + skew},${y1} ${x2},${y1} ${x2 - skew},${y2} ${x1},${y2}`}
                fill={isTarget ? '#101F38' : '#0E1428'}
                stroke={isSel ? '#22D3EE' : isTarget ? '#06B6D4' : '#7C3AED'}
                strokeWidth={isSel ? 2.2 : isTarget ? 1.8 : 1.3}
                strokeDasharray={isTarget ? undefined : '5 3'}
                filter={isSel || isTarget ? 'url(#glow-cyan)' : undefined}
              />
            );
          })}

          {/* Stage 03: Diamond Decision Node */}
          {(() => {
            const c = statusColors(stages.choose.status, isStageSelected('choose'));
            const cx = s3.x;
            const cy = s3.y + s3.h / 2;
            const hw = s3.w / 2;
            const hh = s3.h / 2;
            return (
              <polygon
                points={`${cx},${cy - hh} ${cx + hw},${cy} ${cx},${cy + hh} ${cx - hw},${cy}`}
                fill={c.fill}
                stroke={c.stroke}
                strokeWidth={c.strokeWidth}
                filter={c.filter}
              />
            );
          })()}

          {/* Stage 04: Chamfered Engineering Node */}
          {(() => {
            const c = statusColors(stages.skills.status, isStageSelected('skills'));
            const x1 = s4.x - s4.w / 2;
            const x2 = s4.x + s4.w / 2;
            const y1 = s4.cy - s4.h / 2;
            const y2 = s4.cy + s4.h / 2;
            const ch = 16;
            return (
              <polygon
                points={`${x1 + ch},${y1} ${x2 - ch},${y1} ${x2},${y1 + ch} ${x2},${y2 - ch} ${x2 - ch},${y2} ${x1 + ch},${y2} ${x1},${y2 - ch} ${x1},${y1 + ch}`}
                fill={c.fill}
                stroke={c.stroke}
                strokeWidth={c.strokeWidth}
                filter={c.filter}
              />
            );
          })()}

          {/* Stage 05: Chamfered Engineering Node */}
          {(() => {
            const c = statusColors(stages.projects.status, isStageSelected('projects'));
            const x1 = s5.x - s5.w / 2;
            const x2 = s5.x + s5.w / 2;
            const y1 = s5.cy - s5.h / 2;
            const y2 = s5.cy + s5.h / 2;
            const ch = 16;
            return (
              <polygon
                points={`${x1 + ch},${y1} ${x2 - ch},${y1} ${x2},${y1 + ch} ${x2},${y2 - ch} ${x2 - ch},${y2} ${x1 + ch},${y2} ${x1},${y2 - ch} ${x1},${y1 + ch}`}
                fill={c.fill}
                stroke={c.stroke}
                strokeWidth={c.strokeWidth}
                filter={c.filter}
              />
            );
          })()}

          {/* Stage 06: Curved-Bottom Document Flowchart Symbol */}
          {(() => {
            const c = statusColors(stages.portfolio.status, isStageSelected('portfolio'));
            const x1 = s6.x - s6.w / 2;
            const x2 = s6.x + s6.w / 2;
            const y1 = s6.y;
            const y2 = s6.y + s6.h;
            const midX = s6.x;
            const d = `M ${x1 + 12} ${y1} L ${x2 - 12} ${y1} Q ${x2} ${y1} ${x2} ${y1 + 12} L ${x2} ${y2 - 12} Q ${midX + s6.w * 0.25} ${y2 - 24} ${midX} ${y2 - 10} Q ${midX - s6.w * 0.25} ${y2 + 4} ${x1} ${y2 - 10} L ${x1} ${y1 + 12} Q ${x1} ${y1} ${x1 + 12} ${y1} Z`;
            return (
              <path
                d={d}
                fill={c.fill}
                stroke={c.stroke}
                strokeWidth={c.strokeWidth}
                filter={c.filter}
              />
            );
          })()}

          {/* Stage 07: Double-Struck Subroutine Node */}
          {(() => {
            const c = statusColors(stages.opportunities.status, isStageSelected('opportunities'));
            const x1 = s7.x - s7.w / 2;
            const y1 = s7.y;
            return (
              <g filter={c.filter}>
                <rect
                  x={x1}
                  y={y1}
                  width={s7.w}
                  height={s7.h}
                  rx={12}
                  fill={c.fill}
                  stroke={c.stroke}
                  strokeWidth={c.strokeWidth}
                />
                <line x1={x1 + 14} y1={y1} x2={x1 + 14} y2={y1 + s7.h} stroke={c.stroke} strokeOpacity={0.55} strokeWidth={1.2} />
                <line x1={x1 + s7.w - 14} y1={y1} x2={x1 + s7.w - 14} y2={y1 + s7.h} stroke={c.stroke} strokeOpacity={0.55} strokeWidth={1.2} />
              </g>
            );
          })()}

          {/* Stage 08: Octagonal Goal Terminal */}
          {(() => {
            const c = statusColors(stages.ready.status, isStageSelected('ready'));
            const x1 = s8.x - s8.w / 2;
            const x2 = s8.x + s8.w / 2;
            const y1 = s8.y;
            const y2 = s8.y + s8.h;
            const ch = 22;
            return (
              <polygon
                points={`${x1 + ch},${y1} ${x2 - ch},${y1} ${x2},${y1 + ch} ${x2},${y2 - ch} ${x2 - ch},${y2} ${x1 + ch},${y2} ${x1},${y2 - ch} ${x1},${y1 + ch}`}
                fill={c.fill}
                stroke={c.stroke}
                strokeWidth={c.strokeWidth}
                filter={c.filter}
              />
            );
          })()}
        </svg>

        {/* === INTERACTIVE HTML NODE OVERLAYS (100% Aligned to SVG Shapes) === */}

        {/* Stage 01 Button */}
        <button
          type="button"
          onClick={() => onSelectNode({ kind: 'stage', stageId: 'interests' })}
          style={{ left: s1.x - s1.w / 2, top: s1.y, width: s1.w, height: s1.h }}
          className="absolute px-6 flex items-center gap-3 text-left rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 cursor-pointer group"
        >
          <span
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border ${
              stages.interests.status === 'completed'
                ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300'
                : 'bg-blue-500/15 border-blue-400/50 text-blue-300'
            }`}
          >
            {stages.interests.status === 'completed' ? <Check className="w-4 h-4" /> : renderStageIcon('interests')}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-mono-num text-cyan-300">01 · Start</span>
              <span className="text-slate-400 truncate">{stages.interests.estimatedLabel}</span>
            </div>
            <p className="font-display text-sm font-semibold text-slate-50 truncate group-hover:text-cyan-200 transition-colors">
              {stages.interests.title}
            </p>
            <p className="text-[11px] text-slate-400 truncate">{stages.interests.subtitle}</p>
          </div>
        </button>

        {/* Stage 02 Button */}
        <button
          type="button"
          onClick={() => onSelectNode({ kind: 'stage', stageId: 'options' })}
          style={{ left: s2.x - s2.w / 2, top: s2.y, width: s2.w, height: s2.h }}
          className="absolute px-8 flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 cursor-pointer group"
        >
          <span className="w-8 h-8 rounded-lg bg-violet-500/15 border border-violet-400/40 text-violet-300 flex items-center justify-center shrink-0">
            {renderStageIcon('options')}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-mono-num text-violet-300">02 · Branching</span>
              <span className="text-slate-400 truncate">{stages.options.estimatedLabel}</span>
            </div>
            <p className="font-display text-sm font-semibold text-slate-50 truncate group-hover:text-cyan-200 transition-colors">
              {stages.options.title}
            </p>
            <p className="text-[11px] text-slate-400 truncate">{stages.options.subtitle}</p>
          </div>
        </button>

        {/* Career Branch Nodes */}
        {branches.map((career, idx) => {
          const bc = branchCenters[idx];
          const isTarget = career.title.toLowerCase() === profile.targetCareer.toLowerCase();
          return (
            <button
              key={`btn-branch-${career.id || idx}`}
              type="button"
              onClick={() => onSelectNode({ kind: 'branch', career })}
              style={{ left: bc.x - bc.w / 2 + 12, top: branchTop + 4, width: bc.w - 24, height: branchH - 8 }}
              className="absolute px-4 py-2 flex flex-col justify-center text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className={isTarget ? 'text-cyan-300 font-medium' : 'text-purple-300'}>
                  {isTarget ? 'Active Path' : `Option 0${idx + 1}`}
                </span>
                <span className="font-mono-num text-slate-200 font-semibold">
                  {career.matchPercentage}% Fit
                </span>
              </div>
              <p className="mt-0.5 font-display text-sm font-semibold text-slate-50 truncate group-hover:text-cyan-200 transition-colors">
                {career.title}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400 truncate">
                {career.domain} · {career.avgTimelineMonths} mo ramp
              </p>
            </button>
          );
        })}

        {/* Stage 03 Diamond Decision Button */}
        <button
          type="button"
          onClick={() => onSelectNode({ kind: 'stage', stageId: 'choose' })}
          style={{ left: s3.x - 110, top: s3.y + 14, width: 220, height: s3.h - 28 }}
          className="absolute px-3 flex flex-col items-center justify-center text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 cursor-pointer group"
        >
          <span className="text-[11px] font-mono-num text-cyan-300">
            03 · Decision Gate
          </span>
          <p className="mt-0.5 font-display text-sm font-bold text-slate-50 leading-tight group-hover:text-cyan-200 transition-colors">
            {stages.choose.title}
          </p>
          <p className="mt-1 text-[11px] text-indigo-200 font-medium truncate max-w-[196px]">
            {stages.choose.subtitle}
          </p>
        </button>

        {/* Stage 04: Build Essential Skills */}
        <button
          type="button"
          onClick={() => onSelectNode({ kind: 'stage', stageId: 'skills' })}
          style={{
            left: s4.x - s4.w / 2,
            top: s4.cy - s4.h / 2,
            width: s4.w,
            height: s4.h,
            opacity: isDimmedByFilter('Beginner') ? 0.45 : 1,
          }}
          className="absolute px-5 py-3 flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 cursor-pointer group transition-opacity"
        >
          <span
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
              stages.skills.status === 'completed'
                ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300'
                : stages.skills.status === 'current'
                ? 'bg-blue-500/20 border-blue-400/60 text-blue-200'
                : 'bg-slate-800/70 border-slate-700 text-slate-400'
            }`}
          >
            {stages.skills.status === 'completed' ? <Check className="w-4 h-4" /> : renderStageIcon('skills')}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className={`font-mono-num ${statusColors(stages.skills.status, isStageSelected('skills')).labelColor}`}>
                04 · {statusColors(stages.skills.status, false).badgeText}
              </span>
              <span className="font-mono-num text-slate-400">{stages.skills.estimatedLabel}</span>
            </div>
            <p className="mt-0.5 font-display text-sm font-semibold text-slate-50 truncate group-hover:text-cyan-200 transition-colors">
              {stages.skills.title}
            </p>
            <p className="text-[11px] text-slate-400 truncate">{stages.skills.subtitle}</p>
          </div>
        </button>

        {/* Stage 04 Bracketed AI Skill Milestone Nodes */}
        {skillMilestones.map((ms, idx) => {
          const top = row5Top + idx * (msNodeH + msGap);
          const isSel = selectedNode.kind === 'milestone' && selectedNode.milestoneId === ms.id;
          return (
            <div
              key={ms.id}
              style={{
                left: msCenterX - msNodeW / 2,
                top,
                width: msNodeW,
                height: msNodeH,
                opacity: isDimmedByFilter('Beginner') ? 0.45 : 1,
              }}
              className={`absolute rounded-xl border px-3.5 py-2 flex items-center gap-3 transition-all ${
                isSel
                  ? 'bg-[#131F3D] border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.18)]'
                  : ms.completed
                  ? 'bg-[#0D1A2D] border-cyan-500/40 hover:border-cyan-400/70'
                  : 'bg-[#0F172D] border-slate-700/80 hover:border-blue-400/70'
              }`}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleMilestone(ms.id);
                }}
                aria-label={`Mark ${ms.title} as ${ms.completed ? 'incomplete' : 'completed'}`}
                className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                  ms.completed
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                    : 'bg-[#131C33] border-slate-600 text-slate-400 hover:border-cyan-400 hover:text-cyan-300'
                }`}
              >
                {ms.completed ? <Check className="w-4 h-4" /> : <span className="font-mono-num text-[11px]">{idx + 1}</span>}
              </button>
              <button
                type="button"
                onClick={() => onSelectNode({ kind: 'milestone', milestoneId: ms.id, parentStageId: 'skills' })}
                className="flex-1 min-w-0 text-left cursor-pointer focus-visible:outline-none"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span className={ms.completed ? 'text-cyan-300 font-medium' : 'text-blue-300'}>
                    {ms.stage} · {ms.completed ? 'Completed' : 'Skill Node'}
                  </span>
                  <span className="font-mono-num">{ms.estimatedWeeks} wks</span>
                </div>
                <p
                  className={`font-display text-xs font-semibold truncate ${
                    ms.completed ? 'text-slate-300 line-through decoration-slate-500' : 'text-slate-100'
                  }`}
                >
                  {ms.title}
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  {ms.skillsCovered.slice(0, 3).join(' · ') || 'Core foundations'}
                </p>
              </button>
            </div>
          );
        })}

        {/* Stage 05: Complete Practical Projects */}
        <button
          type="button"
          onClick={() => onSelectNode({ kind: 'stage', stageId: 'projects' })}
          style={{
            left: s5.x - s5.w / 2,
            top: s5.cy - s5.h / 2,
            width: s5.w,
            height: s5.h,
            opacity: isDimmedByFilter('Intermediate') ? 0.45 : 1,
          }}
          className="absolute px-5 py-3 flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 cursor-pointer group transition-opacity"
        >
          <span
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 border ${
              stages.projects.status === 'completed'
                ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300'
                : stages.projects.status === 'current'
                ? 'bg-blue-500/20 border-blue-400/60 text-blue-200'
                : 'bg-slate-800/70 border-slate-700 text-slate-400'
            }`}
          >
            {stages.projects.status === 'completed' ? <Check className="w-4 h-4" /> : renderStageIcon('projects')}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className={`font-mono-num ${statusColors(stages.projects.status, isStageSelected('projects')).labelColor}`}>
                05 · {statusColors(stages.projects.status, false).badgeText}
              </span>
              <span className="font-mono-num text-slate-400">{stages.projects.estimatedLabel}</span>
            </div>
            <p className="mt-0.5 font-display text-sm font-semibold text-slate-50 truncate group-hover:text-cyan-200 transition-colors">
              {stages.projects.title}
            </p>
            <p className="text-[11px] text-slate-400 truncate">{stages.projects.subtitle}</p>
          </div>
        </button>

        {/* Stage 05 Bracketed AI Project Milestone Nodes */}
        {projectMilestones.length > 0 ? (
          projectMilestones.map((ms, idx) => {
            const top = row6Top + idx * (msNodeH + msGap);
            const isSel = selectedNode.kind === 'milestone' && selectedNode.milestoneId === ms.id;
            return (
              <div
                key={ms.id}
                style={{
                  left: msCenterX - msNodeW / 2,
                  top,
                  width: msNodeW,
                  height: msNodeH,
                  opacity: isDimmedByFilter('Intermediate') ? 0.45 : 1,
                }}
                className={`absolute rounded-xl border px-3.5 py-2 flex items-center gap-3 transition-all ${
                  isSel
                    ? 'bg-[#131F3D] border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.18)]'
                    : ms.completed
                    ? 'bg-[#0D1A2D] border-cyan-500/40 hover:border-cyan-400/70'
                    : 'bg-[#0F172D] border-slate-700/80 hover:border-purple-400/70'
                }`}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleMilestone(ms.id);
                  }}
                  aria-label={`Mark ${ms.title} as ${ms.completed ? 'incomplete' : 'completed'}`}
                  className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    ms.completed
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                      : 'bg-[#131C33] border-slate-600 text-slate-400 hover:border-cyan-400 hover:text-cyan-300'
                  }`}
                >
                  {ms.completed ? <Check className="w-4 h-4" /> : <span className="font-mono-num text-[11px]">{idx + 1}</span>}
                </button>
                <button
                  type="button"
                  onClick={() => onSelectNode({ kind: 'milestone', milestoneId: ms.id, parentStageId: 'projects' })}
                  className="flex-1 min-w-0 text-left cursor-pointer focus-visible:outline-none"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className={ms.completed ? 'text-cyan-300 font-medium' : 'text-purple-300'}>
                      {ms.stage} · {ms.completed ? 'Completed' : 'Build Milestone'}
                    </span>
                    <span className="font-mono-num">{ms.estimatedWeeks} wks</span>
                  </div>
                  <p
                    className={`font-display text-xs font-semibold truncate ${
                      ms.completed ? 'text-slate-300 line-through decoration-slate-500' : 'text-slate-100'
                    }`}
                  >
                    {ms.title}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {ms.skillsCovered.slice(0, 3).join(' · ') || 'Applied architecture'}
                  </p>
                </button>
              </div>
            );
          })
        ) : (
          <button
            type="button"
            onClick={() => onSelectNode({ kind: 'stage', stageId: 'projects' })}
            style={{ left: msCenterX - msNodeW / 2, top: row6Top + 16, width: msNodeW, height: msNodeH }}
            className="absolute rounded-xl border border-dashed border-slate-700 bg-[#0D1528] px-4 py-2 text-left hover:border-purple-400/60 cursor-pointer"
          >
            <p className="text-xs font-medium text-purple-300">Active Portfolio Builds</p>
            <p className="text-xs text-slate-300 truncate">
              {profile.projects[0]?.title || 'Click to inspect project builds & steps'}
            </p>
          </button>
        )}

        {/* Stage 06: Build Your Portfolio (Document Shape) */}
        <button
          type="button"
          onClick={() => onSelectNode({ kind: 'stage', stageId: 'portfolio' })}
          style={{ left: s6.x - s6.w / 2, top: s6.y, width: s6.w, height: s6.h - 10 }}
          className="absolute px-4 pt-2 pb-4 flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 cursor-pointer group"
        >
          <span
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
              stages.portfolio.status === 'completed'
                ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300'
                : 'bg-indigo-500/15 border-indigo-400/40 text-indigo-300'
            }`}
          >
            {stages.portfolio.status === 'completed' ? <Check className="w-4 h-4" /> : renderStageIcon('portfolio')}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className={`font-mono-num ${statusColors(stages.portfolio.status, isStageSelected('portfolio')).labelColor}`}>
                06 · {statusColors(stages.portfolio.status, false).badgeText}
              </span>
              <span className="font-mono-num text-slate-400">{stages.portfolio.estimatedLabel}</span>
            </div>
            <p className="mt-0.5 font-display text-sm font-semibold text-slate-50 truncate group-hover:text-cyan-200 transition-colors">
              {stages.portfolio.title}
            </p>
            <p className="text-[11px] text-slate-400 truncate">{stages.portfolio.subtitle}</p>
          </div>
        </button>

        {/* Stage 07: Explore Hackathons & Internships (Subroutine Shape) */}
        <button
          type="button"
          onClick={() => onSelectNode({ kind: 'stage', stageId: 'opportunities' })}
          style={{
            left: s7.x - s7.w / 2 + 16,
            top: s7.y,
            width: s7.w - 32,
            height: s7.h,
            opacity: isDimmedByFilter('Advanced') ? 0.45 : 1,
          }}
          className="absolute px-3 py-2 flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 cursor-pointer group transition-opacity"
        >
          <span
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
              stages.opportunities.status === 'completed'
                ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300'
                : 'bg-purple-500/15 border-purple-400/40 text-purple-300'
            }`}
          >
            {stages.opportunities.status === 'completed' ? <Check className="w-4 h-4" /> : renderStageIcon('opportunities')}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1 text-[11px]">
              <span className={`font-mono-num ${statusColors(stages.opportunities.status, isStageSelected('opportunities')).labelColor}`}>
                07 · {statusColors(stages.opportunities.status, false).badgeText}
              </span>
            </div>
            <p className="mt-0.5 font-display text-xs font-semibold text-slate-50 leading-snug line-clamp-2 group-hover:text-cyan-200 transition-colors">
              {stages.opportunities.title}
            </p>
            <p className="text-[11px] text-slate-400 truncate">{stages.opportunities.subtitle}</p>
          </div>
        </button>

        {/* Stage 08: Become Career Ready (Octagonal Destination Terminal) */}
        <button
          type="button"
          onClick={() => onSelectNode({ kind: 'stage', stageId: 'ready' })}
          style={{ left: s8.x - s8.w / 2 + 10, top: s8.y, width: s8.w - 20, height: s8.h }}
          className="absolute px-4 py-2 flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 cursor-pointer group"
        >
          <span
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
              stages.ready.status === 'completed'
                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                : 'bg-blue-500/15 border-blue-400/40 text-blue-300'
            }`}
          >
            {stages.ready.status === 'completed' ? <UserCheck className="w-4 h-4" /> : renderStageIcon('ready')}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-mono-num text-cyan-300">08 · Goal</span>
              <span className="font-mono-num text-slate-200 font-semibold">
                {computed.readinessScore}%
              </span>
            </div>
            <p className="mt-0.5 font-display text-sm font-semibold text-slate-50 truncate group-hover:text-cyan-200 transition-colors">
              {stages.ready.title}
            </p>
            <p className="text-[11px] text-slate-400 truncate">{stages.ready.subtitle}</p>
          </div>
        </button>

        {/* Optional Advanced Milestones Branched Under Stage 07 */}
        {advancedMilestones.map((ms, idx) => {
          const top = advTop + idx * (advH + advGap);
          const left = s7.x - 120;
          const width = 460;
          const isSel = selectedNode.kind === 'milestone' && selectedNode.milestoneId === ms.id;
          return (
            <div
              key={ms.id}
              style={{
                left,
                top,
                width,
                height: advH,
                opacity: isDimmedByFilter('Advanced') ? 0.45 : 1,
              }}
              className={`absolute rounded-xl border px-3.5 py-2 flex items-center gap-3 transition-all ${
                isSel
                  ? 'bg-[#131F3D] border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.18)]'
                  : ms.completed
                  ? 'bg-[#0D1A2D] border-cyan-500/40 hover:border-cyan-400/70'
                  : 'bg-[#0F172D] border-slate-700/80 hover:border-cyan-400/60'
              }`}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleMilestone(ms.id);
                }}
                aria-label={`Mark ${ms.title} as ${ms.completed ? 'incomplete' : 'completed'}`}
                className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                  ms.completed
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                    : 'bg-[#131C33] border-slate-600 text-slate-400 hover:border-cyan-400 hover:text-cyan-300'
                }`}
              >
                {ms.completed ? <Check className="w-4 h-4" /> : <span className="font-mono-num text-[11px]">{idx + 1}</span>}
              </button>
              <button
                type="button"
                onClick={() =>
                  onSelectNode({ kind: 'milestone', milestoneId: ms.id, parentStageId: 'opportunities' })
                }
                className="flex-1 min-w-0 text-left cursor-pointer focus-visible:outline-none"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span className={ms.completed ? 'text-cyan-300 font-medium' : 'text-purple-300'}>
                    {ms.stage} · {ms.completed ? 'Completed' : 'Readiness Milestone'}
                  </span>
                  <span className="font-mono-num">{ms.estimatedWeeks} wks</span>
                </div>
                <p
                  className={`font-display text-xs font-semibold truncate ${
                    ms.completed ? 'text-slate-300 line-through decoration-slate-500' : 'text-slate-100'
                  }`}
                >
                  {ms.title}
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  {ms.skillsCovered.slice(0, 3).join(' · ') || 'Portfolio & applications'}
                </p>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
