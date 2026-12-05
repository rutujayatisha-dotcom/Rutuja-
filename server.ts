import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import {
  db,
  getUserByEmail,
  getUserById,
  getUserUsage,
  incrementDailyAiUsage,
  logStudyActivity,
  PLAN_LIMITS,
} from './server/db.ts';
import {
  type AuthenticatedRequest,
  hashPassword,
  hashResetCode,
  isAdminEmail,
  requireAdmin,
  requireAuth,
  serializePublicUser,
  signSessionToken,
  verifyPassword,
} from './server/auth.ts';
import { createRateLimiter, enforceDailyAiQuota } from './server/rateLimit.ts';
import {
  explainTopic,
  formatGeminiError,
  generateFlashcards,
  generateQuizQuestions,
  generateStudyNotes,
  generateStudyPlan,
} from './server/gemini.ts';

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

const authRateLimiter = createRateLimiter({ keyPrefix: 'auth', windowMs: 15 * 60 * 1000, maxRequests: 30 });
const aiRateLimiter = createRateLimiter({ keyPrefix: 'ai', windowMs: 15 * 60 * 1000, maxRequests: 40 });

function isNonEmptyString(val: unknown, minLen = 1, maxLen = 500): val is string {
  return typeof val === 'string' && val.trim().length >= minLen && val.trim().length <= maxLen;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && email.trim().length <= 160;
}

// ============================================================================
// HEALTH & CAPABILITY STATUS
// ============================================================================
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    googleLoginConfigured: false,
    paymentsConfigured: false,
  });
});

