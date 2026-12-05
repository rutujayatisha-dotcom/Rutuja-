import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  CalendarClock,
  CreditCard,
  FileText,
  GraduationCap,
  HelpCircle,
  Home,
  Layers,
  Lightbulb,
  LogOut,
  Menu,
  Moon,
  Sun,
  User,
  X,
} from 'lucide-react';
import { apiRequest, setAuthToken } from './lib/api';
import type { AppSection, DashboardData, UsageInfo, UserProfile } from './types';
import LandingPage from './components/LandingPage';
import AuthView from './components/AuthView';
import DashboardHome from './components/DashboardHome';
import NotesGenerator from './components/NotesGenerator';
import QuizGenerator from './components/QuizGenerator';
import TopicExplainer from './components/TopicExplainer';
import StudyPlanner from './components/StudyPlanner';
import FlashcardsStudio from './components/FlashcardsStudio';
import ProfileAndHistory from './components/ProfileAndHistory';
import SubscriptionAndAdmin from './components/SubscriptionAndAdmin';

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authMode, setAuthMode] = useState<'login' | 'signup' | null>(null);
  const [activeSection, setActiveSection] = useState<AppSection>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loadingDashboard, setLoadingDashboard] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const fetchDashboard = useCallback(async () => {
    if (!user) return;
    setLoadingDashboard(true);
    try {
      const data = await apiRequest<DashboardData>('/api/dashboard');
      setDashboardData(data);
      setUser((prev) => (prev ? { ...prev, usage: data.usage } : prev));
    } catch {
      // handled gracefully
    } finally {
      setLoadingDashboard(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (user) {
      fetchDashboard();
    }
  }, [user?.id, fetchDashboard]);

  const handleAuthSuccess = (token: string, loggedInUser: UserProfile) => {
    setAuthToken(token);
    setUser(loggedInUser);
    setAuthMode(null);
    setActiveSection('dashboard');
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setDashboardData(null);
    setAuthMode(null);
    setSidebarOpen(false);
  };

  const handleUsageUpdate = (usage: UsageInfo) => {
    setUser((prev) => (prev ? { ...prev, usage } : prev));
  };

  if (!user) {
    if (authMode) {
      return (
        <AuthView
          initialMode={authMode}
          onSuccess={handleAuthSuccess}
          onBack={() => setAuthMode(null)}
        />
      );
    }
    return (
      <LandingPage
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        onOpenAuth={(mode) => setAuthMode(mode)}
      />
    );
  }

  const navItems: Array<{ id: AppSection; label: string; icon: typeof Home; adminOnly?: boolean }> = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'notes', label: 'AI Notes', icon: FileText },
    { id: 'quiz', label: 'AI Quiz', icon: HelpCircle },
    { id: 'explainer', label: 'Topic Explainer', icon: Lightbulb },
    { id: 'planner', label: 'Study Planner', icon: CalendarClock },
    { id: 'flashcards', label: 'Flashcards', icon: Layers },
    { id: 'profile', label: 'Profile & History', icon: User },
    { id: 'plans', label: 'Plans & Usage', icon: CreditCard },
    { id: 'admin', label: 'Admin Analytics', icon: BarChart3, adminOnly: true },
  ];

  const visibleNavItems = navItems.filter((item) => !item.adminOnly || user.role === 'admin');
  const currentNavLabel = visibleNavItems.find((i) => i.id === activeSection)?.label ?? 'Dashboard';

  const selectSection = (section: AppSection) => {
    setActiveSection(section);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#F8FAFC] flex transition-colors duration-200">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between transform transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="h-16 px-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <button
              type="button"
              onClick={() => selectSection('dashboard')}
              className="flex items-center gap-2.5 font-display font-bold text-base text-slate-900 dark:text-white whitespace-nowrap shrink-0"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#6366F1] text-white">
                <GraduationCap className="h-4.5 w-4.5" />
              </span>
              <span>StudyMate AI</span>
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectSection(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#6366F1] text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom User & Theme Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-slate-900 dark:text-white truncate">{user.name}</p>
            <p className="text-slate-500 dark:text-slate-400 truncate tabular-nums">
              {user.usage.planLabel} · {user.usage.dailyAiUsed}/{user.usage.dailyAiLimit} AI today
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{darkMode ? 'Light' : 'Dark'}</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-6 lg:px-8 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="text-sm text-slate-500 dark:text-slate-400 truncate">
              <span>StudyMate AI</span>
              <span className="mx-2" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 dark:text-white">{currentNavLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 shrink-0">
            <span className="hidden sm:inline tabular-nums">
              AI Quota: {user.usage.dailyAiUsed}/{user.usage.dailyAiLimit}
            </span>
            <button
              type="button"
              onClick={() => selectSection('profile')}
              className="font-semibold text-slate-800 dark:text-slate-200 hover:text-[#6366F1] whitespace-nowrap shrink-0"
            >
              {user.name}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeSection === 'dashboard' && (
            <DashboardHome
              user={user}
              data={dashboardData}
              loading={loadingDashboard}
              onNavigate={selectSection}
              onRefresh={fetchDashboard}
            />
          )}
          {activeSection === 'notes' && (
            <NotesGenerator onUsageUpdate={handleUsageUpdate} onDataChanged={fetchDashboard} />
          )}
          {activeSection === 'quiz' && (
            <QuizGenerator onUsageUpdate={handleUsageUpdate} onDataChanged={fetchDashboard} />
          )}
          {activeSection === 'explainer' && (
            <TopicExplainer onUsageUpdate={handleUsageUpdate} onDataChanged={fetchDashboard} />
          )}
          {activeSection === 'planner' && (
            <StudyPlanner onUsageUpdate={handleUsageUpdate} onDataChanged={fetchDashboard} />
          )}
          {activeSection === 'flashcards' && (
            <FlashcardsStudio onUsageUpdate={handleUsageUpdate} onDataChanged={fetchDashboard} />
          )}
          {activeSection === 'profile' && (
            <ProfileAndHistory
              user={user}
              dashboardData={dashboardData}
              onUserUpdated={(updated) => setUser(updated)}
              onDataChanged={fetchDashboard}
            />
          )}
          {activeSection === 'plans' && <SubscriptionAndAdmin user={user} showAdmin={false} />}
          {activeSection === 'admin' && <SubscriptionAndAdmin user={user} showAdmin={true} />}
        </main>
      </div>
    </div>
  );
}
