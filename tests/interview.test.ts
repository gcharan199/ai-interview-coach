import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the ONLY module that touches the Gemini SDK. Because every other module
// goes through lib/gemini, this is the single seam needed to test offline.
vi.mock('@/lib/gemini', () => ({
  generateText: vi.fn(),
  generateStructured: vi.fn(),
  getModel: vi.fn(() => 'mock-model'),
}));

import { generateText, generateStructured } from '@/lib/gemini';
import { generateQuestion, scoreAnswer } from '@/lib/interview';

const mockText = vi.mocked(generateText);
const mockStructured = vi.mocked(generateStructured);

beforeEach(() => {
  vi.clearAllMocks();
});

describe('generateQuestion', () => {
  it('returns the model text, trimmed', async () => {
    mockText.mockResolvedValue('  Explain the difference between TCP and UDP.  ');
    const q = await generateQuestion({
      role: 'Backend Engineer',
      difficulty: 'mid',
      history: [],
    });
    expect(q).toBe('Explain the difference between TCP and UDP.');
    expect(mockText).toHaveBeenCalledOnce();
  });

  it('strips wrapping quotes the model sometimes adds', async () => {
    mockText.mockResolvedValue('"What is a closure?"');
    const q = await generateQuestion({
      role: 'Frontend Engineer',
      difficulty: 'junior',
      history: [],
    });
    expect(q).toBe('What is a closure?');
  });
});

describe('scoreAnswer', () => {
  it('normalises the structured response and adds an overall', async () => {
    mockStructured.mockResolvedValue({
      scores: { correctness: 8, depth: 6, clarity: 8, communication: 6 },
      feedback: 'Good answer.',
      idealAnswer: 'Ideal.',
      followUp: 'And then?',
      band: 'Strong',
    });
    const result = await scoreAnswer({
      role: 'Data Scientist',
      difficulty: 'mid',
      question: 'q',
      answer: 'a',
    });
    expect(result.overall).toBe(7);
    expect(result.band).toBe('Strong');
    expect(result.scores.depth).toBe(6);
  });

  it('repairs a malformed/partial structured response rather than throwing', async () => {
    // Model returned out-of-range scores and an invalid band, missing prose.
    mockStructured.mockResolvedValue({
      scores: { correctness: 50, depth: -1, clarity: 7 },
      band: 'Nonsense',
    });
    const result = await scoreAnswer({
      role: 'Backend Engineer',
      difficulty: 'senior',
      question: 'q',
      answer: 'a',
    });
    expect(result.scores.correctness).toBe(10);
    expect(result.scores.depth).toBe(0);
    expect(result.scores.communication).toBe(0); // missing → 0
    expect(['Needs Work', 'Developing', 'Solid', 'Strong', 'Exceptional']).toContain(
      result.band,
    );
    expect(result.feedback.length).toBeGreaterThan(0);
  });

  it('propagates errors from the Gemini layer', async () => {
    mockStructured.mockRejectedValue(new Error('Gemini returned malformed JSON'));
    await expect(
      scoreAnswer({ role: 'Backend Engineer', difficulty: 'mid', question: 'q', answer: 'a' }),
    ).rejects.toThrow('malformed JSON');
  });
});
