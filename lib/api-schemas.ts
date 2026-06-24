/**
 * lib/api-schemas.ts
 *
 * Zod schemas for the API route request bodies. Shared by the route handlers
 * and their unit tests so request validation is covered without spinning up a
 * server.
 */

import { z } from 'zod';
import { DIFFICULTIES, ROLES } from './rubric';

const roleSchema = z.enum(ROLES);
const difficultySchema = z.enum(DIFFICULTIES);

export const QuestionRequestSchema = z.object({
  role: roleSchema,
  difficulty: difficultySchema,
  history: z
    .array(
      z.object({
        question: z.string(),
        answer: z.string(),
      }),
    )
    .max(50)
    .default([]),
});
export type QuestionRequest = z.infer<typeof QuestionRequestSchema>;

export const ScoreRequestSchema = z.object({
  role: roleSchema,
  difficulty: difficultySchema,
  question: z.string().min(1, 'A question is required.'),
  // An empty answer is valid input — it represents a skipped question and is
  // scored as such. We only cap the length to avoid abusive payloads.
  answer: z.string().max(20_000),
});
export type ScoreRequest = z.infer<typeof ScoreRequestSchema>;
