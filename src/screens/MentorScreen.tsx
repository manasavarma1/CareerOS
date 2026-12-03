import React, { useState } from 'react';
import { ArrowRight, Loader2, Send } from 'lucide-react';
import { careerApi } from '../services/api';
import type { StudentProfile } from '../types/career';

interface MentorScreenProps {
  profile: StudentProfile;
  onUpdateProfile: (profile: StudentProfile) => void;
}

const QUICK_PROMPTS = [
  'What should I focus on over the next 7 days based on my Career Twin?',
  'Which skill gap matters most before applying to internships?',
  'How do I explain my current projects to a recruiter?',
  'Compare my current target career with a realistic backup path.',
];

export const MentorScreen: React.FC<MentorScreenProps> = ({ profile, onUpdateProfile }) => {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setError(null);
    setSending(true);
    setInput('');
    try {
      const res = await careerApi.mentorChat(profile.id, trimmed);
      onUpdateProfile(res.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Career Mentor.');
      setInput(trimmed);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      {/* Twin Context Sidebar */}
      <div className="lg:col-span-4 rounded-xl bg-[#0F1629] border border-slate-800/90 p-5 space-y-4">
        <div>
          <p className="text-xs font-medium text-indigo-300">Connected Context</p>
          <h2 className="mt-1 font-display text-lg font-bold text-slate-50">
            Personal AI Career Agent
          </h2>
          <p className="mt-1 text-xs text-slate-400 leading-relaxed">
            Every answer adapts to {profile.name}’s Career Twin, completed milestones, active skill
            gaps, and {profile.targetCareer} goal.
          </p>
        </div>

        <div className="pt-3 border-t border-slate-800/80 space-y-2 text-xs">
          <p className="text-slate-400">
            Stage: <span className="text-slate-200">{profile.educationStage}</span>
          </p>
          <p className="text-slate-400">
            Target: <span className="text-slate-200">{profile.targetCareer}</span>
          </p>
          <p className="text-slate-400">
            Archetype: <span className="text-indigo-300">{profile.careerTwin.archetype}</span>
          </p>
        </div>

        <div className="pt-3 border-t border-slate-800/80 space-y-2">
          <p className="text-xs font-medium text-slate-300">Suggested Prompts</p>
          <div className="space-y-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => sendMessage(q)}
                className="w-full text-left p-2.5 rounded-lg bg-[#131C33] hover:bg-[#192340] border border-slate-800 text-xs text-slate-300 hover:text-slate-100 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chat Thread */}
      <div className="lg:col-span-8 rounded-xl bg-[#0F1629] border border-slate-800/90 flex flex-col min-h-[540px] max-h-[75vh]">
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {profile.mentorHistory.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-[#131C33] border border-slate-800 text-slate-200'
                }`}
              >
                <p>{msg.content}</p>
                {msg.nextBestAction && (
                  <div className="mt-3 pt-2.5 border-t border-slate-700/80 flex items-start gap-2 text-xs text-indigo-300">
                    <ArrowRight className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      <strong>Next Best Action:</strong> {msg.nextBestAction}
                    </span>
                  </div>
                )}
              </div>
              <span className="mt-1 text-[11px] text-slate-500">
                {msg.role === 'user' ? profile.name.split(' ')[0] : 'CareerOS Mentor'}
              </span>
            </div>
          ))}
          {sending && (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
              <span>Consulting your Career Twin...</span>
            </div>
          )}
        </div>

        {error && (
          <div className="mx-6 mb-3 p-3 rounded-lg bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-4 border-t border-slate-800/80 flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about streams, skills, projects, internships, or career trade-offs..."
            className="flex-1 rounded-lg bg-[#131C33] border border-slate-700/80 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};
