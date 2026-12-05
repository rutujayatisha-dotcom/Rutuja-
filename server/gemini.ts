import { GoogleGenAI, Type } from '@google/genai';

const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new GeminiConfigError(
      'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export class GeminiConfigError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 503) {
    super(message);
    this.statusCode = statusCode;
  }
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes('429') || msg.includes('503') || msg.includes('500') || msg.includes('RESOURCE_EXHAUSTED');
      if (!isTransient || attempt === maxRetries) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 700 * (attempt + 1)));
    }
  }
  throw lastError;
}

export function formatGeminiError(err: unknown): { status: number; message: string } {
  if (err instanceof GeminiConfigError) {
    return { status: err.statusCode, message: err.message };
  }
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return {
      status: 502,
      message: 'The Gemini API key appears invalid or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      message: 'AI service rate limit temporarily reached. Please wait a moment and try again.',
    };
  }
  return {
    status: 502,
    message: 'Unable to generate AI study content right now. Please try again in a moment.',
  };
}

export interface GeneratedNotes {
  overview: string;
  definitions: Array<{ term: string; definition: string }>;
  detailedNotes: Array<{ heading: string; subheading: string; content: string; keyPoints: string[] }>;
  formulas: Array<{ name: string; formula: string; explanation: string }>;
  examples: Array<{ title: string; walkthrough: string }>;
  summary: string[];
}

export async function generateStudyNotes(params: {
  subject: string;
  topic: string;
  material: string;
  difficulty: string;
}): Promise<GeneratedNotes> {
  const ai = getGeminiClient();
  const prompt = `Create structured, college-level study notes for a student.
Subject: ${params.subject}
Topic: ${params.topic}
Explanation Difficulty: ${params.difficulty}

Source study material:
"""
${params.material}
"""

Requirements:
- Adjust depth and terminology to "${params.difficulty}" level while keeping concepts crystal clear in simple English.
- Include at least 3 important definitions.
- Organize detailed notes with clear headings, subheadings, and key takeaways.
- Include important formulas/equations or core rules if applicable to the subject (if non-mathematical, provide key frameworks/principles in the formulas list or return an empty array if truly none).
- Provide concrete worked examples.
- Provide a concise quick revision summary bullet list.`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are StudyMate AI, an expert university tutor. Produce accurate, well-structured educational notes strictly adhering to the JSON schema.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overview: { type: Type.STRING, description: 'Clear 2-3 sentence topic overview.' },
            definitions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  term: { type: Type.STRING },
                  definition: { type: Type.STRING },
                },
                required: ['term', 'definition'],
              },
            },
            detailedNotes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  heading: { type: Type.STRING },
                  subheading: { type: Type.STRING },
                  content: { type: Type.STRING },
                  keyPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['heading', 'subheading', 'content', 'keyPoints'],
              },
            },
            formulas: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  formula: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                },
                required: ['name', 'formula', 'explanation'],
              },
            },
            examples: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  walkthrough: { type: Type.STRING },
                },
                required: ['title', 'walkthrough'],
              },
            },
            summary: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['overview', 'definitions', 'detailedNotes', 'formulas', 'examples', 'summary'],
        },
      },
    }),
  );

  const raw = (response.text ?? '{}').trim();
  return JSON.parse(raw) as GeneratedNotes;
}

