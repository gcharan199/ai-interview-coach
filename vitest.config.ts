import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: {
    alias: {
      // Match the tsconfig "@/*" path alias so imports work in tests.
      '@': fileURLToPath(new URL('./', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // Unit tests must never reach the network or need a key.
    env: {
      GEMINI_API_KEY: '',
    },
  },
});
