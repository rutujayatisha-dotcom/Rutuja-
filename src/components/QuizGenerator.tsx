import { useEffect, useState } from 'react';
import { CheckCircle2, HelpCircle, Loader2, RotateCcw, Trash2, XCircle } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { QuizQuestion, SavedQuiz, UsageInfo } from '../types';

interface QuizGeneratorProps {
  onUsageUpdate: (usage: UsageInfo) => void;
  onDataChanged: () => void;
}

export default function QuizGenerator({ onUsageUpdate, onDataChanged }: QuizGeneratorProps) {
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [material, setMaterial] = useState('');
  const [numQuestions, setNumQuestions] = useState(5);
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [questionType, setQuestionType] = useState<'mixed' | 'mcq' | 'true_false' | 'fill_blank'>('mixed');

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [savingResult, setSavingResult] = useState(false);

  const [history, setHistory] = useState<SavedQuiz[]>([]);

  const loadHistory = async () => {
    try {
      const res = await apiRequest<{ quizzes: SavedQuiz[] }>('/api/quizzes');
      setHistory(res.quizzes);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (generating) return;
    setError(null);
    setGenerating(true);

    try {
      const res = await apiRequest<{ questions: QuizQuestion[]; usage: UsageInfo }>('/api/ai/quiz', {
        method: 'POST',
        body: JSON.stringify({ subject, topic, material, numQuestions, difficulty, questionType }),
      });
      setQuestions(res.questions);
      setCurrentIdx(0);
      setAnswers({});
      setSubmitted(false);
      setScore(0);
      onUsageUpdate(res.usage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate quiz.');
    } finally {
      setGenerating(false);
    }
  };

  const isCorrectAnswer = (q: QuizQuestion, userAns: string | undefined): boolean => {
    if (!userAns) return false;
    return userAns.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
  };

  const handleSubmitQuiz = async () => {
    if (questions.length === 0 || savingResult) return;
    const computedScore = questions.reduce((acc, q) => acc + (isCorrectAnswer(q, answers[q.id]) ? 1 : 0), 0);
    setScore(computedScore);
    setSubmitted(true);
    setSavingResult(true);

    try {
      await apiRequest('/api/quizzes', {
        method: 'POST',
        body: JSON.stringify({
          subject,
          topic,
          difficulty,
          questions,
          answers,
          score: computedScore,
          totalQuestions: questions.length,
        }),
      });
      await loadHistory();
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Quiz graded, but could not save to history.');
    } finally {
      setSavingResult(false);
    }
  };

  const handleRetry = () => {
    setAnswers({});
    setCurrentIdx(0);
    setSubmitted(false);
    setScore(0);
  };

  const handleDeleteQuiz = async (id: string) => {
    try {
      await apiRequest(`/api/quizzes/${id}`, { method: 'DELETE' });
      setHistory((prev) => prev.filter((q) => q.id !== id));
      onDataChanged();
    } catch {
      // ignore
    }
  };

  const currentQuestion = questions[currentIdx];

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">AI Quiz Generator</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Generate custom multiple choice, true/false, and fill-in-the-blank quizzes with instant grading.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Setup Panel */}
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Subject</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Organic Chemistry"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Topic</label>
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Reaction Mechanisms"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Questions</label>
              <select
                value={numQuestions}
                onChange={(e) => setNumQuestions(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm tabular-nums"
              >
                {[3, 5, 8, 10, 12, 15].map((n) => (
                  <option key={n} value={n}>
                    {n} questions
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as 'Beginner' | 'Intermediate' | 'Advanced')
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Question Format</label>
            <select
              value={questionType}
              onChange={(e) =>
                setQuestionType(e.target.value as 'mixed' | 'mcq' | 'true_false' | 'fill_blank')
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            >
              <option value="mixed">Mixed (MCQ, True/False, Blanks)</option>
              <option value="mcq">Multiple Choice (4 Options)</option>
              <option value="true_false">True or False</option>
              <option value="fill_blank">Fill in the Blanks</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Study Material (optional)
            </label>
            <textarea
              rows={5}
              value={material}
              onChange={(e) => setMaterial(e.target.value)}
              placeholder="Paste specific notes to base the questions on, or leave blank to test general topic knowledge..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={generating}
            className="w-full py-2.5 px-4 rounded-lg bg-[#6366F1] hover:bg-[#4F46E5] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2"
          >
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <HelpCircle className="h-4 w-4" />}
            <span>{generating ? 'Building Quiz...' : 'Generate Quiz'}</span>
          </button>

          {/* Past Quiz History */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="font-display text-sm font-semibold mb-2">Recent Quiz History ({history.length})</h3>
            {history.length === 0 ? (
              <p className="text-xs text-slate-500">Completed quizzes will appear here.</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {history.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSubject(h.subject);
                        setTopic(h.topic);
                        setQuestions(h.questions);
                        setAnswers(h.answers);
                        setScore(h.score);
                        setSubmitted(true);
                      }}
                      className="text-left min-w-0 flex-1"
                    >
                      <p className="text-xs font-semibold truncate">{h.topic}</p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {h.subject} · {h.score}/{h.totalQuestions}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuiz(h.id)}
                      aria-label="Delete quiz history"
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

        {/* Active Quiz Runner / Results */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 min-h-[500px]">
          {questions.length === 0 && !generating && (
            <div className="h-full min-h-[420px] flex flex-col items-center justify-center text-center px-4">
              <HelpCircle className="h-10 w-10 text-slate-300 dark:text-slate-700 mb-3" />
              <h2 className="font-display text-lg font-semibold">Ready when you are</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mt-1.5">
                Configure your subject, topic, and question count on the left to start an interactive practice quiz.
              </p>
            </div>
          )}

          {generating && (
            <div className="h-full min-h-[420px] flex flex-col items-center justify-center text-center">
              <Loader2 className="h-8 w-8 text-[#6366F1] animate-spin mb-3" />
              <p className="font-display font-semibold">Crafting original questions...</p>
              <p className="text-xs text-slate-500 mt-1">Preparing options and detailed answer explanations.</p>
            </div>
          )}

          {questions.length > 0 && !generating && !submitted && currentQuestion && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <p className="text-xs font-medium text-[#6366F1] dark:text-[#818CF8]">
                    {subject} · {topic}
                  </p>
                  <p className="text-sm font-semibold tabular-nums mt-0.5">
                    Question {currentIdx + 1} of {questions.length}
                  </p>
                </div>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                  {Object.keys(answers).length} answered
                </span>
              </div>

              <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#6366F1] transition-all duration-200"
                  style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
                />
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                  {currentQuestion.type === 'mcq' && 'Multiple Choice'}
                  {currentQuestion.type === 'true_false' && 'True or False'}
                  {currentQuestion.type === 'fill_blank' && 'Fill in the Blank'}
                </p>
                <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-white leading-snug">
                  {currentQuestion.question}
                </h2>
              </div>

              {currentQuestion.type === 'fill_blank' ? (
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                    Your Answer
                  </label>
                  <input
                    type="text"
                    value={answers[currentQuestion.id] ?? ''}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: e.target.value }))
                    }
                    placeholder="Type the missing word or phrase..."
                    className="w-full px-4 py-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                </div>
              ) : (
                <div className="space-y-2.5">
                  {currentQuestion.options.map((opt, idx) => {
                    const selected = answers[currentQuestion.id] === opt;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [currentQuestion.id]: opt }))
                        }
                        className={`w-full text-left px-4 py-3.5 rounded-lg border text-sm font-medium transition-colors ${
                          selected
                            ? 'border-[#6366F1] bg-[#6366F1]/10 text-[#4F46E5] dark:text-[#A5B4FC]'
                            : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <span className="font-mono text-xs mr-2.5 opacity-60">
                          {String.fromCharCode(65 + idx)}.
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                >
                  Previous
                </button>

                {currentIdx < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                    className="px-5 py-2 text-sm font-semibold text-white bg-[#6366F1] hover:bg-[#4F46E5] rounded-lg"
                  >
                    Next Question
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmitQuiz}
                    disabled={savingResult}
                    className="px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:opacity-60"
                  >
                    {savingResult ? 'Grading...' : 'Submit Quiz'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Final Results & Review */}
          {questions.length > 0 && submitted && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <p className="text-xs font-medium text-[#6366F1] dark:text-[#818CF8]">Quiz Results</p>
                  <h2 className="font-display text-2xl font-bold tabular-nums mt-1">
                    {score} / {questions.length} Correct ({Math.round((score / questions.length) * 100)}%)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {subject} · {topic}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#6366F1] hover:bg-[#4F46E5] rounded-lg self-start"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Retry Quiz</span>
                </button>
              </div>

              <div className="space-y-4">
                {questions.map((q, idx) => {
                  const userAns = answers[q.id];
                  const correct = isCorrectAnswer(q, userAns);
                  return (
                    <div
                      key={q.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {idx + 1}. {q.question}
                        </p>
                        {correct ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 shrink-0">
                            <CheckCircle2 className="h-4 w-4" />
                            Correct
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 shrink-0">
                            <XCircle className="h-4 w-4" />
                            Incorrect
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        Your answer: <span className="font-semibold">{userAns || 'Not answered'}</span> · Correct answer:{' '}
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">{q.correctAnswer}</span>
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pt-1 border-t border-slate-100 dark:border-slate-800">
                        {q.explanation}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
