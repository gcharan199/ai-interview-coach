/**
 * lib/interview.ts
 *
 * The application "service layer" that sits between the HTTP route handlers and
 * the Gemini wrapper. Keeping orchestration here (rather than inline in
 * `route.ts`) means the same logic is exercised by unit tests with a mocked
 * `lib/gemini`, and the route handlers stay thin.
 */

import { generateText, generateStructured } from './gemini';
import { buildQuestionPrompt, buildScorePrompt, type QAHistoryItem } from './prompts';
import {
  normalizeScore,
  overallScore,
  GEMINI_SCORE_SCHEMA,
  type Difficulty,
  type Role,
  type ScoreResult,
} from './rubric';

/** A scored answer enriched with its derived overall number, ready for the UI. */
export interface ScoredAnswer extends ScoreResult {
  overall: number;
}

/** Generate the next interview question for a role/difficulty given prior Q&A. */
export async function generateQuestion(input: {
  role: Role;
  difficulty: Difficulty;
  history: QAHistoryItem[];
}): Promise<string> {
  const prompt = buildQuestionPrompt(input);
  const question = await generateText(prompt);
  // Strip stray wrapping quotes the model occasionally adds.
  return question.replace(/^["']|["']$/g, '').trim();
}

/** Score a single answer, returning a validated, UI-ready result. */
export async function scoreAnswer(input: {
  role: Role;
  difficulty: Difficulty;
  question: string;
  answer: string;
}): Promise<ScoredAnswer> {
  const prompt = buildScorePrompt(input);
  const raw = await generateStructured(prompt, GEMINI_SCORE_SCHEMA);
  const result = normalizeScore(raw);
  return { ...result, overall: overallScore(result.scores) };
}
