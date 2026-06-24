/**
 * lib/client-api.ts
 *
 * Browser-side fetch helpers for the two API routes. Centralised so components
 * don't hand-roll fetch calls and error handling is consistent.
 */

import type { QAHistoryItem } from './prompts';
import type { ScoredAnswer } from './interview';
import type { Difficulty, Role } from './rubric';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    let message = `Request failed (${res.status}).`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) message = data.error;
    } catch {
      // non-JSON error body — keep the default message
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export function fetchQuestion(input: {
  role: Role;
  difficulty: Difficulty;
  history: QAHistoryItem[];
}): Promise<{ question: string }> {
  return postJson('/api/interview/question', input);
}

export function fetchScore(input: {
  role: Role;
  difficulty: Difficulty;
  question: string;
  answer: string;
}): Promise<ScoredAnswer> {
  return postJson('/api/interview/score', input);
}
