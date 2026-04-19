import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        name: 'integration',
        include: ['src/__tests__/integration/**/*.test.ts'],
        environment: 'node',
        globals: true,
        testTimeout: 30_000,
        hookTimeout: 120_000,

        // Starts Testcontainers, sets env vars, and runs Better Auth migrations in
        // the parent process before any worker is forked. Workers inherit process.env
        // via fork(), so the production pool in src/db.ts gets the right URL.
        globalSetup: './vitest.global-setup.ts',

        env: {
            NODE_ENV: 'test',
            BETTER_AUTH_SECRET: 'integration-test-secret-that-is-at-least-32-chars',
            BETTER_AUTH_URL: 'http://localhost:4000',
            // DATABASE_URL is intentionally absent — globalSetup sets it in the parent
            // process and the worker fork inherits it automatically.
            AUTH_SERVICE_API_KEY: 'integration-test-service-key-that-is-32-chars',
            AUTO_BIND_ORGS: 'autobind.example.com,company1.com,company2.com',
            // Platform-level Google OAuth fallback credentials for tests
            GOOGLE_CLIENT_ID: 'test-google-client-id',
            GOOGLE_CLIENT_SECRET: 'test-google-client-secret',
        },

        // All integration test files run sequentially in a single worker so they
        // share one database without inter-file races.
        pool: 'forks',
        singleFork: true,

        coverage: {
            provider: 'v8',
            reporter: ['text', 'json'],
            include: ['src/**/*.ts'],
            exclude: ['src/__tests__/**', 'src/index.ts', 'src/types.ts'],
        },
    },
});
