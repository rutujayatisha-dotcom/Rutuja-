import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  Check,
  ChevronDown,
  FileText,
  GraduationCap,
  HelpCircle,
  Layers,
  Lightbulb,
  Menu,
  Moon,
  Sun,
  X,
} from 'lucide-react';

interface LandingPageProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
}

const HERO_IMAGE = '/src/assets/images/hero_studymate_learning_1796492299981.jpg';
const STUDY_IMAGE = '/src/assets/images/student_study_focus_1796492301550.jpg';

const FAQS = [
  {
    q: 'How does StudyMate AI generate notes and quizzes from my material?',
    a: 'Paste your lecture slides, textbook chapters, or rough class notes. StudyMate AI analyzes key concepts on the server using Gemini and structures them into definitions, formulas, worked examples, and original practice questions.',
  },
  {
    q: 'Can I choose the difficulty level or language for explanations?',
    a: 'Yes. Both the Notes Generator and Quiz Generator support Beginner, Intermediate, and Advanced depth. The Topic Explainer also includes five modes: Beginner, Simple English, Detailed, Example-First, and Hindi.',
  },
  {
    q: 'Are study schedules realistic for college workloads?',
    a: 'The AI Study Planner strictly respects the daily study hours you specify, inserts regular breaks (Pomodoro or deep-work blocks), prioritizes upcoming exam dates, and leaves buffer time so you avoid burnout.',
  },
  {
    q: 'How are paid subscriptions handled right now?',
    a: 'Every student starts on the Free Plan with full core tools enabled. Student Plus and Pro tiers are previewed transparently and remain disabled until payment gateway integration is configured.',
  },
  {
    q: 'Is my account data private and secure?',
    a: 'Passwords are hashed on the server using scrypt with unique per-user salts, API keys remain exclusively on the server, and your saved notes, quizzes, flashcards, and schedules are isolated to your account.',
  },
];

