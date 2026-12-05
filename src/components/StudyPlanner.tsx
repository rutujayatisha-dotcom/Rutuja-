import { useEffect, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Circle,
  Edit3,
  Loader2,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { GeneratedStudyPlan, SavedStudyPlan, StudyPlanTask, UsageInfo } from '../types';

interface StudyPlannerProps {
  onUsageUpdate: (usage: UsageInfo) => void;
  onDataChanged: () => void;
}

interface SubjectConfig {
  name: string;
  examDate: string;
  difficult: boolean;
}

export default function StudyPlanner({ onUsageUpdate, onDataChanged }: StudyPlannerProps) {
  const [subjects, setSubjects] = useState<SubjectConfig[]>([
    { name: 'Data Structures & Algorithms', examDate: '', difficult: true },
    { name: 'Operating Systems', examDate: '', difficult: false },
  ]);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [dailyHours, setDailyHours] = useState(4);
  const [preferredTime, setPreferredTime] = useState('Morning (8 AM - 12 PM)');
  const [breakPreference, setBreakPreference] = useState('Pomodoro (25m study / 5m break)');

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'tasks' | 'daily' | 'weekly' | 'reminders'>('tasks');
  const [currentPlan, setCurrentPlan] = useState<GeneratedStudyPlan | null>(null);
  const [activeSavedPlanId, setActiveSavedPlanId] = useState<string | null>(null);
  const [savedPlans, setSavedPlans] = useState<SavedStudyPlan[]>([]);

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTaskTitle, setEditTaskTitle] = useState('');
  const [editTaskMinutes, setEditTaskMinutes] = useState(30);

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSubject, setNewTaskSubject] = useState('');
  const [newTaskDay, setNewTaskDay] = useState('Today');

  const loadPlans = async () => {
    try {
      const res = await apiRequest<{ plans: SavedStudyPlan[] }>('/api/study-plans');
      setSavedPlans(res.plans);
      if (res.plans.length > 0 && !currentPlan) {
        setCurrentPlan(res.plans[0].schedule);
        setActiveSavedPlanId(res.plans[0].id);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadPlans();
  }, []);

  const addSubject = () => {
    const trimmed = newSubjectName.trim();
    if (!trimmed || subjects.length >= 12) return;
    if (subjects.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) return;
    setSubjects((prev) => [...prev, { name: trimmed, examDate: '', difficult: false }]);
    setNewSubjectName('');
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (subjects.length === 0 || generating) return;
    setError(null);
    setNotice(null);
    setGenerating(true);

    try {
      const payload = {
        subjects: subjects.map((s) => s.name),
        dailyHours,
        examDates: subjects.map((s) => ({ subject: s.name, date: s.examDate })),
        difficultSubjects: subjects.filter((s) => s.difficult).map((s) => s.name),
        preferredTime,
        breakPreference,
      };
      const res = await apiRequest<{ plan: GeneratedStudyPlan; usage: UsageInfo }>('/api/ai/study-plan', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setCurrentPlan(res.plan);
      setActiveSavedPlanId(null);
      onUsageUpdate(res.usage);
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate study plan.');
    } finally {
      setGenerating(false);
    }
  };

  const persistPlanUpdate = async (updatedSchedule: GeneratedStudyPlan) => {
    if (!activeSavedPlanId) return;
    try {
      await apiRequest(`/api/study-plans/${activeSavedPlanId}`, {
        method: 'PATCH',
        body: JSON.stringify({ schedule: updatedSchedule }),
      });
      setSavedPlans((prev) =>
        prev.map((p) => (p.id === activeSavedPlanId ? { ...p, schedule: updatedSchedule } : p)),
      );
      onDataChanged();
    } catch {
      // ignore
    }
  };

  const handleSavePlan = async () => {
    if (!currentPlan || saving) return;
    setSaving(true);
    setError(null);
    try {
      const title = `${subjects.slice(0, 2).map((s) => s.name).join(' & ')}${subjects.length > 2 ? ` +${subjects.length - 2}` : ''}`;
      const res = await apiRequest<{ plan: SavedStudyPlan }>('/api/study-plans', {
        method: 'POST',
        body: JSON.stringify({
          title,
          config: {
            subjects: subjects.map((s) => s.name),
            dailyHours,
            examDates: subjects.map((s) => ({ subject: s.name, date: s.examDate })),
            difficultSubjects: subjects.filter((s) => s.difficult).map((s) => s.name),
            preferredTime,
            breakPreference,
          },
          schedule: currentPlan,
        }),
      });
      setSavedPlans((prev) => [res.plan, ...prev]);
      setActiveSavedPlanId(res.plan.id);
      setNotice('Study plan saved to your account.');
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save study plan.');
    } finally {
      setSaving(false);
    }
  };

  const toggleTask = (taskId: string) => {
    if (!currentPlan) return;
    const updated: GeneratedStudyPlan = {
      ...currentPlan,
      tasks: currentPlan.tasks.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t)),
    };
    setCurrentPlan(updated);
    persistPlanUpdate(updated);
  };

  const deleteTask = (taskId: string) => {
    if (!currentPlan) return;
    const updated: GeneratedStudyPlan = {
      ...currentPlan,
      tasks: currentPlan.tasks.filter((t) => t.id !== taskId),
    };
    setCurrentPlan(updated);
    persistPlanUpdate(updated);
  };

  const saveTaskEdit = (taskId: string) => {
    if (!currentPlan || !editTaskTitle.trim()) return;
    const updated: GeneratedStudyPlan = {
      ...currentPlan,
      tasks: currentPlan.tasks.map((t) =>
        t.id === taskId ? { ...t, task: editTaskTitle.trim(), durationMinutes: Math.max(5, editTaskMinutes) } : t,
      ),
    };
    setCurrentPlan(updated);
    setEditingTaskId(null);
    persistPlanUpdate(updated);
  };

  const handleAddCustomTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPlan || !newTaskTitle.trim()) return;
    const newTask: StudyPlanTask = {
      id: `custom-${Date.now()}`,
      day: newTaskDay,
      timeSlot: preferredTime.split(' ')[0] || 'Flexible',
      subject: newTaskSubject.trim() || subjects[0]?.name || 'General',
      task: newTaskTitle.trim(),
      durationMinutes: 45,
      priority: 'normal',
      completed: false,
    };
    const updated: GeneratedStudyPlan = {
      ...currentPlan,
      tasks: [...currentPlan.tasks, newTask],
    };
    setCurrentPlan(updated);
    setNewTaskTitle('');
    setNewTaskSubject('');
    persistPlanUpdate(updated);
  };

  const handleDeleteSavedPlan = async (id: string) => {
    try {
      await apiRequest(`/api/study-plans/${id}`, { method: 'DELETE' });
      setSavedPlans((prev) => prev.filter((p) => p.id !== id));
      if (activeSavedPlanId === id) {
        setActiveSavedPlanId(null);
        setCurrentPlan(null);
      }
      onDataChanged();
    } catch {
      // ignore
    }
  };

  const totalTasks = currentPlan?.tasks.length ?? 0;
  const completedTasks = currentPlan?.tasks.filter((t) => t.completed).length ?? 0;
  const progressPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">AI Study Planner</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Build a realistic daily and weekly study schedule tailored to your exam dates, difficult subjects, and energy windows.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Config Form */}
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
        >
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
              Subjects, Exam Dates & Difficulty
            </label>
            <div className="flex gap-2 mb-3">
              <input
                type="text"
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSubject();
                  }
                }}
                placeholder="Add subject (e.g. Calculus II)"
                className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
              <button
                type="button"
                onClick={addSubject}
                className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-sm font-medium inline-flex items-center gap-1"
              >
                <Plus className="h-4 w-4" />
                <span>Add</span>
              </button>
            </div>

            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {subjects.map((sub, idx) => (
                <div
                  key={sub.name}
                  className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">{sub.name}</span>
                    <button
                      type="button"
                      onClick={() => setSubjects((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label={`Remove ${sub.name}`}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      type="date"
                      value={sub.examDate}
                      onChange={(e) =>
                        setSubjects((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, examDate: e.target.value } : item)),
                        )
                      }
                      aria-label={`Exam date for ${sub.name}`}
                      className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                    />
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sub.difficult}
                        onChange={(e) =>
                          setSubjects((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, difficult: e.target.checked } : item)),
                          )
                        }
                        className="rounded border-slate-300 text-[#6366F1]"
                      />
                      <span>Difficult subject</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Available Daily Study Hours
              </label>
              <span className="text-xs font-mono font-semibold tabular-nums text-[#6366F1]">{dailyHours} hours / day</span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={dailyHours}
              onChange={(e) => setDailyHours(Number(e.target.value))}
              className="w-full accent-[#6366F1]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Preferred Study Time
              </label>
              <select
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              >
                <option value="Morning (8 AM - 12 PM)">Morning (8 AM - 12 PM)</option>
                <option value="Afternoon (1 PM - 5 PM)">Afternoon (1 PM - 5 PM)</option>
                <option value="Evening (5 PM - 9 PM)">Evening (5 PM - 9 PM)</option>
                <option value="Night (8 PM - 12 AM)">Night (8 PM - 12 AM)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Break Preference
              </label>
              <select
                value={breakPreference}
                onChange={(e) => setBreakPreference(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              >
                <option value="Pomodoro (25m study / 5m break)">Pomodoro (25m / 5m)</option>
                <option value="Balanced (50m study / 10m break)">Balanced (50m / 10m)</option>
                <option value="Deep Work (90m study / 20m break)">Deep Work (90m / 20m)</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={generating || subjects.length === 0}
            className="w-full py-2.5 px-4 rounded-lg bg-[#6366F1] hover:bg-[#4F46E5] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2"
          >
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarClock className="h-4 w-4" />}
            <span>{generating ? 'Building Realistic Timetable...' : 'Generate Study Timetable'}</span>
          </button>

          {/* Saved Plans */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="font-display text-sm font-semibold mb-2">Saved Study Plans ({savedPlans.length})</h3>
            {savedPlans.length === 0 ? (
              <p className="text-xs text-slate-500">No saved plans yet.</p>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {savedPlans.map((p) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border ${
                      activeSavedPlanId === p.id
                        ? 'border-[#6366F1] bg-[#6366F1]/5'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentPlan(p.schedule);
                        setActiveSavedPlanId(p.id);
                      }}
                      className="text-left min-w-0 flex-1"
                    >
                      <p className="text-xs font-semibold truncate">{p.title}</p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {p.config.dailyHours}h/day · {p.schedule.tasks.filter((t) => t.completed).length}/
                        {p.schedule.tasks.length} tasks
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSavedPlan(p.id)}
                      aria-label="Delete study plan"
                      className="p-1 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </form>

        {/* Timetable Display */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 min-h-[520px]">
          {!currentPlan && !generating && (
            <div className="h-full min-h-[440px] flex flex-col items-center justify-center text-center px-4">
              <CalendarClock className="h-10 w-10 text-slate-300 dark:text-slate-700 mb-3" />
              <h2 className="font-display text-lg font-semibold">Design a sustainable study routine</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mt-1.5">
                Add your subjects, set your daily hour budget, and generate a realistic schedule with built-in breaks and revision reminders.
              </p>
            </div>
          )}

          {generating && (
            <div className="h-full min-h-[440px] flex flex-col items-center justify-center text-center">
              <Loader2 className="h-8 w-8 text-[#6366F1] animate-spin mb-3" />
              <p className="font-display font-semibold">Balancing your study schedule...</p>
              <p className="text-xs text-slate-500 mt-1">Allocating spaced repetition blocks without overbooking.</p>
            </div>
          )}

          {currentPlan && !generating && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Personalized Timetable
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{currentPlan.overview}</p>
                </div>
                {!activeSavedPlanId && (
                  <button
                    type="button"
                    onClick={handleSavePlan}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#6366F1] hover:bg-[#4F46E5] rounded-lg"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{saving ? 'Saving...' : 'Save Plan'}</span>
                  </button>
                )}
              </div>

              {notice && (
                <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300">
                  {notice}
                </div>
              )}

              {/* Progress Tracker */}
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Task Completion Progress</span>
                  <span className="font-mono tabular-nums font-semibold text-[#6366F1]">
                    {completedTasks}/{totalTasks} ({progressPct}%)
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-[#6366F1] transition-all duration-200" style={{ width: `${progressPct}%` }} />
                </div>
              </div>

              {/* View Tabs */}
              <div className="flex flex-wrap gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {(
                  [
                    { id: 'tasks', label: 'Task Checklist' },
                    { id: 'daily', label: 'Daily Schedule' },
                    { id: 'weekly', label: 'Weekly Overview' },
                    { id: 'reminders', label: 'Revision Reminders' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      activeTab === t.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {activeTab === 'tasks' && (
                <div className="space-y-4">
                  <form onSubmit={handleAddCustomTask} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      type="text"
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      placeholder="Add a custom study task..."
                      className="sm:col-span-5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                    />
                    <input
                      type="text"
                      value={newTaskSubject}
                      onChange={(e) => setNewTaskSubject(e.target.value)}
                      placeholder="Subject"
                      className="sm:col-span-3 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                    />
                    <select
                      value={newTaskDay}
                      onChange={(e) => setNewTaskDay(e.target.value)}
                      className="sm:col-span-2 px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                    >
                      {['Today', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(
                        (d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ),
                      )}
                    </select>
                    <button
                      type="submit"
                      className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#6366F1] text-white text-xs font-semibold"
                    >
                      Add Task
                    </button>
                  </form>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {currentPlan.tasks.map((t) => (
                      <div key={t.id} className="py-3 flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => toggleTask(t.id)}
                            aria-label={`Mark ${t.task} complete`}
                            className="mt-0.5 text-slate-400 hover:text-[#6366F1] shrink-0"
                          >
                            {t.completed ? (
                              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                            ) : (
                              <Circle className="h-5 w-5" />
                            )}
                          </button>

                          {editingTaskId === t.id ? (
                            <div className="flex-1 flex flex-wrap gap-2">
                              <input
                                type="text"
                                value={editTaskTitle}
                                onChange={(e) => setEditTaskTitle(e.target.value)}
                                className="flex-1 min-w-[160px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                              />
                              <input
                                type="number"
                                min={5}
                                max={240}
                                value={editTaskMinutes}
                                onChange={(e) => setEditTaskMinutes(Number(e.target.value))}
                                className="w-20 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs tabular-nums"
                              />
                              <button
                                type="button"
                                onClick={() => saveTaskEdit(t.id)}
                                className="px-2.5 py-1 rounded bg-[#6366F1] text-white text-xs font-medium"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingTaskId(null)}
                                className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 text-xs"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="min-w-0 flex-1">
                              <p
                                className={`text-sm font-medium ${
                                  t.completed
                                    ? 'line-through text-slate-400'
                                    : 'text-slate-900 dark:text-white'
                                }`}
                              >
                                {t.task}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                                {t.subject} · {t.day} ({t.timeSlot}) · {t.durationMinutes}m · {t.priority} priority
                              </p>
                            </div>
                          )}
                        </div>

                        {editingTaskId !== t.id && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTaskId(t.id);
                                setEditTaskTitle(t.task);
                                setEditTaskMinutes(t.durationMinutes);
                              }}
                              aria-label="Edit task"
                              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteTask(t.id)}
                              aria-label="Delete task"
                              className="p-1.5 text-slate-400 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'daily' && (
                <div className="space-y-3">
                  {currentPlan.dailySchedule.map((slot, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <p className="font-mono text-xs font-semibold text-[#6366F1] dark:text-[#818CF8]">
                          {slot.timeSlot}
                        </p>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">{slot.subject}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{slot.focus}</p>
                      </div>
                      <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">{slot.breakNote}</span>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'weekly' && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                        <th className="py-2.5 pr-3 font-medium">Day</th>
                        <th className="py-2.5 pr-3 font-medium">Primary Subject</th>
                        <th className="py-2.5 pr-3 font-medium">Secondary</th>
                        <th className="py-2.5 pr-3 font-medium">Revision Focus</th>
                        <th className="py-2.5 font-medium text-right">Hours</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {currentPlan.weeklySchedule.map((row, i) => (
                        <tr key={i}>
                          <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white">{row.day}</td>
                          <td className="py-3 pr-3 text-slate-700 dark:text-slate-300">{row.primarySubject}</td>
                          <td className="py-3 pr-3 text-slate-600 dark:text-slate-400">{row.secondarySubject}</td>
                          <td className="py-3 pr-3 text-slate-600 dark:text-slate-400">{row.revisionFocus}</td>
                          <td className="py-3 text-right font-mono tabular-nums">{row.totalHours}h</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {activeTab === 'reminders' && (
                <div className="space-y-3">
                  {currentPlan.revisionReminders.map((rem, i) => (
                    <div key={i} className="p-4 rounded-lg border border-slate-200 dark:border-slate-800">
                      <p className="text-xs font-semibold text-[#6366F1] dark:text-[#818CF8]">
                        {rem.when} · {rem.subject}
                      </p>
                      <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">{rem.note}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
