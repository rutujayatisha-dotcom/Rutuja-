import { useEffect, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  Loader2,
  RotateCw,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { FlashcardItem, SavedFlashcardDeck, UsageInfo } from '../types';

interface FlashcardsStudioProps {
  onUsageUpdate: (usage: UsageInfo) => void;
  onDataChanged: () => void;
}

export default function FlashcardsStudio({ onUsageUpdate, onDataChanged }: FlashcardsStudioProps) {
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [notes, setNotes] = useState('');
  const [count, setCount] = useState(8);

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [cards, setCards] = useState<FlashcardItem[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'needs_revision' | 'learned'>('all');

  const [activeDeckId, setActiveDeckId] = useState<string | null>(null);
  const [decks, setDecks] = useState<SavedFlashcardDeck[]>([]);

  const loadDecks = async () => {
    try {
      const res = await apiRequest<{ decks: SavedFlashcardDeck[] }>('/api/flashcards');
      setDecks(res.decks);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadDecks();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (generating) return;
    setError(null);
    setNotice(null);
    setGenerating(true);

    try {
      const res = await apiRequest<{ cards: FlashcardItem[]; usage: UsageInfo }>('/api/ai/flashcards', {
        method: 'POST',
        body: JSON.stringify({ subject, topic, notes, count }),
      });
      setCards(res.cards);
      setCurrentIdx(0);
      setFlipped(false);
      setShowHint(false);
      setActiveDeckId(null);
      setFilterMode('all');
      onUsageUpdate(res.usage);
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate flashcards.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveDeck = async () => {
    if (cards.length === 0 || saving) return;
    setSaving(true);
    setError(null);
    try {
      const res = await apiRequest<{ deck: SavedFlashcardDeck }>('/api/flashcards', {
        method: 'POST',
        body: JSON.stringify({ subject, topic, cards }),
      });
      setDecks((prev) => [res.deck, ...prev]);
      setActiveDeckId(res.deck.id);
      setNotice('Flashcard deck saved to your account.');
      onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save flashcards.');
    } finally {
      setSaving(false);
    }
  };

  const updateCardStatus = async (cardId: string, status: 'learned' | 'needs_revision') => {
    const updated = cards.map((c) => (c.id === cardId ? { ...c, status } : c));
    setCards(updated);
    if (activeDeckId) {
      try {
        await apiRequest(`/api/flashcards/${activeDeckId}`, {
          method: 'PATCH',
          body: JSON.stringify({ cards: updated }),
        });
        setDecks((prev) => prev.map((d) => (d.id === activeDeckId ? { ...d, cards: updated } : d)));
        onDataChanged();
      } catch {
        // ignore
      }
    }
  };

  const handleDeleteDeck = async (id: string) => {
    try {
      await apiRequest(`/api/flashcards/${id}`, { method: 'DELETE' });
      setDecks((prev) => prev.filter((d) => d.id !== id));
      if (activeDeckId === id) {
        setActiveDeckId(null);
        setCards([]);
      }
      onDataChanged();
    } catch {
      // ignore
    }
  };

  const filteredCards =
    filterMode === 'all' ? cards : cards.filter((c) => c.status === filterMode);
  const safeIdx = Math.min(currentIdx, Math.max(0, filteredCards.length - 1));
  const activeCard = filteredCards[safeIdx];

  const learnedCount = cards.filter((c) => c.status === 'learned').length;
  const revisionCount = cards.filter((c) => c.status === 'needs_revision').length;

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">AI Flashcard Generator</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
          Turn study notes into active-recall flip cards, reveal answers, and track what needs revision.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Generator Panel */}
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
              placeholder="e.g. Computer Networks"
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
              placeholder="e.g. TCP Congestion Control"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Number of Cards</label>
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm tabular-nums"
            >
              {[5, 8, 10, 12, 15].map((n) => (
                <option key={n} value={n}>
                  {n} flashcards
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Paste Study Notes</label>
            <textarea
              required
              rows={6}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Paste key facts, formulas, or lecture summaries..."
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
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Layers className="h-4 w-4" />}
            <span>{generating ? 'Generating Cards...' : 'Generate Flashcards'}</span>
          </button>

          {/* Saved Decks */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="font-display text-sm font-semibold mb-2">Saved Decks ({decks.length})</h3>
            {decks.length === 0 ? (
              <p className="text-xs text-slate-500">Save a generated deck to review anytime.</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {decks.map((d) => (
                  <div
                    key={d.id}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-lg border ${
                      activeDeckId === d.id
                        ? 'border-[#6366F1] bg-[#6366F1]/5'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSubject(d.subject);
                        setTopic(d.topic);
                        setCards(d.cards);
                        setActiveDeckId(d.id);
                        setCurrentIdx(0);
                        setFlipped(false);
                        setShowHint(false);
                        setFilterMode('all');
                      }}
                      className="text-left min-w-0 flex-1"
                    >
                      <p className="text-xs font-semibold truncate">{d.topic}</p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {d.subject} · {d.cards.filter((c) => c.status === 'learned').length}/{d.cards.length} learned
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteDeck(d.id)}
                      aria-label="Delete deck"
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

        {/* Interactive Flip Card Deck */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 min-h-[500px]">
          {cards.length === 0 && !generating && (
            <div className="h-full min-h-[420px] flex flex-col items-center justify-center text-center px-4">
              <Layers className="h-10 w-10 text-slate-300 dark:text-slate-700 mb-3" />
              <h2 className="font-display text-lg font-semibold">Active recall deck ready</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mt-1.5">
                Paste your study notes on the left to generate a flip-card deck with memory hints and mastery tracking.
              </p>
            </div>
          )}

          {generating && (
            <div className="h-full min-h-[420px] flex flex-col items-center justify-center text-center">
              <Loader2 className="h-8 w-8 text-[#6366F1] animate-spin mb-3" />
              <p className="font-display font-semibold">Creating active-recall flashcards...</p>
            </div>
          )}

          {cards.length > 0 && !generating && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">{topic}</h2>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {subject} · {learnedCount} learned · {revisionCount} needs revision
                  </p>
                </div>

                {!activeDeckId && (
                  <button
                    type="button"
                    onClick={handleSaveDeck}
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#6366F1] hover:bg-[#4F46E5] rounded-lg"
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    <span>{saving ? 'Saving...' : 'Save Deck'}</span>
                  </button>
                )}
              </div>

              {notice && (
                <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300">
                  {notice}
                </div>
              )}

              {/* Filter Tabs */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                  {(
                    [
                      { id: 'all', label: `All (${cards.length})` },
                      { id: 'needs_revision', label: `Needs Revision (${revisionCount})` },
                      { id: 'learned', label: `Learned (${learnedCount})` },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setFilterMode(f.id);
                        setCurrentIdx(0);
                        setFlipped(false);
                      }}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                        filterMode === f.id
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {filteredCards.length > 0 && (
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    Card {safeIdx + 1} of {filteredCards.length}
                  </span>
                )}
              </div>

              {activeCard ? (
                <>
                  {/* 3D Flip Card */}
                  <div className="perspective-1000">
                    <button
                      type="button"
                      onClick={() => setFlipped((f) => !f)}
                      className="w-full text-left relative min-h-[260px] transition-transform duration-500 transform-style-3d cursor-pointer focus:outline-none"
                      style={{ transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
                    >
                      {/* Front */}
                      <div className="absolute inset-0 backface-hidden rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-8 flex flex-col justify-between">
                        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                          <span>Question · Click card to reveal answer</span>
                          <span className="capitalize">{activeCard.status.replace('_', ' ')}</span>
                        </div>
                        <p className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-white text-center my-auto px-4">
                          {activeCard.front}
                        </p>
                        <div className="text-center text-xs text-[#6366F1] dark:text-[#818CF8]">
                          Tap to flip
                        </div>
                      </div>

                      {/* Back */}
                      <div
                        className="absolute inset-0 backface-hidden rounded-xl border-2 border-[#6366F1] bg-white dark:bg-slate-900 p-8 flex flex-col justify-between"
                        style={{ transform: 'rotateY(180deg)' }}
                      >
                        <div className="flex items-center justify-between text-xs text-[#6366F1] dark:text-[#818CF8]">
                          <span>Answer</span>
                          <span>Tap to view question</span>
                        </div>
                        <p className="text-base sm:text-lg text-slate-800 dark:text-slate-100 text-center my-auto px-4 leading-relaxed">
                          {activeCard.back}
                        </p>
                        <div className="text-center text-xs text-slate-500">
                          Mark mastery below
                        </div>
                      </div>
                    </button>
                  </div>

                  {/* Hint toggle */}
                  {activeCard.hint && (
                    <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-xs">
                      <span className="text-slate-600 dark:text-slate-300">
                        {showHint ? `Hint: ${activeCard.hint}` : 'Need a memory cue before flipping?'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowHint((h) => !h)}
                        className="font-semibold text-[#6366F1] hover:underline shrink-0"
                      >
                        {showHint ? 'Hide Hint' : 'Show Hint'}
                      </button>
                    </div>
                  )}

                  {/* Card Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={safeIdx === 0}
                        onClick={() => {
                          setCurrentIdx((i) => Math.max(0, i - 1));
                          setFlipped(false);
                          setShowHint(false);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                      >
                        <ChevronLeft className="h-4 w-4" />
                        <span>Previous</span>
                      </button>
                      <button
                        type="button"
                        disabled={safeIdx >= filteredCards.length - 1}
                        onClick={() => {
                          setCurrentIdx((i) => Math.min(filteredCards.length - 1, i + 1));
                          setFlipped(false);
                          setShowHint(false);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40"
                      >
                        <span>Next</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          updateCardStatus(activeCard.id, 'needs_revision');
                          if (safeIdx < filteredCards.length - 1) {
                            setCurrentIdx((i) => i + 1);
                            setFlipped(false);
                            setShowHint(false);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                        <span>Needs Revision</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateCardStatus(activeCard.id, 'learned');
                          if (safeIdx < filteredCards.length - 1) {
                            setCurrentIdx((i) => i + 1);
                            setFlipped(false);
                            setShowHint(false);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Mark Learned</span>
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-12 text-center text-sm text-slate-500">
                  No cards match this filter. Switch back to All to review the full deck.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
