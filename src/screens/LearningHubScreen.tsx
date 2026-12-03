import React, { useState } from 'react';
import { Check, Circle, Plus } from 'lucide-react';
import { careerApi } from '../services/api';
import type { LearningTask, StudentProfile } from '../types/career';

interface LearningHubScreenProps {
  profile: StudentProfile;
  onUpdateProfile: (profile: StudentProfile) => void;
}

export const LearningHubScreen: React.FC<LearningHubScreenProps> = ({
  profile,
  onUpdateProfile,
}) => {
  const [cadenceFilter, setCadenceFilter] = useState<'All' | 'Daily' | 'Weekly'>('All');
  const [newTitle, setNewTitle] = useState('');
  const [newResource, setNewResource] = useState('');
  const [newSkill, setNewSkill] = useState('');
  const [newCadence, setNewCadence] = useState<'Daily' | 'Weekly'>('Daily');
  const [newMinutes, setNewMinutes] = useState(45);

  const completedCount = profile.learningTasks.filter((t) => t.completed).length;
  const totalCount = profile.learningTasks.length;
  const completionPct = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;

  const visibleTasks =
    cadenceFilter === 'All'
      ? profile.learningTasks
      : profile.learningTasks.filter((t) => t.cadence === cadenceFilter);

  const handleToggleTask = async (taskId: string) => {
    const updatedTasks = profile.learningTasks.map((t) =>
      t.id === taskId ? { ...t, completed: !t.completed } : t
    );
    const updatedProfile = { ...profile, learningTasks: updatedTasks };
    onUpdateProfile(updatedProfile);
    try {
      const saved = await careerApi.saveProfile(updatedProfile);
      onUpdateProfile(saved.profile);
    } catch {
      // optimistic UI preserved
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const task: LearningTask = {
      id: `lt-${Date.now()}`,
      title: newTitle.trim(),
      resourceName: newResource.trim() || 'Self-directed practice',
      provider: 'Custom Study Plan',
      cadence: newCadence,
      skillTarget: newSkill.trim() || profile.targetCareer,
      durationMinutes: Number(newMinutes) || 45,
      completed: false,
    };
    const updatedProfile = {
      ...profile,
      learningTasks: [task, ...profile.learningTasks],
    };
    setNewTitle('');
    setNewResource('');
    setNewSkill('');
    onUpdateProfile(updatedProfile);
    try {
      const saved = await careerApi.saveProfile(updatedProfile);
      onUpdateProfile(saved.profile);
    } catch {
      // optimistic UI preserved
    }
  };

  return (
    <div className="space-y-6">
      {/* Progress Overview */}
      <div className="rounded-xl bg-[#0F1629] border border-slate-800/90 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-50">
            Learning & Upskilling Hub
          </h2>
          <p className="text-sm text-slate-400">
            Break target skills into focused daily and weekly sessions aligned with your{' '}
            <span className="font-mono-num text-slate-200">{profile.careerTwin.weeklyHoursAvailable} hrs/wk</span>{' '}
            schedule.
          </p>
        </div>
        <div className="text-left sm:text-right">
          <p className="text-xs text-slate-400">Task Completion</p>
          <p className="font-mono-num text-2xl font-semibold text-indigo-300">
            {completedCount} / {totalCount} ({completionPct}%)
          </p>
        </div>
      </div>

      {/* Add Custom Learning Task */}
      <form
        onSubmit={handleAddTask}
        className="rounded-xl bg-[#0F1629] border border-slate-800/90 p-5 grid sm:grid-cols-12 gap-3 items-end"
      >
        <div className="sm:col-span-4">
          <label htmlFor="lt-title" className="block text-xs font-medium text-slate-300 mb-1">
            Study Task
          </label>
          <input
            id="lt-title"
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="e.g., Practice 5 SQL JOIN queries"
            className="w-full rounded-lg bg-[#131C33] border border-slate-700/80 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div className="sm:col-span-3">
          <label htmlFor="lt-resource" className="block text-xs font-medium text-slate-300 mb-1">
            Course / Resource
          </label>
          <input
            id="lt-resource"
            type="text"
            value={newResource}
            onChange={(e) => setNewResource(e.target.value)}
            placeholder="e.g., SQLBolt / MDN Docs"
            className="w-full rounded-lg bg-[#131C33] border border-slate-700/80 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="lt-skill" className="block text-xs font-medium text-slate-300 mb-1">
            Skill Target
          </label>
          <input
            id="lt-skill"
            type="text"
            value={newSkill}
            onChange={(e) => setNewSkill(e.target.value)}
            placeholder="e.g., SQL"
            className="w-full rounded-lg bg-[#131C33] border border-slate-700/80 px-3 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div className="sm:col-span-1">
          <label htmlFor="lt-cadence" className="block text-xs font-medium text-slate-300 mb-1">
            Cadence
          </label>
          <select
            id="lt-cadence"
            value={newCadence}
            onChange={(e) => setNewCadence(e.target.value as 'Daily' | 'Weekly')}
            className="w-full rounded-lg bg-[#131C33] border border-slate-700/80 px-2.5 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="Daily">Daily</option>
            <option value="Weekly">Weekly</option>
          </select>
        </div>
        <div className="sm:col-span-2 flex gap-2">
          <input
            type="number"
            min={10}
            max={240}
            value={newMinutes}
            onChange={(e) => setNewMinutes(Number(e.target.value))}
            aria-label="Duration in minutes"
            className="w-16 rounded-lg bg-[#131C33] border border-slate-700/80 px-2.5 py-2 text-sm font-mono-num text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      </form>

      {/* Cadence Filter */}
      <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0F1629] border border-slate-800">
        {(['All', 'Daily', 'Weekly'] as const).map((cadence) => (
          <button
            key={cadence}
            type="button"
            onClick={() => setCadenceFilter(cadence)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              cadenceFilter === cadence
                ? 'bg-indigo-600 text-white'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            {cadence} Tasks
          </button>
        ))}
      </div>

      {/* Tasks List */}
      <div className="rounded-xl bg-[#0F1629] border border-slate-800/90 divide-y divide-slate-800/80">
        {visibleTasks.map((task) => (
          <div
            key={task.id}
            className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-[#131C33]/50 transition-colors"
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <button
                type="button"
                onClick={() => handleToggleTask(task.id)}
                aria-label={`Toggle ${task.title}`}
                className={`mt-0.5 w-6 h-6 rounded-md flex items-center justify-center border transition-colors shrink-0 ${
                  task.completed
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                    : 'bg-[#131C33] border-slate-700 text-slate-400 hover:border-indigo-400'
                }`}
              >
                {task.completed ? <Check className="w-3.5 h-3.5" /> : <Circle className="w-3 h-3" />}
              </button>
              <div className="min-w-0">
                <p
                  className={`text-sm font-medium ${
                    task.completed ? 'text-slate-400 line-through' : 'text-slate-100'
                  }`}
                >
                  {task.title}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {task.cadence} · {task.resourceName} · {task.skillTarget} ·{' '}
                  <span className="font-mono-num">{task.durationMinutes} min</span>
                </p>
              </div>
            </div>
            <span
              className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                task.completed ? 'text-emerald-300' : 'text-slate-400'
              }`}
            >
              {task.completed ? 'Completed' : 'Pending'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
