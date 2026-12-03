import React, { useState } from 'react';
import { Loader2, Mic, Send } from 'lucide-react';
import { careerApi } from '../services/api';
import type { StudentProfile } from '../types/career';

interface MockInterviewScreenProps {
  profile: StudentProfile;
  onUpdateProfile: (profile: StudentProfile) => void;
}

const INTERVIEW_TYPES = ['Technical', 'Behavioral', 'System & Case'] as const;

export const MockInterviewScreen: React.FC<MockInterviewScreenProps> = ({
  profile,
  onUpdateProfile,
}) => {
  const [targetRole, setTargetRole] = useState(profile.targetCareer);
  const [interviewType, setInterviewType] = useState<(typeof INTERVIEW_TYPES)[number]>('Technical');
  const [currentQuestion, setCurrentQuestion] = useState<string | null>(null);
  const [focusHint, setFocusHint] = useState<string | null>(null);
  const [answer, setAnswer] = useState('');
  const [loadingQ, setLoadingQ] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const avgScore =
    profile.interviewHistory.length > 0
      ? Math.round(
          profile.interviewHistory.reduce((acc, r) => acc + r.score, 0) /
            profile.interviewHistory.length
        )
      : null;

  const handleStartQuestion = async () => {
    setError(null);
    setLoadingQ(true);
    try {
      const res = await careerApi.startMockInterview({
        profileId: profile.id,
        targetRole: targetRole.trim() || profile.targetCareer,
        interviewType,
      });
      setCurrentQuestion(res.question);
      setFocusHint(res.focusHint);
      setAnswer('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate interview question.');
    } finally {
      setLoadingQ(false);
    }
  };

  const handleSubmitAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentQuestion || !answer.trim()) return;
    setError(null);
    setEvaluating(true);
    try {
      const res = await careerApi.evaluateMockInterview({
        profileId: profile.id,
        targetRole: targetRole.trim() || profile.targetCareer,
        interviewType,
        question: currentQuestion,
        answer: answer.trim(),
      });
      onUpdateProfile(res.profile);
      setCurrentQuestion(null);
      setFocusHint(null);
      setAnswer('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate answer.');
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Setup & Active Session */}
      <div className="rounded-xl bg-[#0F1629] border border-slate-800/90 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-50">
              AI Mock Interview Studio
            </h2>
            <p className="text-sm text-slate-400">
              Practice role-specific technical, behavioral, and case questions with structured AI
              scoring and improvement feedback.
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs text-slate-400">Average Score</p>
            <p className="font-mono-num text-2xl font-semibold text-indigo-300">
              {avgScore !== null ? `${avgScore}/100` : 'No sessions yet'}
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-12 gap-3 items-end pt-2 border-t border-slate-800/80">
          <div className="sm:col-span-5">
            <label htmlFor="mi-role" className="block text-xs font-medium text-slate-300 mb-1">
              Target Role
            </label>
            <input
              id="mi-role"
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="w-full rounded-lg bg-[#131C33] border border-slate-700/80 px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="sm:col-span-4">
            <span className="block text-xs font-medium text-slate-300 mb-1">Interview Focus</span>
            <div className="inline-flex w-full items-center gap-1 p-1 rounded-lg bg-[#080D1A] border border-slate-800">
              {INTERVIEW_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setInterviewType(type)}
                  className={`flex-1 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    interviewType === type
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
          <div className="sm:col-span-3">
            <button
              type="button"
              disabled={loadingQ}
              onClick={handleStartQuestion}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium whitespace-nowrap disabled:opacity-60"
            >
              {loadingQ ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{loadingQ ? 'Preparing...' : 'New Question'}</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-lg bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200">
            {error}
          </div>
        )}

        {currentQuestion && (
          <form
            onSubmit={handleSubmitAnswer}
            className="mt-4 p-5 rounded-xl bg-[#131C33] border border-indigo-500/40 space-y-4"
          >
            <div>
              <p className="text-xs font-medium text-indigo-300">
                {interviewType} Question · {targetRole}
              </p>
              <p className="mt-1.5 font-display text-lg font-semibold text-slate-50">
                {currentQuestion}
              </p>
              {focusHint && <p className="mt-1.5 text-xs text-slate-400">Tip: {focusHint}</p>}
            </div>

            <div>
              <label htmlFor="mi-answer" className="block text-xs font-medium text-slate-300 mb-1.5">
                Your Response
              </label>
              <textarea
                id="mi-answer"
                rows={5}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Write your structured answer here (explain context, steps, trade-offs, and outcome)..."
                className="w-full rounded-lg bg-[#080D1A] border border-slate-700/80 px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={evaluating || answer.trim().length < 10}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium disabled:opacity-50"
              >
                {evaluating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Evaluating Response...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Submit & Get Feedback</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Interview Feedback History */}
      <div className="space-y-4">
        <h3 className="font-display text-lg font-semibold text-slate-100">
          Past Practice Evaluations ({profile.interviewHistory.length})
        </h3>
        {profile.interviewHistory.length === 0 ? (
          <div className="rounded-xl bg-[#0F1629] border border-slate-800/90 p-8 text-center text-sm text-slate-400">
            Click "New Question" above to start your first AI Mock Interview and build your feedback
            record.
          </div>
        ) : (
          profile.interviewHistory.map((item) => (
            <div
              key={item.id}
              className="rounded-xl bg-[#0F1629] border border-slate-800/90 p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-400">
                  {item.interviewType} · {item.targetRole}
                </p>
                <span className="font-mono-num text-sm font-semibold text-indigo-300">
                  Score: {item.score}/100
                </span>
              </div>

              <div>
                <p className="font-display text-base font-semibold text-slate-100">{item.question}</p>
                <p className="mt-2 text-xs text-slate-300 bg-[#131C33] p-3.5 rounded-lg border border-slate-800">
                  {item.answer}
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="font-semibold text-emerald-300 mb-1.5">Strengths</p>
                  <ul className="space-y-1 text-slate-300">
                    {item.strengths.map((s, idx) => (
                      <li key={idx}>• {s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-amber-300 mb-1.5">Areas to Improve</p>
                  <ul className="space-y-1 text-slate-300">
                    {item.improvements.map((imp, idx) => (
                      <li key={idx}>• {imp}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <p className="text-xs text-slate-400 pt-2 border-t border-slate-800/80">
                <strong className="text-slate-200">Model Answer Guidance:</strong> {item.modelGuidance}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
