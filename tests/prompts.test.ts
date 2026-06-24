import { describe, it, expect } from 'vitest';
import { buildQuestionPrompt, buildScorePrompt } from '@/lib/prompts';

describe('buildQuestionPrompt', () => {
  it('includes the role and difficulty', () => {
    const prompt = buildQuestionPrompt({
      role: 'Backend Engineer',
      difficulty: 'senior',
      history: [],
    });
    expect(prompt).toContain('Backend Engineer');
    expect(prompt).toContain('SENIOR');
    expect(prompt).toContain('5+ years');
  });

  it('marks the first question when history is empty', () => {
    const prompt = buildQuestionPrompt({
      role: 'Frontend Engineer',
      difficulty: 'junior',
      history: [],
    });
    expect(prompt).toContain('first question');
  });

  it('lists prior questions and instructs not to repeat them', () => {
    const prompt = buildQuestionPrompt({
      role: 'Frontend Engineer',
      difficulty: 'mid',
      history: [
        { question: 'What is a closure?', answer: '...' },
        { question: 'Explain the event loop.', answer: '...' },
      ],
    });
    expect(prompt).toContain('What is a closure?');
    expect(prompt).toContain('Explain the event loop.');
    expect(prompt.toLowerCase()).toContain('do not repeat');
  });
});

describe('buildScorePrompt', () => {
  it('embeds the question and answer', () => {
    const prompt = buildScorePrompt({
      role: 'Data Scientist',
      difficulty: 'mid',
      question: 'What is overfitting?',
      answer: 'When a model memorises the training data.',
    });
    expect(prompt).toContain('What is overfitting?');
    expect(prompt).toContain('When a model memorises the training data.');
    expect(prompt).toContain('Data Scientist');
  });

  it('lists all four rubric dimensions', () => {
    const prompt = buildScorePrompt({
      role: 'Backend Engineer',
      difficulty: 'senior',
      question: 'q',
      answer: 'a',
    });
    for (const dim of ['Correctness', 'Depth', 'Clarity', 'Communication']) {
      expect(prompt).toContain(dim);
    }
  });

  it('flags empty answers explicitly so they are not scored generously', () => {
    const prompt = buildScorePrompt({
      role: 'Backend Engineer',
      difficulty: 'mid',
      question: 'q',
      answer: '   ',
    });
    expect(prompt).toContain('no answer');
    expect(prompt).toContain('bottom of every dimension');
  });
});
