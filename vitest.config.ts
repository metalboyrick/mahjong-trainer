import { defineConfig } from 'vitest/config';

// Engine tests are framework-free and run in node — no React plugin needed.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    globals: false,
  },
});