export interface QuizQuestion {
  id: string;
  type: 'mcq' | 'true_false' | 'fill_blank';
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export async function generateQuizQuestions(params: {
  subject: string;
  topic: string;
  material: string;
  numQuestions: number;
  difficulty: string;
  questionType: string;
}): Promise<QuizQuestion[]> {
  const ai = getGeminiClient();
  const typeInstruction =
    params.questionType === 'mixed'
      ? 'Include a balanced mix of "mcq", "true_false", and "fill_blank" questions.'
      : `Generate ONLY "${params.questionType}" questions.`;

  const prompt = `Create ${params.numQuestions} original academic quiz questions.
Subject: ${params.subject}
Topic: ${params.topic}
Difficulty: ${params.difficulty}
Question Type Requirement: ${typeInstruction}

${params.material ? `Reference material:\n"""\n${params.material}\n"""` : 'Generate standard university-level questions on this topic.'}

Formatting rules for each question type:
- For "mcq": provide exactly 4 distinct options in "options", and "correctAnswer" MUST match one of those 4 strings verbatim.
- For "true_false": provide ["True", "False"] in "options", and "correctAnswer" MUST be "True" or "False".
- For "fill_blank": include "_____" in the question text, set "options" to an empty array [], and put the exact short answer word/phrase in "correctAnswer".
- Always provide a clear educational "explanation".`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are StudyMate AI, an academic assessment designer. Create accurate, unambiguous quiz questions with helpful explanations.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  type: { type: Type.STRING, description: 'mcq, true_false, or fill_blank' },
                  question: { type: Type.STRING },
                  options: { type: Type.ARRAY, items: { type: Type.STRING } },
                  correctAnswer: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                },
                required: ['id', 'type', 'question', 'options', 'correctAnswer', 'explanation'],
              },
            },
          },
          required: ['questions'],
        },
      },
    }),
  );

  const parsed = JSON.parse((response.text ?? '{"questions":[]}').trim()) as { questions: QuizQuestion[] };
  return (parsed.questions ?? []).map((q, idx) => ({
    ...q,
    id: q.id || `q-${idx + 1}`,
    type: q.type === 'true_false' || q.type === 'fill_blank' ? q.type : 'mcq',
    options: Array.isArray(q.options) ? q.options : [],
  }));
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

export async function explainTopic(params: {
  topic: string;
  style: string;
  followUpQuestion?: string;
  previousSummary?: string;
}): Promise<ExplainedTopic> {
  const ai = getGeminiClient();

  const styleMap: Record<string, string> = {
    beginner: 'Explain like a beginner with zero prior background, using gentle analogies and plain language.',
    simple: 'Explain in crystal-clear, simple English with short sentences.',
    detailed: 'Explain in comprehensive university depth with rigor and nuance.',
    examples: 'Explain primarily through multiple concrete, real-world worked examples.',
    hindi:
      'Explain clearly in natural Hindi (Devanagari script, keeping essential standard technical terms in English in parentheses where helpful for Indian college students).',
  };

  const stylePrompt = styleMap[params.style] ?? styleMap.simple;

  const contextSection = params.followUpQuestion
    ? `Original topic: ${params.topic}\nPrevious explanation context: ${params.previousSummary ?? ''}\nStudent follow-up question: ${params.followUpQuestion}`
    : `Topic or question to explain: ${params.topic}`;

  const prompt = `${contextSection}

Explanation Style Instruction: ${stylePrompt}

Include:
- A concise title and clear summary.
- Logical step-by-step breakdown.
- Relatable real-life examples.
- Key bullet points to remember.
- Important definitions.
- Relevant formulas (or empty array if none apply).
- A clean text-based ASCII/Unicode flow diagram illustrating how the concept works (or brief visual relationship map).
- 3 smart follow-up questions a student might ask next.`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are StudyMate AI, a patient and insightful university professor. Make complex topics intuitive and memorable.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            stepByStep: { type: Type.ARRAY, items: { type: Type.STRING } },
            realLifeExamples: { type: Type.ARRAY, items: { type: Type.STRING } },
            importantPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
            definitions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  term: { type: Type.STRING },
                  meaning: { type: Type.STRING },
                },
                required: ['term', 'meaning'],
              },
            },
            formulas: { type: Type.ARRAY, items: { type: Type.STRING } },
            asciiDiagram: { type: Type.STRING },
            followUpSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: [
            'title',
            'summary',
            'stepByStep',
            'realLifeExamples',
            'importantPoints',
            'definitions',
            'formulas',
            'asciiDiagram',
            'followUpSuggestions',
          ],
        },
      },
    }),
  );

  return JSON.parse((response.text ?? '{}').trim()) as ExplainedTopic;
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

