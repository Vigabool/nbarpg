import { defineConfig } from 'vitest/config';

/** Root config for the tests only: the shared code's tests (tests/) and the game's (box-score-heroes/tests/). The game builds with its own config. */
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'tests/**/*.test.ts', 'box-score-heroes/tests/**/*.test.ts'],
    setupFiles: ['tests/setup.ts'],
  },
});
