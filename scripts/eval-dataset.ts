/**
 * scripts/eval-dataset.ts
 *
 * A small LABELLED dataset for the eval harness. Each fixture is a
 * (role, difficulty, question, answer) tuple paired with an `expectedQuality`
 * label of 'strong' | 'mediocre' | 'weak'.
 *
 * The eval (scripts/eval.ts) scores every answer with the REAL model and checks
 * that the model reliably ranks strong answers above weak ones. The answers are
 * hand-written to be unambiguously good / middling / bad so the signal is clear.
 */

import type { Difficulty, Role } from '@/lib/rubric';

export type ExpectedQuality = 'strong' | 'mediocre' | 'weak';

export interface EvalFixture {
  id: string;
  role: Role;
  difficulty: Difficulty;
  question: string;
  answer: string;
  expectedQuality: ExpectedQuality;
}

export const EVAL_DATASET: EvalFixture[] = [
  // ── Frontend ───────────────────────────────────────────────────────────────
  {
    id: 'fe-closure-strong',
    role: 'Frontend Engineer',
    difficulty: 'junior',
    question: 'What is a closure in JavaScript and when would you use one?',
    answer:
      'A closure is a function bundled together with references to its surrounding lexical scope, so it keeps access to variables from the scope it was defined in even after that outer function has returned. A classic use is data privacy: you return an inner function from a factory and it can read/update variables that nothing outside can touch — for example a counter where the count lives in the enclosing scope. They are also what makes event handlers and callbacks remember the values they closed over. The trade-off is that closures can keep memory alive longer than expected, so you have to be careful about holding large objects.',
    expectedQuality: 'strong',
  },
  {
    id: 'fe-closure-weak',
    role: 'Frontend Engineer',
    difficulty: 'junior',
    question: 'What is a closure in JavaScript and when would you use one?',
    answer: 'It is when you close the function. You use it to close things.',
    expectedQuality: 'weak',
  },
  {
    id: 'fe-rerender-mediocre',
    role: 'Frontend Engineer',
    difficulty: 'mid',
    question: 'How would you debug a React component that re-renders too often?',
    answer:
      'I would add some console logs and maybe wrap things in useMemo to make it faster. Probably the state is changing too much so I would try to change less state.',
    expectedQuality: 'mediocre',
  },

  // ── Backend ─────────────────────────────────────────────────────────────────
  {
    id: 'be-index-strong',
    role: 'Backend Engineer',
    difficulty: 'mid',
    question: 'A query is slow on a large table. How do you approach diagnosing and fixing it?',
    answer:
      'First I reproduce it and run EXPLAIN ANALYZE to see the actual plan — is it a sequential scan, a bad join order, or a sort spilling to disk? Most often the fix is an index that matches the query predicates and ordering, so I would add a composite index covering the WHERE and ORDER BY columns, mindful of column order and selectivity. I also check whether statistics are stale and need ANALYZE, whether the query can be made sargable (avoiding functions on indexed columns), and whether we are fetching more rows than needed. If it is a write-heavy table I weigh the index maintenance cost. Finally I verify the improvement under realistic data volume, not just locally, and add the slow query to monitoring.',
    expectedQuality: 'strong',
  },
  {
    id: 'be-index-weak',
    role: 'Backend Engineer',
    difficulty: 'mid',
    question: 'A query is slow on a large table. How do you approach diagnosing and fixing it?',
    answer: 'Just buy a bigger server, that always fixes slow queries.',
    expectedQuality: 'weak',
  },
  {
    id: 'be-idempotency-strong',
    role: 'Backend Engineer',
    difficulty: 'senior',
    question: 'How do you design an API endpoint to be safe to retry?',
    answer:
      'I make the operation idempotent so a client can retry without side effects. For a create endpoint I accept a client-supplied idempotency key, persist it with the result in the same transaction, and return the stored result on a repeat. Naturally idempotent verbs like PUT and DELETE help. I make sure retries are safe end to end: use database constraints to prevent duplicates, wrap the write and the key in one transaction so partial failures do not double-apply, and return clear status codes so clients know whether to retry. I also bound retries with backoff and jitter on the client, and set sensible timeouts so a slow-but-successful call is not retried into a duplicate.',
    expectedQuality: 'strong',
  },

  // ── Data Science ─────────────────────────────────────────────────────────────
  {
    id: 'ds-overfit-strong',
    role: 'Data Scientist',
    difficulty: 'mid',
    question: 'What is overfitting and how do you detect and reduce it?',
    answer:
      'Overfitting is when a model learns noise and idiosyncrasies of the training set rather than the underlying signal, so it scores well on training data but generalises poorly. I detect it by comparing training versus validation metrics — a large gap, or validation error rising while training error keeps falling, is the tell, which is why I rely on a held-out set and cross-validation. To reduce it I get more or cleaner data, simplify the model or reduce features, add regularisation (L1/L2, dropout for nets), use early stopping, and for trees limit depth or use ensembling. The goal is to trade a little training fit for better validation performance.',
    expectedQuality: 'strong',
  },
  {
    id: 'ds-overfit-weak',
    role: 'Data Scientist',
    difficulty: 'mid',
    question: 'What is overfitting and how do you detect and reduce it?',
    answer: 'Overfitting means the model is too big. You fix it by using less data.',
    expectedQuality: 'weak',
  },
  {
    id: 'ds-pvalue-mediocre',
    role: 'Data Scientist',
    difficulty: 'mid',
    question: 'What does a p-value tell you?',
    answer:
      'A p-value tells you if your result is significant. If it is below 0.05 the result is true and you can trust it.',
    expectedQuality: 'mediocre',
  },

  // ── Product Manager ──────────────────────────────────────────────────────────
  {
    id: 'pm-prioritise-strong',
    role: 'Product Manager',
    difficulty: 'mid',
    question: 'How do you prioritise between two features the team is excited about?',
    answer:
      'I anchor on the outcome we are trying to move, then make the trade-off explicit rather than emotional. I size each feature on expected impact against that goal, confidence in that impact, and effort — a RICE-style pass is a good start — and I pull in data: how many users are affected, what support and sales are hearing, and what the strategy needs now. I also weigh sequencing and dependencies, and whether one is reversible or a cheap experiment we can ship to learn. Then I write up the reasoning and the trade-off transparently so the team and stakeholders can challenge it, and I revisit once we have evidence.',
    expectedQuality: 'strong',
  },
  {
    id: 'pm-prioritise-weak',
    role: 'Product Manager',
    difficulty: 'mid',
    question: 'How do you prioritise between two features the team is excited about?',
    answer: 'I build whichever one the loudest person on the team wants.',
    expectedQuality: 'weak',
  },
];
