import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'studymate.db');
export const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    education_level TEXT NOT NULL,
    course TEXT NOT NULL,
    study_goal TEXT NOT NULL,
    plan TEXT NOT NULL DEFAULT 'free',
    role TEXT NOT NULL DEFAULT 'student',
    daily_ai_count INTEGER NOT NULL DEFAULT 0,
    daily_ai_date TEXT NOT NULL DEFAULT '',
    total_study_minutes INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS password_resets (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    code_hash TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    used INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    subject TEXT NOT NULL,
    topic TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    content_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS quizzes (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    subject TEXT NOT NULL,
    topic TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    questions_json TEXT NOT NULL,
    answers_json TEXT NOT NULL,
    score INTEGER NOT NULL,
    total_questions INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS flashcards (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    subject TEXT NOT NULL,
    topic TEXT NOT NULL,
    cards_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS study_plans (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    config_json TEXT NOT NULL,
    schedule_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS study_activity (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    activity_type TEXT NOT NULL,
    title TEXT NOT NULL,
    subject TEXT NOT NULL,
    minutes INTEGER NOT NULL DEFAULT 15,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_notes_user ON notes(user_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_quizzes_user ON quizzes(user_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_flashcards_user ON flashcards(user_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_plans_user ON study_plans(user_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_activity_user ON study_activity(user_id, created_at DESC);
`);

export interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  education_level: string;
  course: string;
  study_goal: string;
  plan: string;
  role: string;
  daily_ai_count: number;
  daily_ai_date: string;
  total_study_minutes: number;
  created_at: string;
}

export const PLAN_LIMITS: Record<string, { dailyAiGenerations: number; maxSavedNotes: number; label: string }> = {
  free: { dailyAiGenerations: 15, maxSavedNotes: 25, label: 'Free Plan' },
  plus: { dailyAiGenerations: 100, maxSavedNotes: 200, label: 'Student Plus' },
  pro: { dailyAiGenerations: 500, maxSavedNotes: 10000, label: 'Pro Plan' },
};

export function getTodayUtcDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getUserUsage(user: UserRow) {
  const today = getTodayUtcDate();
  const usedToday = user.daily_ai_date === today ? user.daily_ai_count : 0;
  const limits = PLAN_LIMITS[user.plan] ?? PLAN_LIMITS.free;
  const notesRow = db
    .prepare('SELECT COUNT(*) AS count FROM notes WHERE user_id = ?')
    .get(user.id) as { count: number } | undefined;

  return {
    plan: user.plan,
    planLabel: limits.label,
    dailyAiUsed: usedToday,
    dailyAiLimit: limits.dailyAiGenerations,
    savedNotesCount: Number(notesRow?.count ?? 0),
    savedNotesLimit: limits.maxSavedNotes,
  };
}

export function incrementDailyAiUsage(userId: string): void {
  const today = getTodayUtcDate();
  const user = db.prepare('SELECT daily_ai_date, daily_ai_count FROM users WHERE id = ?').get(userId) as
    | { daily_ai_date: string; daily_ai_count: number }
    | undefined;
  if (!user) return;
  const nextCount = user.daily_ai_date === today ? user.daily_ai_count + 1 : 1;
  db.prepare('UPDATE users SET daily_ai_date = ?, daily_ai_count = ? WHERE id = ?').run(today, nextCount, userId);
}

export function getUserById(id: string): UserRow | undefined {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as unknown as UserRow | undefined;
}

export function getUserByEmail(email: string): UserRow | undefined {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email) as unknown as UserRow | undefined;
}

export function logStudyActivity(
  userId: string,
  activityType: string,
  title: string,
  subject: string,
  minutes: number,
): void {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  db.prepare(
    'INSERT INTO study_activity (id, user_id, activity_type, title, subject, minutes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).run(id, userId, activityType, title.slice(0, 140), subject.slice(0, 80), Math.max(1, Math.min(minutes, 480)), now);

  db.prepare('UPDATE users SET total_study_minutes = total_study_minutes + ? WHERE id = ?').run(
    Math.max(1, Math.min(minutes, 480)),
    userId,
  );
}