export default function LandingPage({ darkMode, onToggleDarkMode, onOpenAuth }: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [studyImgFailed, setStudyImgFailed] = useState(false);
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | 'contact' | null>(null);
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-[#0F172A] dark:text-[#F8FAFC] transition-colors duration-200">
      {/* Top Navigation Bar — 3-Zone Contract */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-[#F8FAFC]/95 dark:bg-[#0F172A]/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('home');
            }}
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#6366F1] text-white">
              <GraduationCap className="h-4.5 w-4.5" />
            </span>
            <span>StudyMate AI</span>
          </a>

          {/* Zone 2: 5 concise single-line text links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('home');
              }}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              Home
            </a>
            <a
              href="#features"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('features');
              }}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('how-it-works');
              }}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              How it works
            </a>
            <a
              href="#pricing"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('pricing');
              }}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              Pricing
            </a>
            <a
              href="#about"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('about');
              }}
              className="hover:text-slate-900 dark:hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors"
            >
              About
            </a>
          </nav>

          {/* Zone 3: Auth actions + mobile menu button */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              className="hidden sm:inline-flex items-center justify-center h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hidden sm:inline-flex px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0 transition-colors"
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#6366F1] hover:bg-[#4F46E5] rounded-lg whitespace-nowrap shrink-0 transition-colors"
            >
              Get Started
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="md:hidden inline-flex items-center justify-center h-10 w-10 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-2 text-sm font-medium">
              <button type="button" onClick={() => scrollToSection('home')} className="text-left py-2 px-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800">
                Home
              </button>
              <button type="button" onClick={() => scrollToSection('features')} className="text-left py-2 px-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800">
                Features
              </button>
              <button type="button" onClick={() => scrollToSection('how-it-works')} className="text-left py-2 px-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800">
                How it works
              </button>
              <button type="button" onClick={() => scrollToSection('pricing')} className="text-left py-2 px-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800">
                Pricing
              </button>
              <button type="button" onClick={() => scrollToSection('about')} className="text-left py-2 px-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800">
                About
              </button>
              <button
                type="button"
                onClick={onToggleDarkMode}
                className="text-left py-2 px-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                <span>{darkMode ? 'Light mode' : 'Dark mode'}</span>
              </button>
            </div>
            <div className="flex items-center gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth('login');
                }}
                className="flex-1 py-2.5 text-sm font-medium border border-slate-300 dark:border-slate-700 rounded-lg"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth('signup');
                }}
                className="flex-1 py-2.5 text-sm font-semibold text-white bg-[#6366F1] rounded-lg"
              >
                Get Started
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section id="home" className="pt-12 pb-16 lg:pt-20 lg:pb-24 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-[#6366F1] dark:text-[#818CF8] mb-3">
                Study Smarter. Learn Faster. Achieve More.
              </p>
              <h1
                className="font-display font-bold tracking-tight text-slate-900 dark:text-white leading-[1.1] mb-5"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Your Personal AI Study Assistant
              </h1>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl mb-8">
                Transform your study material into smart notes, quizzes and easy explanations with the power of AI. Built for college, engineering, university, and competitive exam learners.
              </p>

              <div className="flex flex-wrap items-center gap-4 mb-8">
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#6366F1] hover:bg-[#4F46E5] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Get Started Free</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('features')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Features
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                <span>Structured AI Notes & PDF Export</span>
                <span aria-hidden="true">·</span>
                <span>Interactive Practice Quizzes</span>
                <span aria-hidden="true">·</span>
                <span>Realistic Study Timetables</span>
              </div>
            </div>

            <div className="lg:col-span-6 flex">
              <div className="w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col">
                {!heroImgFailed ? (
                  <img
                    src={HERO_IMAGE}
                    alt="AI-powered college study desk connecting notes, knowledge graphs, and flashcards"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full min-h-[260px] max-h-[440px] object-cover"
                  />
                ) : (
                  <div className="w-full min-h-[300px] flex flex-col items-center justify-center p-8 bg-slate-100 dark:bg-slate-800 text-center">
                    <GraduationCap className="h-12 w-12 text-[#6366F1] mb-3" />
                    <p className="font-display font-semibold text-slate-800 dark:text-slate-100">
                      StudyMate AI Learning Workspace
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4-Column Capability Strip below hero split */}
          <div className="mt-12 pt-8 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Notes in 6 Sections</p>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Overview, definitions, formulas, worked examples, and quick revision.
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">3 Quiz Formats</p>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Multiple choice, true/false, and fill-in-the-blanks with explanations.
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">5 Explanation Modes</p>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Beginner, Simple English, Detailed, Examples, and Hindi with follow-ups.
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Active-Recall Decks</p>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Flip-card review tracking learned vs. needs-revision cards per topic.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* A. Features Overview — Asymmetric Bento Grid */}
      <section id="features" className="py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-medium text-[#6366F1] dark:text-[#818CF8] mb-2">Core Learning Suite</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white" style={{ textWrap: 'balance' }}>
              Everything you need from lecture notes to exam day
            </h2>
            <p className="text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
              Five specialized AI tools connected to a unified academic workspace and personal progress tracker.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-6 gap-6">
            {/* Marquee Feature 1 (col-span-4) */}
            <div className="md:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#6366F1]/10 text-[#6366F1] dark:text-[#818CF8] mb-5">
                  <FileText className="h-5 w-5" />
                </div>
                <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                  01. AI Notes Generator with PDF Export
                </h3>
                <p className="text-slate-600 dark:text-slate-300 mt-2.5 leading-relaxed max-w-2xl">
                  Paste dense textbook passages or lecture transcripts and select Beginner, Intermediate, or Advanced depth. StudyMate AI extracts definitions, structures headings, highlights formulas, and lets you copy, regenerate, save, or export as a formatted PDF.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span>Topic overview</span>
                <span aria-hidden="true">·</span>
                <span>Key definitions</span>
                <span aria-hidden="true">·</span>
                <span>Formulas & rules</span>
                <span aria-hidden="true">·</span>
                <span>Quick revision summary</span>
              </div>
            </div>

            {/* Feature 2 (col-span-2) */}
            <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#3B82F6]/10 text-[#3B82F6] mb-5">
                  <HelpCircle className="h-5 w-5" />
                </div>
                <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                  02. Interactive AI Quiz Builder
                </h3>
                <p className="text-slate-600 dark:text-slate-300 mt-2.5 leading-relaxed">
                  Practice one question at a time across MCQs, True/False, and Fill-in-the-blanks. Get instant grading, answer explanations, and full quiz history.
                </p>
              </div>
            </div>

            {/* Feature 3 (col-span-2) */}
            <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#6366F1]/10 text-[#6366F1] dark:text-[#818CF8] mb-5">
                  <Lightbulb className="h-5 w-5" />
                </div>
                <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                  03. AI Topic Explainer
                </h3>
                <p className="text-slate-600 dark:text-slate-300 mt-2.5 leading-relaxed">
                  Break down tough concepts step by step with real-life analogies, text diagrams, Hindi explanations, and follow-up Q&A.
                </p>
              </div>
            </div>

            {/* Feature 4 (col-span-2) */}
            <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#3B82F6]/10 text-[#3B82F6] mb-5">
                  <CalendarClock className="h-5 w-5" />
                </div>
                <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                  04. Realistic Study Planner
                </h3>
                <p className="text-slate-600 dark:text-slate-300 mt-2.5 leading-relaxed">
                  Balance exam dates, difficult subjects, daily hours, and break preferences into an editable daily and weekly checklist.
                </p>
              </div>
            </div>

            {/* Feature 5 (col-span-2) */}
            <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#6366F1]/10 text-[#6366F1] dark:text-[#818CF8] mb-5">
                  <Layers className="h-5 w-5" />
                </div>
                <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                  05. AI Flashcards Studio
                </h3>
                <p className="text-slate-600 dark:text-slate-300 mt-2.5 leading-relaxed">
                  Convert any notes into flip-cards, reveal answers on demand, and mark cards as learned or needing revision.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* B. How StudyMate AI Works */}
      <section id="how-it-works" className="py-16 lg:py-24 border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-5 flex">
              <div className="w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800">
                {!studyImgFailed ? (
                  <img
                    src={STUDY_IMAGE}
                    alt="University student organizing engineering notes and textbooks at a library desk"
                    referrerPolicy="no-referrer"
                    onError={() => setStudyImgFailed(true)}
                    className="w-full h-full min-h-[260px] object-cover"
                  />
                ) : (
                  <div className="w-full h-full min-h-[260px] flex flex-col items-center justify-center p-8 text-center">
                    <BookOpen className="h-10 w-10 text-[#6366F1] mb-3" />
                    <p className="font-display font-semibold">Focused Academic Workflow</p>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-sm font-medium text-[#6366F1] dark:text-[#818CF8] mb-2">How StudyMate AI Works</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-8" style={{ textWrap: 'balance' }}>
                From scattered syllabus material to exam readiness in three steps
              </h2>

              <div className="space-y-6">
                <div className="pb-6 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    01. Add your subject, topic, and study material
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                    Paste lecture notes, textbook excerpts, or simply enter a difficult concept you want clarified at your chosen depth level.
                  </p>
                </div>

                <div className="pb-6 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    02. Generate structured notes, quizzes, or flashcards
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                    StudyMate AI organizes complex information into clean study sections, active-recall cards, and exam-style questions with step-by-step explanations.
                  </p>
                </div>

                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    03. Follow your realistic timetable and track retention
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                    Save generated material to your account, log study sessions, complete scheduled tasks, and monitor quiz accuracy on your personal dashboard.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* C. Benefits for Students (About section anchor) */}
      <section id="about" className="py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <p className="text-sm font-medium text-[#6366F1] dark:text-[#818CF8] mb-2">Built for Serious Learners</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white" style={{ textWrap: 'balance' }}>
                Designed around how college students actually prepare for exams
              </h2>
              <p className="text-slate-600 dark:text-slate-300 mt-4 leading-relaxed">
                Whether you are studying engineering derivations, university biology, high school boards, or competitive exams, StudyMate AI replaces fragmented tools with one structured workspace.
              </p>
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#6366F1] hover:bg-[#4F46E5] rounded-lg transition-colors"
              >
                Create Your Free Student Account
              </button>
            </div>

            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <h3 className="font-display font-semibold text-slate-900 dark:text-white">Engineering & STEM</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                  Dedicated formula blocks, step-by-step derivations, text flow diagrams, and worked numerical examples.
                </p>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <h3 className="font-display font-semibold text-slate-900 dark:text-white">University & Humanities</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                  Condense long readings into clear topic overviews, key terms, and quick revision bullet points.
                </p>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <h3 className="font-display font-semibold text-slate-900 dark:text-white">Bilingual Clarity</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                  Switch between simple English explanations and Hindi mode whenever a tricky concept needs a clearer angle.
                </p>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <h3 className="font-display font-semibold text-slate-900 dark:text-white">Sustainable Pacing</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
                  Timetables respect your real daily study hours, include breaks, and adapt to difficult subjects and exam deadlines.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* D. Pricing Plans */}
      <section id="pricing" className="py-16 lg:py-24 border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <p className="text-sm font-medium text-[#6366F1] dark:text-[#818CF8] mb-2">Transparent Plans</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white" style={{ textWrap: 'balance' }}>
              Start free today while payment billing stays disabled
            </h2>
            <p className="text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
              Every new student account launches on the Free Plan. Paid subscriptions remain disabled until payment integration is configured.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {/* Free Plan */}
            <div className="bg-[#F8FAFC] dark:bg-slate-900 border-2 border-[#6366F1] rounded-xl p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">Free</h3>
                  <span className="text-xs font-semibold text-[#6366F1] dark:text-[#818CF8]">Active Launch Tier</span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400">For individual students starting out</p>
                <div className="mt-5 mb-6 flex items-baseline gap-1">
                  <span className="font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">$0</span>
                  <span className="text-sm text-slate-500 dark:text-slate-400">/ month</span>
                </div>
                <ul className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-[#6366F1] mt-0.5 shrink-0" />
                    <span>15 AI generations per day</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-[#6366F1] mt-0.5 shrink-0" />
                    <span>AI Notes Generator + PDF export</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-[#6366F1] mt-0.5 shrink-0" />
                    <span>AI Quiz Generator & Topic Explainer</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-[#6366F1] mt-0.5 shrink-0" />
                    <span>Up to 25 saved notes in your account</span>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="mt-8 w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#6366F1] hover:bg-[#4F46E5] rounded-lg transition-colors"
              >
                Get Started Free
              </button>
            </div>

            {/* Student Plus */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">Student Plus</h3>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Coming soon</span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400">For heavy semester coursework & exam prep</p>
                <div className="mt-5 mb-6 flex items-baseline gap-1">
                  <span className="font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">$9</span>
                  <span className="text-sm text-slate-500 dark:text-slate-400">/ month</span>
                </div>
                <ul className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <span>100 AI generations per day</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <span>Up to 200 saved notes</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <span>Expanded quiz question sets & flashcards</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <span>Detailed weekly progress tracking</span>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                disabled
                title="Payment integration must be configured before upgrading."
                className="mt-8 w-full py-2.5 px-4 text-sm font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-not-allowed"
              >
                Billing Disabled (Payment Not Configured)
              </button>
            </div>

            {/* Pro */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">Pro</h3>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Coming soon</span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400">For competitive exams & research teams</p>
                <div className="mt-5 mb-6 flex items-baseline gap-1">
                  <span className="font-display text-3xl font-bold tabular-nums text-slate-900 dark:text-white">$19</span>
                  <span className="text-sm text-slate-500 dark:text-slate-400">/ month</span>
                </div>
                <ul className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <span>500 AI generations per day</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <span>Unlimited saved notes & extended history</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <span>Priority AI learning workflows</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                    <span>Full study planner & analytics suite</span>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                disabled
                title="Payment integration must be configured before upgrading."
                className="mt-8 w-full py-2.5 px-4 text-sm font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-not-allowed"
              >
                Billing Disabled (Payment Not Configured)
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* E. Frequently Asked Questions */}
      <section className="py-16 lg:py-24">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10">
            <p className="text-sm font-medium text-[#6366F1] dark:text-[#818CF8] mb-2">Questions & Answers</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Frequently asked questions
            </h2>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
            {FAQS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={item.q} className="py-5">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left font-display font-semibold text-slate-900 dark:text-white"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-5 w-5 text-slate-500 shrink-0 transition-transform duration-150 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* F. Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="font-display font-bold text-slate-900 dark:text-white">StudyMate AI</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Study Smarter. Learn Faster. Achieve More.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600 dark:text-slate-300">
            <button type="button" onClick={() => setLegalModal('contact')} className="hover:text-slate-900 dark:hover:text-white">
              Contact
            </button>
            <button type="button" onClick={() => setLegalModal('privacy')} className="hover:text-slate-900 dark:hover:text-white">
              Privacy Policy
            </button>
            <button type="button" onClick={() => setLegalModal('terms')} className="hover:text-slate-900 dark:hover:text-white">
              Terms
            </button>
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              <span>{darkMode ? 'Light Theme' : 'Dark Theme'}</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Contact / Privacy / Terms Modal */}
      {legalModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {legalModal === 'contact' && 'Contact StudyMate AI'}
                {legalModal === 'privacy' && 'Privacy Policy'}
                {legalModal === 'terms' && 'Terms of Service'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setLegalModal(null);
                  setContactSubmitted(false);
                }}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {legalModal === 'contact' && (
              <div className="pt-4">
                {contactSubmitted ? (
                  <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-800 dark:text-emerald-200">
                    Thank you for reaching out. Our student support team can also be reached at support@studymate-ai.example.
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setContactSubmitted(true);
                    }}
                    className="space-y-4"
                  >
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      Questions about university access, study tools, or account support? Send us a note.
                    </p>
                    <div>
                      <label className="block text-sm font-medium mb-1">Your Email</label>
                      <input
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="student@university.edu"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Message</label>
                      <textarea
                        required
                        rows={3}
                        value={contactMessage}
                        onChange={(e) => setContactMessage(e.target.value)}
                        placeholder="How can we help?"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#6366F1] hover:bg-[#4F46E5] rounded-lg"
                    >
                      Send Message
                    </button>
                  </form>
                )}
              </div>
            )}

            {legalModal === 'privacy' && (
              <div className="pt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                <p>
                  StudyMate AI collects only the account information you provide during registration (name, email, education level, course, and study goal) and the study items you choose to save.
                </p>
                <p>
                  Passwords are hashed securely with scrypt and unique salts. AI prompts are processed server-side without exposing API keys to the browser, and you can delete your saved notes, quizzes, flashcards, and study plans at any time from your Profile.
                </p>
              </div>
            )}

            {legalModal === 'terms' && (
              <div className="pt-4 space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                <p>
                  StudyMate AI is an academic learning aid intended to support comprehension, note organization, and exam preparation. Always verify critical formulas and definitions against your primary course syllabus.
                </p>
                <p>
                  Usage limits apply per plan tier to maintain fair access and service reliability. Paid subscription billing remains disabled until payment integration is configured.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
