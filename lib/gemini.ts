/**
 * lib/gemini.ts
 *
 * The ONLY module in the codebase that imports the `@google/genai` SDK.
 * Everything else talks to Gemini through the two functions exported here, so
 * the SDK can be mocked in a single place during unit tests (see
 * `__mocks__`/vitest `vi.mock('@/lib/gemini')`).
 *
 * The API key is read from `process.env` and is therefore SERVER-SIDE ONLY.
 * This module is only ever imported by:
 *   - the API route handlers (which run with `runtime = 'nodejs'`), and
 *   - the offline eval script (`pnpm eval`), a plain Node process.
 * It must never be imported into a Client Component. (`@google/genai` is also
 * listed in `serverExternalPackages` so it is never bundled for the browser.)
 *
 * NB: we deliberately do NOT use the `server-only` import guard here, because
 * the eval script runs this module in a plain Node context where that guard
 * would throw. The server-side guarantee instead comes from the import graph
 * above plus the Next.js bundler config.
 */

import { GoogleGenAI, type Schema } from '@google/genai';

const DEFAULT_MODEL = 'gemini-2.5-flash';

/** Lazily-constructed singleton client (one per server process). */
let client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not set. Add it to your environment (see .env.example).',
    );
  }
  if (!client) {
    client = new GoogleGenAI({ apiKey });
  }
  return client;
}

/** The model id, configurable via env with a safe free-tier default. */
export function getModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
}

/**
 * Generate plain text from a single prompt. Used for question generation.
 * Returns the trimmed text, or throws if the model returns nothing usable.
 */
export async function generateText(prompt: string): Promise<string> {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: getModel(),
    contents: prompt,
    config: {
      temperature: 0.9, // a little variety so questions don't feel canned
      maxOutputTokens: 512,
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error('Gemini returned an empty response.');
  }
  return text;
}

/**
 * Generate a structured JSON object, constrained by an OpenAPI-style schema.
 * Returns the RAW parsed JSON (an `unknown`); callers are expected to validate
 * it (e.g. via `normalizeScore`). Used for answer scoring.
 */
export async function generateStructured(
  prompt: string,
  schema: Schema,
): Promise<unknown> {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: getModel(),
    contents: prompt,
    config: {
      // Deterministic-ish grading: low temperature for stable scores.
      temperature: 0.2,
      responseMimeType: 'application/json',
      responseSchema: schema,
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error('Gemini returned an empty structured response.');
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new Error('Gemini returned malformed JSON for a structured request.');
  }
}
