/**
 * lib/prompts.ts
 *
 * Pure prompt-builder functions. No I/O, no SDK imports — just strings in,
 * strings out — so they are trivially unit-testable and easy to iterate on.
 *
 * Two prompts:
 *   - buildQuestionPrompt: generate the NEXT interview question.
 *   - buildScorePrompt:    score a candidate's answer against the rubric.
 */

import {
  SCORE_DIMENSIONS,
  BANDS,
  type Difficulty,
  type Role,
} from './rubric';

/** A prior question/answer turn, used to avoid repetition + add continuity. */
export interface QAHistoryItem {
  question: string;
  answer: string;
}

/** Per-difficulty calibration so "senior" questions actually feel senior. */
const DIFFICULTY_GUIDANCE: Record<Difficulty, string> = {
  junior:
    'Target someone with 0–2 years of experience. Focus on fundamentals and core concepts. Keep it concrete and answerable in a few minutes.',
  mid:
    'Target someone with 2–5 years of experience. Expect working knowledge of trade-offs, debugging, and real-world constraints.',
  senior:
    'Target someone with 5+ years of experience. Probe system design, scalability, leadership, judgement, and the "why" behind decisions.',
};

const QUESTION_LIMIT = 600;

/**
 * Build the prompt that asks the model for a single, fresh interview question.
 * Prior Q&A is included so the model avoids repeats and can build on threads.
 */
export function buildQuestionPrompt(input: {
  role: Role;
  difficulty: Difficulty;
  history: QAHistoryItem[];
}): string {
  const { role, difficulty, history } = input;

  const historyBlock =
    history.length === 0
      ? 'This is the first question of the interview.'
      : [
          'Questions already asked in this session (do NOT repeat or closely paraphrase these):',
          ...history.map((h, i) => `  ${i + 1}. ${h.question}`),
        ].join('\n');

  return [
    `You are an experienced technical interviewer conducting a mock interview for a "${role}" position.`,
    `Difficulty level: ${difficulty.toUpperCase()}.`,
    DIFFICULTY_GUIDANCE[difficulty],
    '',
    historyBlock,
    '',
    'Ask exactly ONE interview question now. Requirements:',
    `- It must be appropriate for a ${role} at the ${difficulty} level.`,
    '- It must be genuinely different from anything already asked.',
    '- It must be a single, self-contained question (no preamble, no "Sure!", no numbering).',
    '- It should be open-ended enough to reveal depth, but answerable in 2–4 minutes.',
    `- Keep it under ${QUESTION_LIMIT} characters.`,
    '',
    'Return ONLY the question text itself — no quotes, no labels, no extra commentary.',
  ].join('\n');
}

/**
 * Build the prompt that asks the model to score one answer. The expected JSON
 * shape is enforced separately via Gemini's responseSchema; this prompt
 * supplies the rubric, calibration, and the actual content to grade.
 */
export function buildScorePrompt(input: {
  role: Role;
  difficulty: Difficulty;
  question: string;
  answer: string;
}): string {
  const { role, difficulty, question, answer } = input;

  const rubricLines = SCORE_DIMENSIONS.map(
    (d) => `- ${d.label} (0–10): ${d.description}`,
  ).join('\n');

  // A blank/near-blank answer is a common edge case — call it out explicitly so
  // the model doesn't hallucinate a generous score for an empty string.
  const answerIsEmpty = answer.trim().length === 0;
  const emptyNote = answerIsEmpty
    ? '\nNOTE: The candidate gave no answer (or only whitespace). Score accordingly — this should land at the bottom of every dimension.'
    : '';

  return [
    `You are a strict but fair technical interviewer grading a candidate's answer for a "${role}" role at the ${difficulty} level.`,
    `Calibrate to the ${difficulty} level: ${DIFFICULTY_GUIDANCE[difficulty]}`,
    '',
    'Score the answer on each of these four dimensions, 0 (poor) to 10 (excellent):',
    rubricLines,
    '',
    `Choose an overall band from: ${BANDS.join(', ')}.`,
    'Be calibrated and discriminating: reserve high scores for genuinely strong answers and do not be generous to vague, incorrect, or evasive ones. A confidently-stated wrong answer should score low on Correctness.',
    emptyNote,
    '',
    '--- QUESTION ---',
    question,
    '',
    '--- CANDIDATE ANSWER ---',
    answerIsEmpty ? '(no answer provided)' : answer,
    '',
    'Respond with the structured JSON object described by the schema: per-dimension scores, concise actionable feedback, a short ideal-answer summary, one follow-up question, and the overall band.',
  ].join('\n');
}
