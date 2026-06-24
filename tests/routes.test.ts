import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the Gemini seam so the route handlers run fully offline.
vi.mock('@/lib/gemini', () => ({
  generateText: vi.fn(),
  generateStructured: vi.fn(),
  getModel: vi.fn(() => 'mock-model'),
}));

import { generateText, generateStructured } from '@/lib/gemini';
import { POST as questionPost } from '@/app/api/interview/question/route';
import { POST as scorePost } from '@/app/api/interview/score/route';

const mockText = vi.mocked(generateText);
const mockStructured = vi.mocked(generateStructured);

function jsonRequest(body: unknown): Request {
  return new Request('http://localhost/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('POST /api/interview/question', () => {
  it('returns a generated question for a valid body', async () => {
    mockText.mockResolvedValue('What is event delegation?');
    const res = await questionPost(
      jsonRequest({ role: 'Frontend Engineer', difficulty: 'mid', history: [] }),
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as { question: string };
    expect(data.question).toBe('What is event delegation?');
  });

  it('defaults history to an empty array when omitted', async () => {
    mockText.mockResolvedValue('A question.');
    const res = await questionPost(
      jsonRequest({ role: 'Backend Engineer', difficulty: 'junior' }),
    );
    expect(res.status).toBe(200);
  });

  it('rejects an unknown role with 400', async () => {
    const res = await questionPost(
      jsonRequest({ role: 'Astronaut', difficulty: 'mid', history: [] }),
    );
    expect(res.status).toBe(400);
    expect(mockText).not.toHaveBeenCalled();
  });

  it('rejects an invalid difficulty with 400', async () => {
    const res = await questionPost(
      jsonRequest({ role: 'Backend Engineer', difficulty: 'wizard', history: [] }),
    );
    expect(res.status).toBe(400);
  });

  it('returns 400 for a non-JSON body', async () => {
    const req = new Request('http://localhost/api', {
      method: 'POST',
      body: 'not json',
    });
    const res = await questionPost(req);
    expect(res.status).toBe(400);
  });

  it('surfaces a 500 when the model layer throws', async () => {
    mockText.mockRejectedValue(new Error('Gemini returned an empty response.'));
    const res = await questionPost(
      jsonRequest({ role: 'Backend Engineer', difficulty: 'mid', history: [] }),
    );
    expect(res.status).toBe(500);
    const data = (await res.json()) as { error: string };
    expect(data.error).toContain('empty response');
  });
});

describe('POST /api/interview/score', () => {
  const validScore = {
    scores: { correctness: 7, depth: 6, clarity: 8, communication: 7 },
    feedback: 'Solid.',
    idealAnswer: 'Ideal.',
    followUp: 'Next?',
    band: 'Strong',
  };

  it('returns a normalised score for a valid body', async () => {
    mockStructured.mockResolvedValue(validScore);
    const res = await scorePost(
      jsonRequest({
        role: 'Data Scientist',
        difficulty: 'mid',
        question: 'What is regularisation?',
        answer: 'It penalises large weights.',
      }),
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as { overall: number; band: string };
    expect(data.overall).toBe(7);
    expect(data.band).toBe('Strong');
  });

  it('accepts an empty answer (a skipped question) and still scores it', async () => {
    mockStructured.mockResolvedValue({
      scores: { correctness: 0, depth: 0, clarity: 0, communication: 0 },
      feedback: 'No answer was given.',
      idealAnswer: 'Ideal.',
      followUp: 'Next?',
      band: 'Needs Work',
    });
    const res = await scorePost(
      jsonRequest({
        role: 'Backend Engineer',
        difficulty: 'mid',
        question: 'q',
        answer: '',
      }),
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as { overall: number };
    expect(data.overall).toBe(0);
  });

  it('rejects a missing question with 400', async () => {
    const res = await scorePost(
      jsonRequest({ role: 'Backend Engineer', difficulty: 'mid', answer: 'a' }),
    );
    expect(res.status).toBe(400);
    expect(mockStructured).not.toHaveBeenCalled();
  });
});