// ============================================================================
// AUTHENTICATION ROUTES
// ============================================================================
app.post('/api/auth/signup', authRateLimiter, (req, res) => {
  const { name, email, password, educationLevel, course, studyGoal } = req.body ?? {};

  if (!isNonEmptyString(name, 2, 100)) {
    res.status(400).json({ error: 'Please enter your full name (2-100 characters).' });
    return;
  }
  if (typeof email !== 'string' || !isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
    return;
  }
  if (!isNonEmptyString(educationLevel, 2, 80)) {
    res.status(400).json({ error: 'Please select your education level.' });
    return;
  }
  if (!isNonEmptyString(course, 2, 120)) {
    res.status(400).json({ error: 'Please enter your course or degree.' });
    return;
  }
  if (!isNonEmptyString(studyGoal, 3, 240)) {
    res.status(400).json({ error: 'Please enter your main study goal.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists. Please sign in instead.' });
    return;
  }

  const totalUsersRow = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
  const isFirstUser = Number(totalUsersRow?.count ?? 0) === 0;
  const role = isFirstUser || isAdminEmail(normalizedEmail) ? 'admin' : 'student';

  const id = crypto.randomUUID();
  const passwordHash = hashPassword(password);
  const createdAt = new Date().toISOString();

  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, education_level, course, study_goal, plan, role, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'free', ?, ?)`,
  ).run(
    id,
    name.trim(),
    normalizedEmail,
    passwordHash,
    educationLevel.trim(),
    course.trim(),
    studyGoal.trim(),
    role,
    createdAt,
  );

  const user = getUserById(id)!;
  const token = signSessionToken(user.id, user.email);

  res.status(201).json({
    token,
    user: serializePublicUser(user),
  });
});

app.post('/api/auth/login', authRateLimiter, (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || !isValidEmail(email) || typeof password !== 'string' || !password) {
    res.status(400).json({ error: 'Please enter both a valid email address and password.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = getUserByEmail(normalizedEmail);
  if (!user || !verifyPassword(password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signSessionToken(user.id, user.email);
  res.json({
    token,
    user: serializePublicUser(user),
  });
});

app.post('/api/auth/forgot-password', authRateLimiter, (req, res) => {
  const { email } = req.body ?? {};
  if (typeof email !== 'string' || !isValidEmail(email)) {
    res.status(400).json({ error: 'Please provide a valid account email address.' });
    return;
  }
  const normalizedEmail = email.trim().toLowerCase();
  const user = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail) as { id: string } | undefined;

  if (!user) {
    res.status(404).json({
      error: 'No StudyMate AI account was found with that email address.',
    });
    return;
  }

  const resetCode = String(crypto.randomInt(100000, 999999));
  const codeHash = hashResetCode(resetCode);
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  db.prepare(
    'INSERT INTO password_resets (id, user_id, code_hash, expires_at, used, created_at) VALUES (?, ?, ?, ?, 0, ?)',
  ).run(crypto.randomUUID(), user.id, codeHash, expiresAt, new Date().toISOString());

  res.json({
    ok: true,
    smtpConfigured: false,
    previewResetCode: resetCode,
    message:
      'SMTP email delivery is not configured in this environment. Use the 6-digit verification code below within 15 minutes to reset your password.',
  });
});

app.post('/api/auth/reset-password', authRateLimiter, (req, res) => {
  const { email, code, newPassword } = req.body ?? {};
  if (typeof email !== 'string' || !isValidEmail(email)) {
    res.status(400).json({ error: 'Valid email address is required.' });
    return;
  }
  if (typeof code !== 'string' || !/^\d{6}$/.test(code.trim())) {
    res.status(400).json({ error: 'Please enter the 6-digit verification code.' });
    return;
  }
  if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
    res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail) as { id: string } | undefined;
  if (!user) {
    res.status(400).json({ error: 'Invalid email or verification code.' });
    return;
  }

  const codeHash = hashResetCode(code.trim());
  const resetRow = db
    .prepare(
      `SELECT id, expires_at FROM password_resets
       WHERE user_id = ? AND code_hash = ? AND used = 0
       ORDER BY created_at DESC LIMIT 1`,
    )
    .get(user.id, codeHash) as { id: string; expires_at: string } | undefined;

  if (!resetRow || Date.now() > Date.parse(resetRow.expires_at)) {
    res.status(400).json({ error: 'Invalid or expired verification code.' });
    return;
  }

  db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(resetRow.id);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), user.id);

  res.json({ ok: true, message: 'Password updated successfully. You can now sign in.' });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: serializePublicUser(req.authUser!) });
});

app.patch('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const { name, educationLevel, course, studyGoal } = req.body ?? {};
  if (!isNonEmptyString(name, 2, 100) || !isNonEmptyString(educationLevel, 2, 80) || !isNonEmptyString(course, 2, 120) || !isNonEmptyString(studyGoal, 3, 240)) {
    res.status(400).json({ error: 'All profile fields must be filled out properly.' });
    return;
  }

  db.prepare('UPDATE users SET name = ?, education_level = ?, course = ?, study_goal = ? WHERE id = ?').run(
    name.trim(),
    educationLevel.trim(),
    course.trim(),
    studyGoal.trim(),
    user.id,
  );

  const updated = getUserById(user.id)!;
  res.json({ user: serializePublicUser(updated) });
});

// ============================================================================
// DASHBOARD & ACTIVITY
// ============================================================================
app.get('/api/dashboard', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;

  const notesCount = Number(
    (db.prepare('SELECT COUNT(*) AS count FROM notes WHERE user_id = ?').get(user.id) as { count: number })?.count ?? 0,
  );
  const quizzesRows = db
    .prepare('SELECT score, total_questions, subject, topic, created_at FROM quizzes WHERE user_id = ? ORDER BY created_at DESC LIMIT 50')
    .all(user.id) as Array<{ score: number; total_questions: number; subject: string; topic: string; created_at: string }>;

  const flashcardDecks = db
    .prepare('SELECT cards_json FROM flashcards WHERE user_id = ?')
    .all(user.id) as Array<{ cards_json: string }>;

  let totalFlashcards = 0;
  let learnedFlashcards = 0;
  for (const deck of flashcardDecks) {
    try {
      const cards = JSON.parse(deck.cards_json) as Array<{ status?: string }>;
      totalFlashcards += cards.length;
      learnedFlashcards += cards.filter((c) => c.status === 'learned').length;
    } catch {
      // skip malformed
    }
  }

  const avgQuizScore =
    quizzesRows.length > 0
      ? Math.round(
          quizzesRows.reduce((acc, q) => acc + (q.total_questions > 0 ? (q.score / q.total_questions) * 100 : 0), 0) /
            quizzesRows.length,
        )
      : 0;

  const recentActivity = db
    .prepare('SELECT id, activity_type, title, subject, minutes, created_at FROM study_activity WHERE user_id = ? ORDER BY created_at DESC LIMIT 8')
    .all(user.id) as Array<{
    id: string;
    activity_type: string;
    title: string;
    subject: string;
    minutes: number;
    created_at: string;
  }>;

  const latestPlan = db
    .prepare('SELECT id, title, schedule_json, created_at FROM study_plans WHERE user_id = ? ORDER BY created_at DESC LIMIT 1')
    .get(user.id) as { id: string; title: string; schedule_json: string; created_at: string } | undefined;

  let upcomingTasks: Array<{
    planId: string;
    id: string;
    day: string;
    timeSlot: string;
    subject: string;
    task: string;
    durationMinutes: number;
    priority: string;
    completed: boolean;
  }> = [];

  if (latestPlan) {
    try {
      const parsed = JSON.parse(latestPlan.schedule_json) as {
        tasks?: Array<{
          id: string;
          day: string;
          timeSlot: string;
          subject: string;
          task: string;
          durationMinutes: number;
          priority: string;
          completed: boolean;
        }>;
      };
      upcomingTasks = (parsed.tasks ?? [])
        .filter((t) => !t.completed)
        .slice(0, 5)
        .map((t) => ({ ...t, planId: latestPlan.id }));
    } catch {
      // ignore
    }
  }

  // Build real 7-day progress from study_activity
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weeklyProgress: Array<{ date: string; day: string; minutes: number; sessions: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const isoDate = d.toISOString().slice(0, 10);
    const row = db
      .prepare(
        `SELECT COALESCE(SUM(minutes), 0) AS minutes, COUNT(*) AS sessions
         FROM study_activity WHERE user_id = ? AND substr(created_at, 1, 10) = ?`,
      )
      .get(user.id, isoDate) as { minutes: number; sessions: number };
    weeklyProgress.push({
      date: isoDate,
      day: dayNames[d.getUTCDay()],
      minutes: Number(row?.minutes ?? 0),
      sessions: Number(row?.sessions ?? 0),
    });
  }

  res.json({
    stats: {
      totalNotes: notesCount,
      totalQuizzes: quizzesRows.length,
      avgQuizScore,
      totalStudyMinutes: user.total_study_minutes,
      totalFlashcards,
      learnedFlashcards,
    },
    weeklyProgress,
    recentActivity,
    upcomingTasks,
    usage: getUserUsage(user),
  });
});

app.post('/api/activity/study-session', requireAuth, (req: AuthenticatedRequest, res) => {
  const { subject, title, minutes } = req.body ?? {};
  const mins = Number(minutes);
  if (!isNonEmptyString(subject, 2, 80) || !isNonEmptyString(title, 2, 120) || !Number.isFinite(mins) || mins < 1 || mins > 240) {
    res.status(400).json({ error: 'Please provide a valid subject, session title, and duration (1-240 minutes).' });
    return;
  }
  logStudyActivity(req.authUser!.id, 'study_session', title.trim(), subject.trim(), Math.round(mins));
  res.status(201).json({ ok: true });
});

// ============================================================================
// AI GENERATION ENDPOINTS
// ============================================================================
app.post('/api/ai/notes', requireAuth, aiRateLimiter, enforceDailyAiQuota, async (req: AuthenticatedRequest, res) => {
  const { subject, topic, material, difficulty } = req.body ?? {};
  if (!isNonEmptyString(subject, 2, 100) || !isNonEmptyString(topic, 2, 140)) {
    res.status(400).json({ error: 'Subject name and topic name are required.' });
    return;
  }
  if (!isNonEmptyString(material, 20, 18000)) {
    res.status(400).json({ error: 'Please paste at least 20 characters of study material (max 18,000).' });
    return;
  }
  const allowedDifficulty = ['Beginner', 'Intermediate', 'Advanced'];
  const diff = allowedDifficulty.includes(difficulty) ? difficulty : 'Intermediate';

  try {
    const notes = await generateStudyNotes({
      subject: subject.trim(),
      topic: topic.trim(),
      material: material.trim(),
      difficulty: diff,
    });
    incrementDailyAiUsage(req.authUser!.id);
    logStudyActivity(req.authUser!.id, 'note', `Generated notes: ${topic.trim()}`, subject.trim(), 15);
    const updatedUser = getUserById(req.authUser!.id)!;
    res.json({ notes, usage: getUserUsage(updatedUser) });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/ai/quiz', requireAuth, aiRateLimiter, enforceDailyAiQuota, async (req: AuthenticatedRequest, res) => {
  const { subject, topic, material, numQuestions, difficulty, questionType } = req.body ?? {};
  if (!isNonEmptyString(subject, 2, 100) || !isNonEmptyString(topic, 2, 140)) {
    res.status(400).json({ error: 'Subject and topic are required to generate a quiz.' });
    return;
  }
  const count = Math.max(3, Math.min(15, Number(numQuestions) || 5));
  const diff = ['Beginner', 'Intermediate', 'Advanced'].includes(difficulty) ? difficulty : 'Intermediate';
  const qType = ['mixed', 'mcq', 'true_false', 'fill_blank'].includes(questionType) ? questionType : 'mixed';
  const mat = typeof material === 'string' ? material.trim().slice(0, 15000) : '';

  try {
    const questions = await generateQuizQuestions({
      subject: subject.trim(),
      topic: topic.trim(),
      material: mat,
      numQuestions: count,
      difficulty: diff,
      questionType: qType,
    });
    incrementDailyAiUsage(req.authUser!.id);
    const updatedUser = getUserById(req.authUser!.id)!;
    res.json({ questions, usage: getUserUsage(updatedUser) });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/ai/explain', requireAuth, aiRateLimiter, enforceDailyAiQuota, async (req: AuthenticatedRequest, res) => {
  const { topic, style, followUpQuestion, previousSummary } = req.body ?? {};
  if (!isNonEmptyString(topic, 2, 300)) {
    res.status(400).json({ error: 'Please enter a topic or academic question to explain.' });
    return;
  }
  const allowedStyles = ['beginner', 'simple', 'detailed', 'examples', 'hindi'];
  const selectedStyle = allowedStyles.includes(style) ? style : 'simple';

  try {
    const explanation = await explainTopic({
      topic: topic.trim(),
      style: selectedStyle,
      followUpQuestion: typeof followUpQuestion === 'string' ? followUpQuestion.trim().slice(0, 500) : undefined,
      previousSummary: typeof previousSummary === 'string' ? previousSummary.trim().slice(0, 1500) : undefined,
    });
    incrementDailyAiUsage(req.authUser!.id);
    logStudyActivity(
      req.authUser!.id,
      'explainer',
      followUpQuestion ? `Follow-up: ${topic.trim()}` : `Explained: ${topic.trim()}`,
      topic.trim().slice(0, 50),
      10,
    );
    const updatedUser = getUserById(req.authUser!.id)!;
    res.json({ explanation, usage: getUserUsage(updatedUser) });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/ai/study-plan', requireAuth, aiRateLimiter, enforceDailyAiQuota, async (req: AuthenticatedRequest, res) => {
  const { subjects, dailyHours, examDates, difficultSubjects, preferredTime, breakPreference } = req.body ?? {};
  if (!Array.isArray(subjects) || subjects.length === 0 || subjects.length > 12) {
    res.status(400).json({ error: 'Please add between 1 and 12 subjects.' });
    return;
  }
  const cleanSubjects = subjects
    .map((s) => (typeof s === 'string' ? s.trim() : ''))
    .filter((s) => s.length > 0)
    .slice(0, 12);
  if (cleanSubjects.length === 0) {
    res.status(400).json({ error: 'Please provide at least one valid subject name.' });
    return;
  }
  const hours = Math.max(1, Math.min(10, Number(dailyHours) || 3));
  const cleanExamDates = Array.isArray(examDates)
    ? examDates.slice(0, 12).map((e) => ({
        subject: String(e?.subject ?? '').slice(0, 80),
        date: String(e?.date ?? '').slice(0, 40),
      }))
    : [];
  const cleanDifficult = Array.isArray(difficultSubjects)
    ? difficultSubjects.map((s) => String(s).trim()).filter(Boolean).slice(0, 12)
    : [];

  try {
    const plan = await generateStudyPlan({
      subjects: cleanSubjects,
      dailyHours: hours,
      examDates: cleanExamDates,
      difficultSubjects: cleanDifficult,
      preferredTime: isNonEmptyString(preferredTime, 2, 60) ? preferredTime.trim() : 'Morning (8 AM - 12 PM)',
      breakPreference: isNonEmptyString(breakPreference, 2, 80) ? breakPreference.trim() : 'Pomodoro (25m study / 5m break)',
    });
    incrementDailyAiUsage(req.authUser!.id);
    logStudyActivity(req.authUser!.id, 'planner', `Created study plan (${cleanSubjects.length} subjects)`, cleanSubjects[0], 10);
    const updatedUser = getUserById(req.authUser!.id)!;
    res.json({ plan, usage: getUserUsage(updatedUser) });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/ai/flashcards', requireAuth, aiRateLimiter, enforceDailyAiQuota, async (req: AuthenticatedRequest, res) => {
  const { subject, topic, notes, count } = req.body ?? {};
  if (!isNonEmptyString(subject, 2, 100) || !isNonEmptyString(topic, 2, 140)) {
    res.status(400).json({ error: 'Subject and topic are required to generate flashcards.' });
    return;
  }
  if (!isNonEmptyString(notes, 20, 15000)) {
    res.status(400).json({ error: 'Please paste at least 20 characters of study notes.' });
    return;
  }
  const cardCount = Math.max(4, Math.min(15, Number(count) || 8));

  try {
    const cards = await generateFlashcards({
      subject: subject.trim(),
      topic: topic.trim(),
      notes: notes.trim(),
      count: cardCount,
    });
    incrementDailyAiUsage(req.authUser!.id);
    logStudyActivity(req.authUser!.id, 'flashcards', `Generated ${cards.length} flashcards: ${topic.trim()}`, subject.trim(), 10);
    const updatedUser = getUserById(req.authUser!.id)!;
    res.json({ cards, usage: getUserUsage(updatedUser) });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// ============================================================================
// PERSISTENCE CRUD ROUTES (STRICTLY USER-SCOPED)
// ============================================================================
app.get('/api/notes', requireAuth, (req: AuthenticatedRequest, res) => {
  const rows = db
    .prepare('SELECT id, subject, topic, difficulty, content_json, created_at FROM notes WHERE user_id = ? ORDER BY created_at DESC LIMIT 100')
    .all(req.authUser!.id) as Array<{
    id: string;
    subject: string;
    topic: string;
    difficulty: string;
    content_json: string;
    created_at: string;
  }>;

  res.json({
    notes: rows.map((r) => ({
      id: r.id,
      subject: r.subject,
      topic: r.topic,
      difficulty: r.difficulty,
      content: JSON.parse(r.content_json),
      createdAt: r.created_at,
    })),
  });
});

app.post('/api/notes', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const usage = getUserUsage(user);
  if (usage.savedNotesCount >= usage.savedNotesLimit) {
    res.status(403).json({
      error: `Saved notes limit reached (${usage.savedNotesCount}/${usage.savedNotesLimit} on ${PLAN_LIMITS[user.plan]?.label ?? 'Free Plan'}). Delete old notes to save new ones.`,
    });
    return;
  }

  const { subject, topic, difficulty, content } = req.body ?? {};
  if (!isNonEmptyString(subject, 2, 100) || !isNonEmptyString(topic, 2, 140) || !content || typeof content !== 'object') {
    res.status(400).json({ error: 'Invalid note payload.' });
    return;
  }

  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  db.prepare(
    'INSERT INTO notes (id, user_id, subject, topic, difficulty, content_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).run(id, user.id, subject.trim(), topic.trim(), String(difficulty || 'Intermediate'), JSON.stringify(content), createdAt);

  res.status(201).json({
    note: { id, subject: subject.trim(), topic: topic.trim(), difficulty: String(difficulty || 'Intermediate'), content, createdAt },
    usage: getUserUsage(user),
  });
});

app.delete('/api/notes/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const result = db.prepare('DELETE FROM notes WHERE id = ? AND user_id = ?').run(req.params.id, req.authUser!.id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Note not found.' });
    return;
  }
  res.json({ ok: true });
});

app.get('/api/quizzes', requireAuth, (req: AuthenticatedRequest, res) => {
  const rows = db
    .prepare(
      'SELECT id, subject, topic, difficulty, questions_json, answers_json, score, total_questions, created_at FROM quizzes WHERE user_id = ? ORDER BY created_at DESC LIMIT 100',
    )
    .all(req.authUser!.id) as Array<{
    id: string;
    subject: string;
    topic: string;
    difficulty: string;
    questions_json: string;
    answers_json: string;
    score: number;
    total_questions: number;
    created_at: string;
  }>;

  res.json({
    quizzes: rows.map((r) => ({
      id: r.id,
      subject: r.subject,
      topic: r.topic,
      difficulty: r.difficulty,
      questions: JSON.parse(r.questions_json),
      answers: JSON.parse(r.answers_json),
      score: r.score,
      totalQuestions: r.total_questions,
      createdAt: r.created_at,
    })),
  });
});

app.post('/api/quizzes', requireAuth, (req: AuthenticatedRequest, res) => {
  const { subject, topic, difficulty, questions, answers, score, totalQuestions } = req.body ?? {};
  if (!isNonEmptyString(subject, 2, 100) || !isNonEmptyString(topic, 2, 140) || !Array.isArray(questions)) {
    res.status(400).json({ error: 'Invalid quiz submission.' });
    return;
  }

  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const safeScore = Math.max(0, Math.min(questions.length, Number(score) || 0));
  const safeTotal = Math.max(1, Number(totalQuestions) || questions.length);

  db.prepare(
    'INSERT INTO quizzes (id, user_id, subject, topic, difficulty, questions_json, answers_json, score, total_questions, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  ).run(
    id,
    req.authUser!.id,
    subject.trim(),
    topic.trim(),
    String(difficulty || 'Intermediate'),
    JSON.stringify(questions),
    JSON.stringify(answers ?? {}),
    safeScore,
    safeTotal,
    createdAt,
  );

  logStudyActivity(req.authUser!.id, 'quiz', `Completed quiz: ${topic.trim()} (${safeScore}/${safeTotal})`, subject.trim(), 15);
  res.status(201).json({ id, createdAt });
});

app.delete('/api/quizzes/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const result = db.prepare('DELETE FROM quizzes WHERE id = ? AND user_id = ?').run(req.params.id, req.authUser!.id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Quiz record not found.' });
    return;
  }
  res.json({ ok: true });
});

app.get('/api/flashcards', requireAuth, (req: AuthenticatedRequest, res) => {
  const rows = db
    .prepare('SELECT id, subject, topic, cards_json, created_at FROM flashcards WHERE user_id = ? ORDER BY created_at DESC LIMIT 100')
    .all(req.authUser!.id) as Array<{
    id: string;
    subject: string;
    topic: string;
    cards_json: string;
    created_at: string;
  }>;

  res.json({
    decks: rows.map((r) => ({
      id: r.id,
      subject: r.subject,
      topic: r.topic,
      cards: JSON.parse(r.cards_json),
      createdAt: r.created_at,
    })),
  });
});

app.post('/api/flashcards', requireAuth, (req: AuthenticatedRequest, res) => {
  const { subject, topic, cards } = req.body ?? {};
  if (!isNonEmptyString(subject, 2, 100) || !isNonEmptyString(topic, 2, 140) || !Array.isArray(cards) || cards.length === 0) {
    res.status(400).json({ error: 'Invalid flashcard deck.' });
    return;
  }
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  db.prepare('INSERT INTO flashcards (id, user_id, subject, topic, cards_json, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
    id,
    req.authUser!.id,
    subject.trim(),
    topic.trim(),
    JSON.stringify(cards),
    createdAt,
  );
  res.status(201).json({ deck: { id, subject: subject.trim(), topic: topic.trim(), cards, createdAt } });
});

app.patch('/api/flashcards/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const { cards } = req.body ?? {};
  if (!Array.isArray(cards)) {
    res.status(400).json({ error: 'Invalid flashcards array.' });
    return;
  }
  const result = db
    .prepare('UPDATE flashcards SET cards_json = ? WHERE id = ? AND user_id = ?')
    .run(JSON.stringify(cards), req.params.id, req.authUser!.id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Flashcard deck not found.' });
    return;
  }
  res.json({ ok: true });
});

app.delete('/api/flashcards/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const result = db.prepare('DELETE FROM flashcards WHERE id = ? AND user_id = ?').run(req.params.id, req.authUser!.id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Flashcard deck not found.' });
    return;
  }
  res.json({ ok: true });
});

app.get('/api/study-plans', requireAuth, (req: AuthenticatedRequest, res) => {
  const rows = db
    .prepare('SELECT id, title, config_json, schedule_json, created_at FROM study_plans WHERE user_id = ? ORDER BY created_at DESC LIMIT 50')
    .all(req.authUser!.id) as Array<{
    id: string;
    title: string;
    config_json: string;
    schedule_json: string;
    created_at: string;
  }>;

  res.json({
    plans: rows.map((r) => ({
      id: r.id,
      title: r.title,
      config: JSON.parse(r.config_json),
      schedule: JSON.parse(r.schedule_json),
      createdAt: r.created_at,
    })),
  });
});

app.post('/api/study-plans', requireAuth, (req: AuthenticatedRequest, res) => {
  const { title, config, schedule } = req.body ?? {};
  if (!isNonEmptyString(title, 2, 120) || !config || !schedule) {
    res.status(400).json({ error: 'Invalid study plan payload.' });
    return;
  }
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  db.prepare('INSERT INTO study_plans (id, user_id, title, config_json, schedule_json, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
    id,
    req.authUser!.id,
    title.trim(),
    JSON.stringify(config),
    JSON.stringify(schedule),
    createdAt,
  );
  res.status(201).json({ plan: { id, title: title.trim(), config, schedule, createdAt } });
});

app.patch('/api/study-plans/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const { schedule } = req.body ?? {};
  if (!schedule || typeof schedule !== 'object') {
    res.status(400).json({ error: 'Invalid schedule update.' });
    return;
  }
  const result = db
    .prepare('UPDATE study_plans SET schedule_json = ? WHERE id = ? AND user_id = ?')
    .run(JSON.stringify(schedule), req.params.id, req.authUser!.id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Study plan not found.' });
    return;
  }
  res.json({ ok: true });
});

app.delete('/api/study-plans/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const result = db.prepare('DELETE FROM study_plans WHERE id = ? AND user_id = ?').run(req.params.id, req.authUser!.id);
  if (result.changes === 0) {
    res.status(404).json({ error: 'Study plan not found.' });
    return;
  }
  res.json({ ok: true });
});

// ============================================================================
// ADMIN & PLATFORM ANALYTICS (STAGE 4)
// ============================================================================
app.get('/api/admin/analytics', requireAuth, requireAdmin, (_req, res) => {
  const usersCount = Number((db.prepare('SELECT COUNT(*) AS c FROM users').get() as { c: number })?.c ?? 0);
  const notesCount = Number((db.prepare('SELECT COUNT(*) AS c FROM notes').get() as { c: number })?.c ?? 0);
  const quizzesCount = Number((db.prepare('SELECT COUNT(*) AS c FROM quizzes').get() as { c: number })?.c ?? 0);
  const decksCount = Number((db.prepare('SELECT COUNT(*) AS c FROM flashcards').get() as { c: number })?.c ?? 0);
  const plansCount = Number((db.prepare('SELECT COUNT(*) AS c FROM study_plans').get() as { c: number })?.c ?? 0);
  const totalStudyMinutes = Number(
    (db.prepare('SELECT COALESCE(SUM(total_study_minutes), 0) AS m FROM users').get() as { m: number })?.m ?? 0,
  );

  const educationBreakdown = db
    .prepare('SELECT education_level AS level, COUNT(*) AS count FROM users GROUP BY education_level ORDER BY count DESC')
    .all() as Array<{ level: string; count: number }>;

  const activityBreakdown = db
    .prepare('SELECT activity_type AS type, COUNT(*) AS count FROM study_activity GROUP BY activity_type ORDER BY count DESC')
    .all() as Array<{ type: string; count: number }>;

  res.json({
    totals: {
      users: usersCount,
      notes: notesCount,
      quizzes: quizzesCount,
      flashcardDecks: decksCount,
      studyPlans: plansCount,
      totalStudyMinutes,
    },
    educationBreakdown,
    activityBreakdown,
  });
});

// ============================================================================
// VITE MIDDLEWARE (DEV) OR STATIC ASSETS (PROD)
// ============================================================================
async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
        allowedHosts: true,
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`StudyMate AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
