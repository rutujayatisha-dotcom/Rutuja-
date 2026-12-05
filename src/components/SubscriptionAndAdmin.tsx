import { useEffect, useState } from 'react';
import { BarChart3, Check, Info, Loader2, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { AdminAnalytics, UserProfile } from '../types';

interface SubscriptionAndAdminProps {
  user: UserProfile;
  showAdmin: boolean;
}

export default function SubscriptionAndAdmin({ user, showAdmin }: SubscriptionAndAdminProps) {
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [loadingAdmin, setLoadingAdmin] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);

  useEffect(() => {
    if (!showAdmin || user.role !== 'admin') return;
    setLoadingAdmin(true);
    apiRequest<AdminAnalytics>('/api/admin/analytics')
      .then((res) => setAnalytics(res))
      .catch((err) => setAdminError(err instanceof Error ? err.message : 'Unable to load analytics.'))
      .finally(() => setLoadingAdmin(false));
  }, [showAdmin, user.role]);

  const aiPct = Math.min(100, Math.round((user.usage.dailyAiUsed / Math.max(1, user.usage.dailyAiLimit)) * 100));
  const notesPct = Math.min(
    100,
    Math.round((user.usage.savedNotesCount / Math.max(1, user.usage.savedNotesLimit)) * 100),
  );

  if (showAdmin) {
    return (
      <div className="space-y-6">
        <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Admin & Platform Analytics
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Aggregated learning usage and platform metrics across StudyMate AI.
          </p>
        </div>

        {loadingAdmin && (
          <div className="py-12 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-[#6366F1]" />
          </div>
        )}

        {adminError && (
          <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300">
            {adminError}
          </div>
        )}

        {analytics && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <p className="text-xs font-medium text-slate-500">Registered Students</p>
                <p className="font-display text-2xl font-bold tabular-nums mt-1">{analytics.totals.users}</p>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <p className="text-xs font-medium text-slate-500">Saved Study Notes</p>
                <p className="font-display text-2xl font-bold tabular-nums mt-1">{analytics.totals.notes}</p>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <p className="text-xs font-medium text-slate-500">Quizzes Completed</p>
                <p className="font-display text-2xl font-bold tabular-nums mt-1">{analytics.totals.quizzes}</p>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <p className="text-xs font-medium text-slate-500">Flashcard Decks</p>
                <p className="font-display text-2xl font-bold tabular-nums mt-1">{analytics.totals.flashcardDecks}</p>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <p className="text-xs font-medium text-slate-500">Study Plans Saved</p>
                <p className="font-display text-2xl font-bold tabular-nums mt-1">{analytics.totals.studyPlans}</p>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <p className="text-xs font-medium text-slate-500">Total Study Minutes Logged</p>
                <p className="font-display text-2xl font-bold tabular-nums mt-1">{analytics.totals.totalStudyMinutes}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <div className="flex items-center gap-2 mb-4">
                  <ShieldCheck className="h-4 w-4 text-[#6366F1]" />
                  <h2 className="font-display text-base font-semibold">Students by Education Level</h2>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {analytics.educationBreakdown.map((row) => (
                    <div key={row.level} className="py-2.5 flex items-center justify-between">
                      <span>{row.level}</span>
                      <span className="font-mono tabular-nums font-semibold">{row.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <div className="flex items-center gap-2 mb-4">
                  <BarChart3 className="h-4 w-4 text-[#6366F1]" />
                  <h2 className="font-display text-base font-semibold">Activity Distribution</h2>
                </div>
                {analytics.activityBreakdown.length === 0 ? (
                  <p className="text-xs text-slate-500">No study activities recorded yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                    {analytics.activityBreakdown.map((row) => (
                      <div key={row.type} className="py-2.5 flex items-center justify-between">
                        <span className="capitalize">{row.type.replace('_', ' ')}</span>
                        <span className="font-mono tabular-nums font-semibold">{row.count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Usage Limits & Subscription Plans
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Monitor your daily AI generation quota and view plan tiers.
        </p>
      </div>

      {/* Real Usage Meters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium mb-2">
            <span>Daily AI Generations ({user.usage.planLabel})</span>
            <span className="font-mono tabular-nums font-semibold">
              {user.usage.dailyAiUsed} / {user.usage.dailyAiLimit}
            </span>
          </div>
          <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-[#6366F1]" style={{ width: `${aiPct}%` }} />
          </div>
          <p className="text-xs text-slate-500 mt-2">Resets daily at 00:00 UTC.</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium mb-2">
            <span>Saved Notes Storage</span>
            <span className="font-mono tabular-nums font-semibold">
              {user.usage.savedNotesCount} / {user.usage.savedNotesLimit}
            </span>
          </div>
          <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-[#3B82F6]" style={{ width: `${notesPct}%` }} />
          </div>
          <p className="text-xs text-slate-500 mt-2">Delete older notes in Profile to free up slots.</p>
        </div>
      </div>

      {/* Notice about payment configuration */}
      <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
        <Info className="h-5 w-5 text-[#6366F1] shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">
            Subscriptions disabled until payment integration is configured
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            To prevent placeholder checkouts, paid upgrades (Student Plus and Pro) remain disabled until a payment provider such as Stripe or Razorpay is connected on the backend.
          </p>
        </div>
      </div>

      {/* Plans Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 border-2 border-[#6366F1] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-[#6366F1]">Current Active Plan</p>
            <h2 className="font-display text-lg font-bold mt-1">Free Plan</h2>
            <p className="font-display text-2xl font-bold tabular-nums mt-3">$0 / month</p>
            <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[#6366F1]" />15 AI generations per day</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[#6366F1]" />Up to 25 saved notes</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[#6366F1]" />Notes, Quizzes & Topic Explainer</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[#6366F1]" />Study Planner & Flashcards</li>
            </ul>
          </div>
          <div className="mt-6 py-2 text-center text-xs font-semibold text-[#6366F1] bg-[#6366F1]/10 rounded-lg">
            Active on Your Account
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Upgrade Tier</p>
            <h2 className="font-display text-lg font-bold mt-1">Student Plus</h2>
            <p className="font-display text-2xl font-bold tabular-nums mt-3">$9 / month</p>
            <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-slate-400" />100 AI generations per day</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-slate-400" />Up to 200 saved notes</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-slate-400" />Extended quiz & flashcard sets</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-slate-400" />Progress tracking insights</li>
            </ul>
          </div>
          <button
            type="button"
            disabled
            className="mt-6 w-full py-2 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700 cursor-not-allowed"
          >
            Disabled (Payment Gateway Required)
          </button>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Power Tier</p>
            <h2 className="font-display text-lg font-bold mt-1">Pro</h2>
            <p className="font-display text-2xl font-bold tabular-nums mt-3">$19 / month</p>
            <ul className="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-slate-400" />500 AI generations per day</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-slate-400" />Unlimited saved notes</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-slate-400" />Extended history archive</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-slate-400" />Priority features & limits</li>
            </ul>
          </div>
          <button
            type="button"
            disabled
            className="mt-6 w-full py-2 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700 cursor-not-allowed"
          >
            Disabled (Payment Gateway Required)
          </button>
        </div>
      </div>
    </div>
  );
}
