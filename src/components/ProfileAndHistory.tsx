import { useEffect, useState } from 'react';
import { CalendarClock, FileText, HelpCircle, Layers, Loader2, Trash2, User } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type {
  DashboardData,
  SavedFlashcardDeck,
  SavedNote,
  SavedQuiz,
  SavedStudyPlan,
  UserProfile,
} from '../types';

interface ProfileAndHistoryProps {
  user: UserProfile;
  dashboardData: DashboardData | null;
  onUserUpdated: (user: UserProfile) => void;
  onDataChanged: () => void;
}

export default function ProfileAndHistory({
  user,
  dashboardData,
  onUserUpdated,
  onDataChanged,
}: ProfileAndHistoryProps) {
  const [name, setName] = useState(user.name);
  const [educationLevel, setEducationLevel] = useState(user.educationLevel);
  const [course, setCourse] = useState(user.course);
  const [studyGoal, setStudyGoal] = useState(user.studyGoal);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [historyTab, setHistoryTab] = useState<'notes' | 'quizzes' | 'flashcards' | 'plans'>('notes');
  const [notes, setNotes] = useState<SavedNote[]>([]);
  const [quizzes, setQuizzes] = useState<SavedQuiz[]>([]);
  const [decks, setDecks] = useState<SavedFlashcardDeck[]>([]);
  const [plans, setPlans] = useState<SavedStudyPlan[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const loadAllHistory = async () => {
    setLoadingHistory(true);
    try {
      const [nRes, qRes, fRes, pRes] = await Promise.all([
        apiRequest<{ notes: SavedNote[] }>('/api/notes'),
        apiRequest<{ quizzes: SavedQuiz[] }>('/api/quizzes'),
        apiRequest<{ decks: SavedFlashcardDeck[] }>('/api/flashcards'),
        apiRequest<{ plans: SavedStudyPlan[] }>('/api/study-plans'),
      ]);
      setNotes(nRes.notes);
      setQuizzes(qRes.quizzes);
      setDecks(fRes.decks);
      setPlans(pRes.plans);
    } catch {
      // handled gracefully
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadAllHistory();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await apiRequest<{ user: UserProfile }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ name, educationLevel, course, studyGoal }),
      });
      onUserUpdated(res.user);
      setMessage('Profile updated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (type: 'notes' | 'quizzes' | 'flashcards' | 'study-plans', id: string) => {
    try {
      await apiRequest(`/api/${type}/${id}`, { method: 'DELETE' });
      if (type === 'notes') setNotes((prev) => prev.filter((i) => i.id !== id));
      if (type === 'quizzes') setQuizzes((prev) => prev.filter((i) => i.id !== id));
      if (type === 'flashcards') setDecks((prev) => prev.filter((i) => i.id !== id));
      if (type === 'study-plans') setPlans((prev) => prev.filter((i) => i.id !== id));
      onDataChanged();
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-8">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Profile & Study History</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Manage your student profile, view learning statistics, and organize your saved content.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Profile Card */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="h-11 w-11 rounded-full bg-[#6366F1]/10 text-[#6366F1] dark:text-[#818CF8] flex items-center justify-center">
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display font-semibold text-slate-900 dark:text-white">{user.name}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {user.email} · Joined {new Date(user.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 py-2 text-xs">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
              <p className="text-slate-500">Notes Saved</p>
              <p className="font-display text-lg font-bold tabular-nums mt-0.5">{notes.length}</p>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60">
              <p className="text-slate-500">Quizzes Taken</p>
              <p className="font-display text-lg font-bold tabular-nums mt-0.5">
                {quizzes.length} ({dashboardData?.stats.avgQuizScore ?? 0}% avg)
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Education Level</label>
            <input
              type="text"
              required
              value={educationLevel}
              onChange={(e) => setEducationLevel(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Course / Degree</label>
            <input
              type="text"
              required
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Main Study Goal</label>
            <input
              type="text"
              required
              value={studyGoal}
              onChange={(e) => setStudyGoal(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
          {message && <p className="text-xs text-emerald-600 dark:text-emerald-400">{message}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 px-4 rounded-lg bg-[#6366F1] hover:bg-[#4F46E5] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Save Profile Changes</span>
          </button>
        </form>

        {/* Saved Content History */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(
              [
                { id: 'notes', label: `Saved Notes (${notes.length})`, icon: FileText },
                { id: 'quizzes', label: `Quiz History (${quizzes.length})`, icon: HelpCircle },
                { id: 'flashcards', label: `Flashcards (${decks.length})`, icon: Layers },
                { id: 'plans', label: `Study Plans (${plans.length})`, icon: CalendarClock },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setHistoryTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    historyTab === tab.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {loadingHistory ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#6366F1]" />
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {historyTab === 'notes' &&
                (notes.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">No saved notes yet.</p>
                ) : (
                  notes.map((n) => (
                    <div key={n.id} className="py-3.5 flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">{n.topic}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {n.subject} · {n.difficulty} · {new Date(n.createdAt).toLocaleDateString()}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                          {n.content.overview}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDelete('notes', n.id)}
                        aria-label={`Delete ${n.topic}`}
                        className="p-2 text-slate-400 hover:text-red-600 shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                ))}

              {historyTab === 'quizzes' &&
                (quizzes.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">No quiz attempts recorded yet.</p>
                ) : (
                  quizzes.map((q) => (
                    <div key={q.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">{q.topic}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                          {q.subject} · Score: {q.score}/{q.totalQuestions} (
                          {Math.round((q.score / q.totalQuestions) * 100)}%) · {new Date(q.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDelete('quizzes', q.id)}
                        aria-label={`Delete quiz ${q.topic}`}
                        className="p-2 text-slate-400 hover:text-red-600 shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                ))}

              {historyTab === 'flashcards' &&
                (decks.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">No saved flashcard decks yet.</p>
                ) : (
                  decks.map((d) => (
                    <div key={d.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">{d.topic}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                          {d.subject} · {d.cards.filter((c) => c.status === 'learned').length}/{d.cards.length} learned ·{' '}
                          {new Date(d.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDelete('flashcards', d.id)}
                        aria-label={`Delete deck ${d.topic}`}
                        className="p-2 text-slate-400 hover:text-red-600 shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                ))}

              {historyTab === 'plans' &&
                (plans.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">No saved study plans yet.</p>
                ) : (
                  plans.map((p) => (
                    <div key={p.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">{p.title}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                          {p.config.dailyHours}h/day · {p.schedule.tasks.filter((t) => t.completed).length}/
                          {p.schedule.tasks.length} tasks done · {new Date(p.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDelete('study-plans', p.id)}
                        aria-label={`Delete study plan ${p.title}`}
                        className="p-2 text-slate-400 hover:text-red-600 shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
