import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        passWithNoTests: true,
        projects: ['./vitest.unit.config.ts', './vitest.integration.config.ts'],
        coverage: {
            provider: 'v8',
            reporter: ['text', 'json', 'html'],
            include: ['src/**/*.ts'],
            exclude: ['src/__tests__/**', 'src/index.ts', 'src/types.ts'],
        },
    },
});
