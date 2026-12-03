import React from 'react';
import { ArrowRight, Compass, GitBranch, Layers, Mic, ShieldCheck, Target } from 'lucide-react';
import type { ScreenId } from '../types/career';

interface LandingPageProps {
  onStartOnboarding: () => void;
  onEnterWorkspace: (screen?: ScreenId) => void;
}

const HERO_IMAGE = '/src/assets/images/hero_careeros_workspace_1796311274209.jpg';
const TWIN_IMAGE = '/src/assets/images/career_twin_abstract_1796311275200.jpg';

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartOnboarding,
  onEnterWorkspace,
}) => {
  return (
    <div className="min-h-screen bg-[#080D1A] text-slate-100">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-[#080D1A]/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-[1280px] mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0"
          >
            CareerOS
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a href="#problem" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Why CareerOS
            </a>
            <a href="#platform" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Platform
            </a>
            <a href="#twin" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Career Twin
            </a>
            <a href="#journey" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Student Journey
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onStartOnboarding}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="max-w-[1280px] mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
        <div className="grid lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-xs font-medium text-indigo-300 tracking-wide">
              Class 10 Stream Choice · College Skill Building · First Internship & Job
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-slate-50 leading-[1.08] [text-wrap:balance]">
              Discover Your Path. Build Your Future.
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              Students should never have to guess what stream to pick after Class 10, which skills to
              learn in college, or how to turn projects into their first offer. CareerOS unifies
              discovery, adaptive roadmaps, real builds, and mock interviews into one personal AI
              career companion.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={onStartOnboarding}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-colors whitespace-nowrap shrink-0"
              >
                <span>Build Your Career Twin</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onEnterWorkspace('dashboard')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#131C33] hover:bg-[#192340] border border-slate-700/80 text-slate-100 font-medium text-sm transition-colors whitespace-nowrap shrink-0"
              >
                <span>Explore Live Student Workspace</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[300px] lg:min-h-[420px] rounded-xl overflow-hidden border border-slate-800 bg-[#111A30]">
              <img
                src={HERO_IMAGE}
                alt="Students collaborating in a contemporary university innovation studio"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080D1A]/85 via-[#080D1A]/20 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-indigo-300 font-medium">Personalised Career Ecosystem</p>
                  <p className="text-sm font-medium text-slate-100">
                    From uncertainty to an explainable readiness plan
                  </p>
                </div>
                <span className="font-mono-num text-xs text-slate-300">8 Core Blocks · 13 Workspaces</span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Key Mechanism Strip Below Hero Split */}
        <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-slate-800/80 pt-8">
          <div className="p-4 rounded-xl bg-[#0F1629] border border-slate-800/80">
            <p className="font-mono-num text-xs text-indigo-300 mb-1">01 · Discovery</p>
            <p className="font-display font-semibold text-slate-100">AI Career Twin</p>
            <p className="mt-1 text-xs text-slate-400 leading-relaxed">
              Learns your strengths, academic stage, and pace to personalize every view.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#0F1629] border border-slate-800/80">
            <p className="font-mono-num text-xs text-indigo-300 mb-1">02 · Diagnosis</p>
            <p className="font-display font-semibold text-slate-100">Skill Gap Analyzer</p>
            <p className="mt-1 text-xs text-slate-400 leading-relaxed">
              Compares current skills against target roles with priority resources and projects.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#0F1629] border border-slate-800/80">
            <p className="font-mono-num text-xs text-indigo-300 mb-1">03 · Proof</p>
            <p className="font-display font-semibold text-slate-100">AI Project Studio</p>
            <p className="mt-1 text-xs text-slate-400 leading-relaxed">
              Generates scoped builds with tech stacks, implementation steps, and showcase cards.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#0F1629] border border-slate-800/80">
            <p className="font-mono-num text-xs text-indigo-300 mb-1">04 · Readiness</p>
            <p className="font-display font-semibold text-slate-100">Mock Interview & Score</p>
            <p className="mt-1 text-xs text-slate-400 leading-relaxed">
              Practice role-specific questions with transparent readiness scoring and next steps.
            </p>
          </div>
        </div>
      </section>

      {/* Problem & Clarity Section */}
      <section id="problem" className="border-t border-slate-800/80 bg-[#0B1122]">
        <div className="max-w-[1280px] mx-auto px-6 py-16 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-medium text-indigo-300">The Fragmentation Problem</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-50 [text-wrap:balance]">
              Stop stitching together scattered advice across ten websites.
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              After Class 10, students pick streams blindly. In college, they bounce between random
              playlists, generic hackathon boards, and unanswered job applications without knowing
              whether they are actually ready.
            </p>
          </div>
          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-[#111A30] border border-slate-800/80">
              <p className="text-xs font-medium text-rose-300 mb-2">Before CareerOS</p>
              <p className="text-sm text-slate-200 leading-relaxed">
                “I do not know what career fits me, what skills matter first, which project proves
                I can build, or when I am ready to apply.”
              </p>
            </div>
            <div className="p-5 rounded-xl bg-[#111A30] border border-indigo-500/30">
              <p className="text-xs font-medium text-emerald-300 mb-2">Inside CareerOS</p>
              <p className="text-sm text-slate-200 leading-relaxed">
                One connected system links your Career Twin to your roadmap, daily tasks, portfolio
                projects, opportunity eligibility, and mock interview feedback.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 8 Essential Blocks Bento */}
      <section id="platform" className="max-w-[1280px] mx-auto px-6 py-16">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-medium text-indigo-300 mb-2">Eight Connected Modules</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-50 [text-wrap:balance]">
            Every step from career confusion to confident execution.
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onEnterWorkspace('discovery')}
            className="md:col-span-2 text-left p-6 rounded-xl bg-[#0F1629] hover:bg-[#131C33] border border-slate-800/80 transition-colors group"
          >
            <div className="flex items-center justify-between mb-3">
              <Compass className="w-5 h-5 text-indigo-400" />
              <span className="text-xs text-slate-400 group-hover:text-indigo-300 transition-colors">
                Open Discovery & Simulator →
              </span>
            </div>
            <h3 className="font-display text-lg font-semibold text-slate-100">
              01. Career Discovery & Interactive Simulator
            </h3>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed max-w-2xl">
              Explore careers matched to your interests and strengths, inspect why each path fits,
              and simulate day-to-day responsibilities and 4-stage progression ladders before
              committing.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onEnterWorkspace('roadmap')}
            className="text-left p-6 rounded-xl bg-[#0F1629] hover:bg-[#131C33] border border-slate-800/80 transition-colors group"
          >
            <div className="flex items-center justify-between mb-3">
              <GitBranch className="w-5 h-5 text-violet-400" />
              <span className="text-xs text-slate-400 group-hover:text-indigo-300 transition-colors">
                Open Roadmap →
              </span>
            </div>
            <h3 className="font-display text-lg font-semibold text-slate-100">
              02. Adaptive Roadmap
            </h3>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Beginner, Intermediate, and Advanced milestones with prerequisites and live progress
              tracking.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onEnterWorkspace('skill-gap')}
            className="text-left p-6 rounded-xl bg-[#0F1629] hover:bg-[#131C33] border border-slate-800/80 transition-colors group"
          >
            <div className="flex items-center justify-between mb-3">
              <Target className="w-5 h-5 text-indigo-400" />
              <span className="text-xs text-slate-400 group-hover:text-indigo-300 transition-colors">
                Analyze Gaps →
              </span>
            </div>
            <h3 className="font-display text-lg font-semibold text-slate-100">
              03. Skill Gap & Learning Hub
            </h3>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Pinpoints missing skills by priority and turns them into manageable daily and weekly
              study tasks.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onEnterWorkspace('projects')}
            className="text-left p-6 rounded-xl bg-[#0F1629] hover:bg-[#131C33] border border-slate-800/80 transition-colors group"
          >
            <div className="flex items-center justify-between mb-3">
              <Layers className="w-5 h-5 text-violet-400" />
              <span className="text-xs text-slate-400 group-hover:text-indigo-300 transition-colors">
                Open Studio →
              </span>
            </div>
            <h3 className="font-display text-lg font-semibold text-slate-100">
              04. Project Studio & Identity
            </h3>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              AI-scoped project blueprints, portfolio showcase, and GitHub/LinkedIn profile polish.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onEnterWorkspace('opportunities')}
            className="text-left p-6 rounded-xl bg-[#0F1629] hover:bg-[#131C33] border border-slate-800/80 transition-colors group"
          >
            <div className="flex items-center justify-between mb-3">
              <ShieldCheck className="w-5 h-5 text-indigo-400" />
              <span className="text-xs text-slate-400 group-hover:text-indigo-300 transition-colors">
                Match Opportunities →
              </span>
            </div>
            <h3 className="font-display text-lg font-semibold text-slate-100">
              05. Smart Opportunity Hub
            </h3>
            <p className="mt-2 text-sm text-slate-300 leading-relaxed">
              Hackathons, workshops, certifications, internships, and entry-level roles with clear
              eligibility and application prep.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onEnterWorkspace('interview')}
            className="md:col-span-3 text-left p-6 rounded-xl bg-[#0F1629] hover:bg-[#131C33] border border-slate-800/80 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
          >
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-indigo-300 text-xs font-medium">
                <Mic className="w-4 h-4" />
                <span>Continuous Guidance & Readiness</span>
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-100">
                06. Personal AI Career Mentor, Mock Interviews & Explainable Readiness Engine
              </h3>
              <p className="text-sm text-slate-300">
                Ask career questions in context, practice role-specific interviews with structured
                feedback, and see the exact actions that raise your readiness score.
              </p>
            </div>
            <span className="text-sm font-medium text-indigo-300 group-hover:text-indigo-200 whitespace-nowrap shrink-0">
              Try AI Mock Interview →
            </span>
          </button>
        </div>
      </section>

      {/* AI Career Twin Spotlight */}
      <section id="twin" className="border-t border-slate-800/80 bg-[#0B1122]">
        <div className="max-w-[1280px] mx-auto px-6 py-16 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <div className="rounded-xl overflow-hidden border border-slate-800 bg-[#111A30] aspect-[4/3]">
              <img
                src={TWIN_IMAGE}
                alt="Geometric crystalline representation of an AI Career Twin"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-medium text-indigo-300">The Core Innovation</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-50 [text-wrap:balance]">
              Meet your AI Career Twin—a living model of your growth.
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Unlike static career quizzes or stateless chatbots, your Career Twin continuously
              tracks your stage, strengths, completed roadmap milestones, shipped projects, and
              interview performance. When you complete a project or shift your goal, every
              recommendation across CareerOS adapts automatically.
            </p>
            <div id="journey" className="grid sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-[#111A30] border border-slate-800/80">
                <p className="text-sm font-semibold text-slate-100">Class 10 & High School Mode</p>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                  Compare subject streams, explore interdisciplinary roles, and build starter
                  projects without pressure.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#111A30] border border-slate-800/80">
                <p className="text-sm font-semibold text-slate-100">College & Graduate Mode</p>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                  Close high-priority technical gaps, target hackathons & internships, and sharpen
                  GitHub, LinkedIn, and interview clarity.
                </p>
              </div>
            </div>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onStartOnboarding}
                className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                Start Personal Onboarding
              </button>
              <button
                type="button"
                onClick={() => onEnterWorkspace('dashboard')}
                className="px-5 py-2.5 rounded-lg bg-[#131C33] hover:bg-[#192340] border border-slate-700/80 text-slate-200 text-sm font-medium transition-colors whitespace-nowrap shrink-0"
              >
                Switch Between Demo Profiles
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-800/80 bg-[#080D1A]">
        <div className="max-w-[1280px] mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <span className="font-display font-semibold text-slate-200">CareerOS</span>
            <span aria-hidden="true">·</span>
            <span>Discover Your Path. Build Your Future.</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={onStartOnboarding}
              className="hover:text-slate-200 transition-colors"
            >
              Onboarding
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace('dashboard')}
              className="hover:text-slate-200 transition-colors"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace('opportunities')}
              className="hover:text-slate-200 transition-colors"
            >
              Opportunities
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
