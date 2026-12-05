import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  HelpCircle,
  Layers,
  Lightbulb,
  Plus,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { AppSection, DashboardData, UserProfile } from '../types';

interface DashboardHomeProps {
  user: UserProfile;
  data: DashboardData | null;
  loading: boolean;
  onNavigate: (section: AppSection) => void;
  onRefresh: () => void;
}

export default function DashboardHome({ user, data, loading, onNavigate, onRefresh }: DashboardHomeProps) {
  const [showLogSession, setShowLogSession] = useState(false);
  const [sessionSubject, setSessionSubject] = useState('');
  const [sessionTitle, setSessionTitle] = useState('');
  const [sessionMinutes, setSessionMinutes] = useState(30);
  const [savingSession, setSavingSession] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const todayFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  const handleLogSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setSessionError(null);
    setSavingSession(true);
    try {
      await apiRequest('/api/activity/study-session', {
        method: 'POST',
        body: JSON.stringify({
          subject: sessionSubject,
          title: sessionTitle,
          minutes: sessionMinutes,
        }),
      });
      setSessionSubject('');
      setSessionTitle('');
      setSessionMinutes(30);
      setShowLogSession(false);
      onRefresh();
    } catch (err) {
      setSessionError(err instanceof Error ? err.message : 'Unable to log study session.');
    } finally {
      setSavingSession(false);
    }
  };

  const quickActions: Array<{
    section: AppSection;
    title: string;
    desc: string;
    icon: typeof FileText;
  }> = [
    {
      section: 'notes',
      title: 'Generate AI Notes',
      desc: 'Turn lecture text into structured notes & PDFs',
      icon: FileText,
    },
    {
      section: 'quiz',
      title: 'Create AI Quiz',
      desc: 'Test yourself with MCQs, True/False & blanks',
      icon: HelpCircle,
    },
    {
      section: 'explainer',
      title: 'Explain a Topic',
      desc: 'Step-by-step clarity in simple English or Hindi',
      icon: Lightbulb,
    },
    {
      section: 'planner',
      title: 'Create Study Plan',
      desc: 'Realistic timetable balanced around exam dates',
      icon: CalendarClock,
    },
    {
      section: 'flashcards',
      title: 'Generate Flashcards',
      desc: 'Active-recall flip cards from your notes',
      icon: Layers,
    },
  ];

  const maxWeeklyMinutes = Math.max(60, ...(data?.weeklyProgress.map((d) => d.minutes) ?? [60]));

  const formatHoursMinutes = (mins: number) => {
    if (mins < 60) return `${mins}m`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  };

  return (
    <div className="space-y-8">
      {/* Header Welcome Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">{todayFormatted}</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-1">
            Welcome back, {user.name.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            {user.educationLevel} · {user.course} · Goal: {user.studyGoal}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowLogSession((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#6366F1] hover:bg-[#4F46E5] rounded-lg whitespace-nowrap shrink-0 transition-colors self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Log Study Session</span>
        </button>
      </div>

      {showLogSession && (
        <form
          onSubmit={handleLogSession}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-base">Record Study Time</h2>
            <button
              type="button"
              onClick={() => setShowLogSession(false)}
              className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Cancel
            </button>
          </div>
          {sessionError && <p className="text-sm text-red-600 dark:text-red-400">{sessionError}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Subject</label>
              <input
                type="text"
                required
                value={sessionSubject}
                onChange={(e) => setSessionSubject(e.target.value)}
                placeholder="e.g. Data Structures"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Topic / Focus</label>
              <input
                type="text"
                required
                value={sessionTitle}
                onChange={(e) => setSessionTitle(e.target.value)}
                placeholder="e.g. Solved Graph BFS problems"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Minutes</label>
              <input
                type="number"
                min={5}
                max={240}
                required
                value={sessionMinutes}
                onChange={(e) => setSessionMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm tabular-nums"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingSession}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#6366F1] hover:bg-[#4F46E5] rounded-lg disabled:opacity-60"
            >
              {savingSession ? 'Saving...' : 'Save Session'}
            </button>
          </div>
        </form>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Notes Created</p>
          <p className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-2">
            {loading ? '—' : data?.stats.totalNotes ?? 0}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            Limit: {user.usage.savedNotesCount}/{user.usage.savedNotesLimit} saved
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Quizzes Attempted</p>
          <p className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-2">
            {loading ? '—' : data?.stats.totalQuizzes ?? 0}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            Avg score: {data?.stats.avgQuizScore ?? 0}%
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Study Time Logged</p>
          <p className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-2">
            {loading ? '—' : formatHoursMinutes(data?.stats.totalStudyMinutes ?? 0)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Across AI tools & manual logs
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Flashcards Mastered</p>
          <p className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-2">
            {loading ? '—' : `${data?.stats.learnedFlashcards ?? 0} / ${data?.stats.totalFlashcards ?? 0}`}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            Daily AI quota: {user.usage.dailyAiUsed}/{user.usage.dailyAiLimit}
          </p>
        </div>
      </div>

      {/* 5 Quick Action Cards */}
      <div>
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.section}
                type="button"
                onClick={() => onNavigate(action.section)}
                className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-[#6366F1] dark:hover:border-[#6366F1] rounded-xl p-5 transition-colors flex flex-col justify-between group"
              >
                <div>
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#6366F1]/10 text-[#6366F1] dark:text-[#818CF8] mb-3">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {action.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">{action.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#6366F1] dark:text-[#818CF8]">
                  <span>Open tool</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Weekly Progress + Recent Activity & Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Weekly Learning Progress */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Weekly Learning Progress
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Study minutes logged over the last 7 days
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {data?.weeklyProgress.reduce((acc, d) => acc + d.minutes, 0) ?? 0} mins total
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 pt-4">
            {(data?.weeklyProgress ?? []).map((day) => {
              const heightPct = day.minutes > 0 ? Math.max(12, Math.round((day.minutes / maxWeeklyMinutes) * 100)) : 4;
              return (
                <div key={day.date} className="flex flex-col items-center justify-end h-full gap-2">
                  <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {day.minutes > 0 ? `${day.minutes}m` : '0'}
                  </span>
                  <div className="w-full max-w-[40px] flex-1 flex items-end bg-slate-100 dark:bg-slate-800 rounded-md overflow-hidden">
                    <div
                      className={`w-full rounded-t-md transition-all duration-300 ${
                        day.minutes > 0 ? 'bg-[#6366F1]' : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">{day.day}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Upcoming Study Tasks */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Upcoming Study Tasks
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="text-xs font-medium text-[#6366F1] hover:underline"
              >
                Open Planner
              </button>
            </div>

            {data?.upcomingTasks && data.upcomingTasks.length > 0 ? (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.upcomingTasks.map((task) => (
                  <li key={task.id} className="py-3 flex items-start gap-3">
                    {task.completed ? (
                      <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 mt-0.5 shrink-0" />
                    ) : (
                      <Circle className="h-4.5 w-4.5 text-slate-400 mt-0.5 shrink-0" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{task.task}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        {task.subject} · {task.day} · {task.durationMinutes}m
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="py-8 text-center">
                <CalendarClock className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm text-slate-600 dark:text-slate-400">No upcoming tasks scheduled yet.</p>
                <button
                  type="button"
                  onClick={() => onNavigate('planner')}
                  className="mt-3 px-3.5 py-2 text-xs font-semibold text-white bg-[#6366F1] hover:bg-[#4F46E5] rounded-lg"
                >
                  Create Study Plan
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white mb-4">Recent Activity</h2>
        {data?.recentActivity && data.recentActivity.length > 0 ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.recentActivity.map((item) => (
              <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <BookOpen className="h-4 w-4 text-[#6366F1] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{item.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.subject} · {item.activity_type}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {item.minutes}m
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{new Date(item.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Generate your first AI study note, take a quiz, or log a study session to see your recent activity here.
          </p>
        )}
      </div>
    </div>
  );
}
