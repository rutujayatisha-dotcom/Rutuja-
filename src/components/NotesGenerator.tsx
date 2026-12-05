import { useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import { Bookmark, Check, Copy, Download, FileText, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { GeneratedNotes, SavedNote, UsageInfo } from '../types';

interface NotesGeneratorProps {
  onUsageUpdate: (usage: UsageInfo) => void;
  onDataChanged: () => void;
}

export default function NotesGenerator({ onUsageUpdate, onDataChanged }: NotesGeneratorProps) {
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [material, setMaterial] = useState('');
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [generated, setGenerated] = useState<GeneratedNotes | null>(null);
  const [savedNotes, setSavedNotes] = useState<SavedNote[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(true);

  const loadSavedNotes = async () => {
    setLoadingSaved(true);
    try {
      const res = await apiRequest<{ notes: SavedNote[] }>('/api/notes');
      setSavedNotes(res.notes);
    } catch {
      // handled gracefully
    } finally {
      setLoadingSaved(false);
    }
  };

  useEffect(() => {
    loadSavedNotes();
  }, []);

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (generating) return;
    setError(null);
    setSavedNotice(null);
    setGenerating(true);

    try {
      const res = await apiRequest<{ notes: GeneratedNotes; usage: UsageInfo }>('/api/ai/notes', {
        method: 'POST',
        body: JSON.stringify({ subject, topic, material, difficulty }),
      });
      setGenerated(res.notes);
      onUsageUpdate(res.usage);
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate notes.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!generated || saving) return;
    setError(null);
    setSaving(true);
    try {
      const res = await apiRequest<{ note: SavedNote; usage: UsageInfo }>('/api/notes', {
        method: 'POST',
        body: JSON.stringify({ subject, topic, difficulty, content: generated }),
      });
      setSavedNotes((prev) => [res.note, ...prev]);
      onUsageUpdate(res.usage);
      onDataChanged();
      setSavedNotice('Notes saved to your account.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save notes.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteNote = async (id: string) => {
    try {
      await apiRequest(`/api/notes/${id}`, { method: 'DELETE' });
      setSavedNotes((prev) => prev.filter((n) => n.id !== id));
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete note.');
    }
  };

  const formatPlainText = (n: GeneratedNotes) => {
    const lines: string[] = [
      `${subject} — ${topic} (${difficulty})`,
      '='.repeat(50),
      '',
      '1. TOPIC OVERVIEW',
      n.overview,
      '',
      '2. IMPORTANT DEFINITIONS',
      ...n.definitions.map((d) => `- ${d.term}: ${d.definition}`),
      '',
      '3. DETAILED NOTES',
      ...n.detailedNotes.flatMap((sec) => [
        `## ${sec.heading} — ${sec.subheading}`,
        sec.content,
        ...sec.keyPoints.map((kp) => `  * ${kp}`),
        '',
      ]),
      '4. IMPORTANT FORMULAS',
      ...(n.formulas.length ? n.formulas.map((f) => `- ${f.name}: ${f.formula} (${f.explanation})`) : ['No formulas applicable.']),
      '',
      '5. EXAMPLES',
      ...n.examples.map((ex) => `- ${ex.title}: ${ex.walkthrough}`),
      '',
      '6. QUICK REVISION SUMMARY',
      ...n.summary.map((s) => `- ${s}`),
    ];
    return lines.join('\n');
  };

  const handleCopy = async () => {
    if (!generated) return;
    await navigator.clipboard.writeText(formatPlainText(generated));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPdf = () => {
    if (!generated) return;
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 44;
    const maxWidth = pageWidth - margin * 2;
    let y = 52;

    const addWrapped = (text: string, fontSize = 10.5, bold = false) => {
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.setFontSize(fontSize);
      const lines = doc.splitTextToSize(text, maxWidth) as string[];
      for (const line of lines) {
        if (y > 780) {
          doc.addPage();
          y = 52;
        }
        doc.text(line, margin, y);
        y += fontSize * 1.45;
      }
      y += 4;
    };

    addWrapped(`StudyMate AI Notes: ${topic}`, 16, true);
    addWrapped(`Subject: ${subject} | Level: ${difficulty}`, 10, false);
    y += 8;

    addWrapped('1. Topic Overview', 12.5, true);
    addWrapped(generated.overview);

    addWrapped('2. Important Definitions', 12.5, true);
    generated.definitions.forEach((d) => addWrapped(`• ${d.term}: ${d.definition}`));

    addWrapped('3. Detailed Notes', 12.5, true);
    generated.detailedNotes.forEach((sec) => {
      addWrapped(`${sec.heading} — ${sec.subheading}`, 11, true);
      addWrapped(sec.content);
      sec.keyPoints.forEach((kp) => addWrapped(`  - ${kp}`));
    });

    if (generated.formulas.length > 0) {
      addWrapped('4. Important Formulas', 12.5, true);
      generated.formulas.forEach((f) => addWrapped(`${f.name}: ${f.formula} — ${f.explanation}`));
    }

    addWrapped('5. Examples', 12.5, true);
    generated.examples.forEach((ex) => addWrapped(`${ex.title}: ${ex.walkthrough}`));

    addWrapped('6. Quick Revision Summary', 12.5, true);
    generated.summary.forEach((s) => addWrapped(`• ${s}`));

    const safeFile = `${subject}_${topic}`.replace(/[^a-z0-9]+/gi, '_').toLowerCase();
    doc.save(`studymate_${safeFile || 'notes'}.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">AI Notes Generator</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Convert textbooks, slides, or raw lecture notes into structured six-part revision sheets.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Input Form */}
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Subject Name</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Operating Systems"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Topic Name</label>
              <input
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Deadlock Prevention"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              Explanation Difficulty
            </label>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(['Beginner', 'Intermediate', 'Advanced'] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setDifficulty(level)}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                    difficulty === level
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Paste Study Material
              </label>
              <span className="text-[11px] text-slate-400 tabular-nums">{material.length} chars</span>
            </div>
            <textarea
              required
              rows={9}
              value={material}
              onChange={(e) => setMaterial(e.target.value)}
              placeholder="Paste your lecture transcript, textbook chapter, or rough notes here (at least 20 characters)..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm leading-relaxed"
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
            className="w-full py-2.5 px-4 rounded-lg bg-[#6366F1] hover:bg-[#4F46E5] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
            <span>{generating ? 'Generating Structured Notes...' : 'Generate AI Notes'}</span>
          </button>

          {/* Saved Notes History List */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-2">
              Saved Notes ({savedNotes.length})
            </h3>
            {loadingSaved ? (
              <p className="text-xs text-slate-500">Loading saved notes...</p>
            ) : savedNotes.length === 0 ? (
              <p className="text-xs text-slate-500">No saved notes yet. Generate notes and click Save.</p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {savedNotes.map((n) => (
                  <div
                    key={n.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSubject(n.subject);
                        setTopic(n.topic);
                        setDifficulty(
                          n.difficulty === 'Beginner' || n.difficulty === 'Advanced' ? n.difficulty : 'Intermediate',
                        );
                        setGenerated(n.content);
                        setSavedNotice(null);
                      }}
                      className="text-left min-w-0 flex-1"
                    >
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{n.topic}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {n.subject} · {n.difficulty}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteNote(n.id)}
                      aria-label={`Delete ${n.topic}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-md"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </form>

        {/* Output Workspace */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 min-h-[540px]">
          {!generated && !generating && (
            <div className="h-full min-h-[460px] flex flex-col items-center justify-center text-center px-4">
              <FileText className="h-10 w-10 text-slate-300 dark:text-slate-700 mb-3" />
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Your structured study notes will appear here
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mt-1.5">
                Enter a subject, topic, and paste your study material to create organized notes with definitions, formulas, examples, and a quick revision summary.
              </p>
            </div>
          )}

          {generating && (
            <div className="h-full min-h-[460px] flex flex-col items-center justify-center text-center">
              <Loader2 className="h-8 w-8 text-[#6366F1] animate-spin mb-3" />
              <p className="font-display font-semibold text-slate-900 dark:text-white">Analyzing your material...</p>
              <p className="text-xs text-slate-500 mt-1">Structuring definitions, formulas, and worked examples.</p>
            </div>
          )}

          {generated && !generating && (
            <div className="space-y-6">
              {/* Action Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">{topic}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {subject} · {difficulty} level
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#6366F1] hover:bg-[#4F46E5] text-white disabled:opacity-60"
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    <span>{saving ? 'Saving...' : 'Save'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGenerate()}
                    disabled={generating}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Regenerate</span>
                  </button>
                </div>
              </div>

              {savedNotice && (
                <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300">
                  {savedNotice}
                </div>
              )}

              {/* 1. Topic overview */}
              <section>
                <h3 className="font-display text-sm font-bold text-[#6366F1] dark:text-[#818CF8] mb-1.5">
                  1. Topic Overview
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{generated.overview}</p>
              </section>

              {/* 2. Important definitions */}
              <section className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <h3 className="font-display text-sm font-bold text-[#6366F1] dark:text-[#818CF8] mb-2.5">
                  2. Important Definitions
                </h3>
                <dl className="space-y-2.5">
                  {generated.definitions.map((d, i) => (
                    <div key={i} className="text-sm">
                      <dt className="font-semibold text-slate-900 dark:text-white inline">{d.term}: </dt>
                      <dd className="text-slate-700 dark:text-slate-300 inline">{d.definition}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              {/* 3. Detailed notes */}
              <section className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <h3 className="font-display text-sm font-bold text-[#6366F1] dark:text-[#818CF8] mb-3">
                  3. Detailed Notes
                </h3>
                <div className="space-y-4">
                  {generated.detailedNotes.map((sec, i) => (
                    <div key={i} className="space-y-1.5">
                      <h4 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                        {sec.heading}
                      </h4>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{sec.subheading}</p>
                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{sec.content}</p>
                      {sec.keyPoints.length > 0 && (
                        <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700 dark:text-slate-300 pt-1">
                          {sec.keyPoints.map((kp, j) => (
                            <li key={j}>{kp}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              {/* 4. Important formulas */}
              <section className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <h3 className="font-display text-sm font-bold text-[#6366F1] dark:text-[#818CF8] mb-2.5">
                  4. Important Formulas & Core Rules
                </h3>
                {generated.formulas.length > 0 ? (
                  <div className="space-y-2.5">
                    {generated.formulas.map((f, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700"
                      >
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">{f.name}</p>
                        <p className="font-mono text-sm text-[#4F46E5] dark:text-[#A5B4FC] my-1">{f.formula}</p>
                        <p className="text-xs text-slate-600 dark:text-slate-300">{f.explanation}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No mathematical formulas required for this topic.</p>
                )}
              </section>

              {/* 5. Examples */}
              <section className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <h3 className="font-display text-sm font-bold text-[#6366F1] dark:text-[#818CF8] mb-2.5">
                  5. Worked Examples
                </h3>
                <div className="space-y-3">
                  {generated.examples.map((ex, i) => (
                    <div key={i} className="text-sm">
                      <p className="font-semibold text-slate-900 dark:text-white">{ex.title}</p>
                      <p className="text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">{ex.walkthrough}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* 6. Quick revision summary */}
              <section className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <h3 className="font-display text-sm font-bold text-[#6366F1] dark:text-[#818CF8] mb-2">
                  6. Quick Revision Summary
                </h3>
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                  {generated.summary.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
