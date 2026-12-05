import { useState } from 'react';
import { Lightbulb, Loader2, Send } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { ExplainedTopic, UsageInfo } from '../types';

interface TopicExplainerProps {
  onUsageUpdate: (usage: UsageInfo) => void;
  onDataChanged: () => void;
}

const EXPLANATION_STYLES = [
  { id: 'beginner', label: 'Explain like a beginner' },
  { id: 'simple', label: 'Explain in simple English' },
  { id: 'detailed', label: 'Explain in detail' },
  { id: 'examples', label: 'Explain with examples' },
  { id: 'hindi', label: 'Explain in Hindi' },
] as const;

interface ThreadItem {
  question?: string;
  explanation: ExplainedTopic;
}

export default function TopicExplainer({ onUsageUpdate, onDataChanged }: TopicExplainerProps) {
  const [topic, setTopic] = useState('');
  const [style, setStyle] = useState<string>('simple');
  const [followUp, setFollowUp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [thread, setThread] = useState<ThreadItem[]>([]);

  const handleExplain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || loading) return;
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ explanation: ExplainedTopic; usage: UsageInfo }>('/api/ai/explain', {
        method: 'POST',
        body: JSON.stringify({ topic, style }),
      });
      setThread([{ explanation: res.explanation }]);
      onUsageUpdate(res.usage);
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to explain topic.');
    } finally {
      setLoading(false);
    }
  };

  const handleFollowUp = async (questionText: string) => {
    if (!questionText.trim() || loading || thread.length === 0) return;
    setError(null);
    setLoading(true);
    const lastSummary = thread[thread.length - 1].explanation.summary;
    try {
      const res = await apiRequest<{ explanation: ExplainedTopic; usage: UsageInfo }>('/api/ai/explain', {
        method: 'POST',
        body: JSON.stringify({
          topic,
          style,
          followUpQuestion: questionText,
          previousSummary: lastSummary,
        }),
      });
      setThread((prev) => [...prev, { question: questionText, explanation: res.explanation }]);
      setFollowUp('');
      onUsageUpdate(res.usage);
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to answer follow-up.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">AI Topic Explainer</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Understand tough college topics step-by-step with real-world examples, text diagrams, and follow-up Q&A.
        </p>
      </div>

      {/* Query Form */}
      <form
        onSubmit={handleExplain}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
      >
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
            Topic or Academic Question
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. How does Dijkstra's shortest path algorithm work? or Explain Krebs Cycle"
              className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#6366F1] hover:bg-[#4F46E5] disabled:opacity-60 text-white text-sm font-semibold whitespace-nowrap shrink-0"
            >
              {loading && thread.length === 0 ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Lightbulb className="h-4 w-4" />
              )}
              <span>Explain Topic</span>
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
            Explanation Style
          </label>
          <div className="flex flex-wrap gap-2">
            {EXPLANATION_STYLES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStyle(s.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  style === s.id
                    ? 'bg-[#6366F1] text-white border-[#6366F1]'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}
      </form>

      {/* Output Thread */}
      {thread.length === 0 && !loading && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center">
          <Lightbulb className="h-10 w-10 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
          <p className="font-display font-semibold text-slate-900 dark:text-white">Ask about any subject</p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Try entering a theorem, programming pattern, economics concept, or biology pathway and choose your preferred explanation style.
          </p>
        </div>
      )}

      {thread.map((entry, idx) => {
        const exp = entry.explanation;
        return (
          <div
            key={idx}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5"
          >
            {entry.question && (
              <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
                <p className="text-xs font-medium text-[#6366F1] dark:text-[#818CF8]">Follow-up Question</p>
                <p className="font-display font-semibold text-slate-900 dark:text-white mt-0.5">{entry.question}</p>
              </div>
            )}

            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">{exp.title}</h2>
              <p className="text-sm text-slate-700 dark:text-slate-300 mt-2 leading-relaxed">{exp.summary}</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white mb-2">
                  Step-by-Step Explanation
                </h3>
                <ol className="list-decimal pl-5 space-y-2 text-sm text-slate-700 dark:text-slate-300">
                  {exp.stepByStep.map((step, i) => (
                    <li key={i} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white mb-2">
                    Real-Life Examples
                  </h3>
                  <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                    {exp.realLifeExamples.map((ex, i) => (
                      <li key={i}>{ex}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white mb-2">
                    Important Points
                  </h3>
                  <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                    {exp.importantPoints.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {(exp.definitions.length > 0 || exp.formulas.length > 0) && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-slate-100 dark:border-slate-800">
                {exp.definitions.length > 0 && (
                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white mb-2">
                      Key Definitions
                    </h3>
                    <dl className="space-y-2 text-sm">
                      {exp.definitions.map((d, i) => (
                        <div key={i}>
                          <dt className="font-semibold inline text-slate-900 dark:text-white">{d.term}: </dt>
                          <dd className="inline text-slate-700 dark:text-slate-300">{d.meaning}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}

                {exp.formulas.length > 0 && (
                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white mb-2">
                      Formulas & Equations
                    </h3>
                    <ul className="space-y-1.5 font-mono text-xs bg-slate-50 dark:bg-slate-800 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                      {exp.formulas.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {exp.asciiDiagram && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white mb-2">
                  Visual Concept Diagram
                </h3>
                <pre className="p-4 rounded-lg bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto leading-relaxed">
                  {exp.asciiDiagram}
                </pre>
              </div>
            )}

            {/* Follow-up suggestions on last turn */}
            {idx === thread.length - 1 && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                {exp.followUpSuggestions.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {exp.followUpSuggestions.map((sug, i) => (
                      <button
                        key={i}
                        type="button"
                        disabled={loading}
                        onClick={() => handleFollowUp(sug)}
                        className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#6366F1] text-slate-700 dark:text-slate-200 transition-colors"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={followUp}
                    onChange={(e) => setFollowUp(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleFollowUp(followUp);
                      }
                    }}
                    placeholder="Ask a follow-up question..."
                    className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                  <button
                    type="button"
                    disabled={loading || !followUp.trim()}
                    onClick={() => handleFollowUp(followUp)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6366F1] hover:bg-[#4F46E5] disabled:opacity-50 text-white text-sm font-semibold"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    <span>Ask</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
