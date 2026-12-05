export interface UsageInfo {
  plan: 'free' | 'plus' | 'pro' | string;
  planLabel: string;
  dailyAiUsed: number;
  dailyAiLimit: number;
  savedNotesCount: number;
  savedNotesLimit: number;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  educationLevel: string;
  course: string;
  studyGoal: string;
  plan: string;
  role: 'student' | 'admin' | string;
  totalStudyMinutes: number;
  createdAt: string;
  usage: UsageInfo;
}

export interface GeneratedNotes {
  overview: string;
  definitions: Array<{ term: string; definition: string }>;
  detailedNotes: Array<{ heading: string; subheading: string; content: string; keyPoints: string[] }>;
  formulas: Array<{ name: string; formula: string; explanation: string }>;
  examples: Array<{ title: string; walkthrough: string }>;
  summary: string[];
}

export interface SavedNote {
  id: string;
  subject: string;
  topic: string;
  difficulty: string;
  content: GeneratedNotes;
  createdAt: string;
}

export interface QuizQuestion {
  id: string;
  type: 'mcq' | 'true_false' | 'fill_blank';
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface SavedQuiz {
  id: string;
  subject: string;
  topic: string;
  difficulty: string;
  questions: QuizQuestion[];
  answers: Record<string, string>;
  score: number;
  totalQuestions: number;
  createdAt: string;
}

export interface ExplainedTopic {
  title: string;
  summary: string;
  stepByStep: string[];
  realLifeExamples: string[];
  importantPoints: string[];
  definitions: Array<{ term: string; meaning: string }>;
  formulas: string[];
  asciiDiagram: string;
  followUpSuggestions: string[];
}

export interface StudyPlanTask {
  id: string;
  day: string;
  timeSlot: string;
  subject: string;
  task: string;
  durationMinutes: number;
  priority: 'high' | 'medium' | 'normal';
  completed: boolean;
}

export interface GeneratedStudyPlan {
  overview: string;
  dailySchedule: Array<{ timeSlot: string; subject: string; focus: string; breakNote: string }>;
  weeklySchedule: Array<{ day: string; primarySubject: string; secondarySubject: string; revisionFocus: string; totalHours: number }>;
  revisionReminders: Array<{ when: string; subject: string; note: string }>;
  tasks: StudyPlanTask[];
}

export interface SavedStudyPlan {
  id: string;
  title: string;
  config: {
    subjects: string[];
    dailyHours: number;
    examDates: Array<{ subject: string; date: string }>;
    difficultSubjects: string[];
    preferredTime: string;
    breakPreference: string;
  };
  schedule: GeneratedStudyPlan;
  createdAt: string;
}

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  hint: string;
  status: 'new' | 'learned' | 'needs_revision';
}

export interface SavedFlashcardDeck {
  id: string;
  subject: string;
  topic: string;
  cards: FlashcardItem[];
  createdAt: string;
}

export interface DashboardData {
  stats: {
    totalNotes: number;
    totalQuizzes: number;
    avgQuizScore: number;
    totalStudyMinutes: number;
    totalFlashcards: number;
    learnedFlashcards: number;
  };
  weeklyProgress: Array<{ date: string; day: string; minutes: number; sessions: number }>;
  recentActivity: Array<{
    id: string;
    activity_type: string;
    title: string;
    subject: string;
    minutes: number;
    created_at: string;
  }>;
  upcomingTasks: Array<StudyPlanTask & { planId: string }>;
  usage: UsageInfo;
}

export interface AdminAnalytics {
  totals: {
    users: number;
    notes: number;
    quizzes: number;
    flashcardDecks: number;
    studyPlans: number;
    totalStudyMinutes: number;
  };
  educationBreakdown: Array<{ level: string; count: number }>;
  activityBreakdown: Array<{ type: string; count: number }>;
}

export type AppSection =
  | 'dashboard'
  | 'notes'
  | 'quiz'
  | 'explainer'
  | 'planner'
  | 'flashcards'
  | 'profile'
  | 'plans'
  | 'admin';
