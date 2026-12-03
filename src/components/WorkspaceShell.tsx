import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  Compass,
  FolderGit2,
  GitBranch,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Mic,
  RotateCcw,
  Sparkles,
  Target,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import type { ScreenId, StudentProfile } from '../types/career';
import { computeReadiness } from '../utils/readiness';

interface NavGroup {
  heading: string;
  items: { id: ScreenId; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    heading: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'readiness', label: 'Career Readiness', icon: Award },
    ],
  },
  {
    heading: 'Path & Skills',
    items: [
      { id: 'discovery', label: 'Career Discovery', icon: Compass },
      { id: 'roadmap', label: 'Career Roadmap', icon: GitBranch },
      { id: 'skill-gap', label: 'Skill Gap Analyzer', icon: Target },
      { id: 'learning', label: 'Learning Hub', icon: BookOpen },
    ],
  },
  {
    heading: 'Build & Launch',
    items: [
      { id: 'projects', label: 'Project Studio', icon: FolderGit2 },
      { id: 'opportunities', label: 'Opportunity Hub', icon: Briefcase },
      { id: 'profile', label: 'Professional Profile', icon: UserCheck },
    ],
  },
  {
    heading: 'AI Companion',
    items: [
      { id: 'mentor', label: 'AI Career Mentor', icon: MessageSquare },
      { id: 'interview', label: 'Mock Interview', icon: Mic },
    ],
  },
];

const SCREEN_TITLES: Record<ScreenId, string> = {
  landing: 'Overview',
  onboarding: 'Student Onboarding',
  dashboard: 'Personal Dashboard',
  discovery: 'Career Discovery & Simulator',
  roadmap: 'Personalised Career Roadmap',
  'skill-gap': 'Skill Gap Analyzer',
  learning: 'Learning Hub',
  projects: 'Project Studio & Showcase',
  opportunities: 'Opportunity Hub & Internships',
  profile: 'Professional Profile',
  mentor: 'AI Career Mentor',
  interview: 'AI Mock Interview',
  readiness: 'Career Readiness Engine',
};

interface WorkspaceShellProps {
  activeScreen: ScreenId;
  onNavigate: (screen: ScreenId) => void;
  profile: StudentProfile;
  profiles: StudentProfile[];
  onSwitchProfile: (id: string) => void;
  onResetDemo: () => void;
  children: React.ReactNode;
}

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  activeScreen,
  onNavigate,
  profile,
  profiles,
  onSwitchProfile,
  onResetDemo,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const readiness = computeReadiness(profile);

  const sidebarBody = (
    <div className="flex h-full flex-col bg-[#0C1324] border-r border-slate-800/80">
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800/80">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="font-display text-lg font-bold tracking-tight text-slate-50 hover:text-indigo-300 transition-colors whitespace-nowrap shrink-0"
        >
          CareerOS
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800/60"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Career Twin Compact Identity */}
      <div className="px-4 py-4 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <img
            src={profile.avatarUrl}
            alt={profile.name}
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-lg object-cover border border-slate-700/80 shrink-0 bg-indigo-950"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-100 truncate">{profile.name}</p>
            <p className="text-xs text-slate-400 truncate">
              {profile.educationStage} · {readiness.overallScore}/100 Ready
            </p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <label htmlFor="profile-switcher" className="sr-only">
            Switch Student Profile
          </label>
          <select
            id="profile-switcher"
            value={profile.id}
            onChange={(e) => onSwitchProfile(e.target.value)}
            className="w-full rounded-lg bg-[#131C33] border border-slate-700/80 px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.educationStage})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Workspace Navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.heading}>
            <p className="px-3 mb-1.5 text-[11px] font-medium text-slate-500">{group.heading}</p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeScreen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      setMobileOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-indigo-600/20 text-indigo-200 border border-indigo-500/30'
                        : 'text-slate-300 hover:bg-slate-800/50 hover:text-slate-50 border border-transparent'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-indigo-400' : 'text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Workspace Actions */}
      <div className="p-3 border-t border-slate-800/80 space-y-1.5">
        <button
          type="button"
          onClick={() => {
            onNavigate('onboarding');
            setMobileOpen(false);
          }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white transition-colors whitespace-nowrap shrink-0"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>New Student Onboarding</span>
        </button>
        <button
          type="button"
          onClick={onResetDemo}
          className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Demo Data</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#080D1A] text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0 sticky top-0 h-screen">
        {sidebarBody}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-[272px] max-w-[85vw] h-full">{sidebarBody}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract for Workspace */}
        <header className="sticky top-0 z-30 bg-[#080D1A]/90 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-[#131C33] border border-slate-800 text-slate-300 hover:text-white"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">CareerOS</span>
              <span className="text-slate-600 hidden sm:inline">/</span>
              <h1 className="font-display font-semibold text-slate-100 truncate">
                {SCREEN_TITLES[activeScreen]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline text-xs text-slate-400 whitespace-nowrap">
              Target: <strong className="text-slate-200 font-medium">{profile.targetCareer}</strong>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('mentor')}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#131C33] hover:bg-[#192340] text-indigo-200 border border-indigo-500/30 transition-colors whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>Ask Mentor</span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1280px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
