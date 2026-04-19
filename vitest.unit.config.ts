import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        name: 'unit',
        include: ['src/__tests__/unit/**/*.test.ts'],
        environment: 'node',
        globals: true,
        testTimeout: 5_000,
        coverage: {
            provider: 'v8',
            reporter: ['text', 'json', 'html'],
            include: ['src/**/*.ts'],
            exclude: ['src/__tests__/**', 'src/index.ts', 'src/types.ts'],
        },
    },
});