export async function generateStudyPlan(params: {
  subjects: string[];
  dailyHours: number;
  examDates: Array<{ subject: string; date: string }>;
  difficultSubjects: string[];
  preferredTime: string;
  breakPreference: string;
}): Promise<GeneratedStudyPlan> {
  const ai = getGeminiClient();
  const prompt = `Design a realistic, healthy, sustainable college study timetable.
Subjects: ${params.subjects.join(', ')}
Available Daily Study Hours: ${params.dailyHours} hours/day (NEVER exceed ${params.dailyHours} hours in a single day!)
Exam Dates: ${params.examDates.map((e) => `${e.subject}: ${e.date || 'No date specified'}`).join('; ')}
Difficult Subjects requiring extra attention: ${params.difficultSubjects.length ? params.difficultSubjects.join(', ') : 'None marked'}
Preferred Study Time Window: ${params.preferredTime}
Break Preference: ${params.breakPreference}

Rules for realism:
- Do NOT schedule 12+ hour marathons or skip breaks. Respect the ${params.dailyHours}h/day cap strictly.
- Prioritize subjects with closer exam dates and those marked as difficult using spaced repetition.
- Provide a concrete today's daily schedule block-by-block aligned to "${params.preferredTime}".
- Provide a balanced 7-day weekly overview (Monday–Sunday, including light review/rest buffer).
- Provide 3–5 spaced-repetition revision reminders.
- Generate 10–14 actionable checklist tasks spread across the week with realistic durations.`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are StudyMate AI, an academic coach specializing in cognitive science and realistic student time management.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overview: { type: Type.STRING },
            dailySchedule: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  timeSlot: { type: Type.STRING },
                  subject: { type: Type.STRING },
                  focus: { type: Type.STRING },
                  breakNote: { type: Type.STRING },
                },
                required: ['timeSlot', 'subject', 'focus', 'breakNote'],
              },
            },
            weeklySchedule: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  day: { type: Type.STRING },
                  primarySubject: { type: Type.STRING },
                  secondarySubject: { type: Type.STRING },
                  revisionFocus: { type: Type.STRING },
                  totalHours: { type: Type.NUMBER },
                },
                required: ['day', 'primarySubject', 'secondarySubject', 'revisionFocus', 'totalHours'],
              },
            },
            revisionReminders: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  when: { type: Type.STRING },
                  subject: { type: Type.STRING },
                  note: { type: Type.STRING },
                },
                required: ['when', 'subject', 'note'],
              },
            },
            tasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  day: { type: Type.STRING },
                  timeSlot: { type: Type.STRING },
                  subject: { type: Type.STRING },
                  task: { type: Type.STRING },
                  durationMinutes: { type: Type.INTEGER },
                  priority: { type: Type.STRING, description: 'high, medium, or normal' },
                },
                required: ['id', 'day', 'timeSlot', 'subject', 'task', 'durationMinutes', 'priority'],
              },
            },
          },
          required: ['overview', 'dailySchedule', 'weeklySchedule', 'revisionReminders', 'tasks'],
        },
      },
    }),
  );

  const parsed = JSON.parse((response.text ?? '{}').trim()) as GeneratedStudyPlan;
  return {
    ...parsed,
    tasks: (parsed.tasks ?? []).map((t, i) => ({
      ...t,
      id: t.id || `task-${i + 1}`,
      priority: t.priority === 'high' || t.priority === 'medium' ? t.priority : 'normal',
      completed: false,
    })),
  };
}

export interface FlashcardItem {
  id: string;
  front: string;
  back: string;
  hint: string;
  status: 'new' | 'learned' | 'needs_revision';
}

export async function generateFlashcards(params: {
  subject: string;
  topic: string;
  notes: string;
  count: number;
}): Promise<FlashcardItem[]> {
  const ai = getGeminiClient();
  const prompt = `Create ${params.count} active-recall flashcards for a college student.
Subject: ${params.subject}
Topic: ${params.topic}
Study Notes:
"""
${params.notes}
"""

Requirements:
- Each "front" should be a sharp, focused question or prompt (1-2 sentences max).
- Each "back" should be a clear, memorable answer (1-3 sentences).
- Each "hint" should be a brief memory cue without giving away the full answer.`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction:
          'You are StudyMate AI, a spaced-repetition flashcard designer. Create crisp, high-yield active-recall cards.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            cards: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  front: { type: Type.STRING },
                  back: { type: Type.STRING },
                  hint: { type: Type.STRING },
                },
                required: ['id', 'front', 'back', 'hint'],
              },
            },
          },
          required: ['cards'],
        },
      },
    }),
  );

  const parsed = JSON.parse((response.text ?? '{"cards":[]}').trim()) as {
    cards: Array<{ id: string; front: string; back: string; hint: string }>;
  };
  return (parsed.cards ?? []).map((c, idx) => ({
    ...c,
    id: c.id || `card-${idx + 1}`,
    status: 'new',
  }));
}
