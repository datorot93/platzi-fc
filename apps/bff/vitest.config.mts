import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/main.ts', 'src/generated/**', '**/prisma-*.ts', 'src/**/*.test.ts', 'src/**/*.module.ts'],
      thresholds: { lines: 70 },
    },
  },
});
