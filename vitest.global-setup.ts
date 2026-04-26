import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { Pool } from 'pg';

let container: StartedPostgreSqlContainer;

/**
 * Starts a Testcontainers Postgres instance, sets env vars, and runs
 * Better Auth schema migrations — all in the parent process before any
 * test worker is forked.
 *
 * Workers inherit process.env via fork(), so the production pool and auth
 * instance in src/db.ts and src/auth.ts connect to the test database
 * automatically. Migrations only run here (once), not per test file.
 */
export async function setup(): Promise<void> {
    container = await new PostgreSqlContainer('postgres:16-alpine')
        .withDatabase('auth_test')
        .withUsername('auth_test')
        .withPassword('auth_test')
        .start();

    // Set env vars BEFORE importing auth modules so env.ts validation passes.
    // These must match vitest.integration.config.ts → test.env.
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL = container.getConnectionUri();
    process.env.BETTER_AUTH_SECRET = 'integration-test-secret-that-is-at-least-32-chars';
    process.env.BETTER_AUTH_URL = 'http://localhost:4000';
    process.env.AUTH_SERVICE_API_KEY = 'integration-test-service-key-that-is-32-chars';
    // Platform-level Google OAuth credentials used when no per-org config exists.
    process.env.GOOGLE_CLIENT_ID = 'test-google-client-id';
    process.env.GOOGLE_CLIENT_SECRET = 'test-google-client-secret';

    const setupPool = new Pool({ connectionString: process.env.DATABASE_URL });
    try {
        await setupPool.query('CREATE SCHEMA IF NOT EXISTS better_auth');
    } finally {
        await setupPool.end();
    }

    // Dynamic import so modules see the env vars we just set.
    const { auth } = await import('./src/auth.js');
    const { getMigrations } = await import('better-auth/db/migration');

    const { runMigrations } = await getMigrations(auth.options);
    await runMigrations();

    // Close the pool created by this import — the worker will create its own.
    const { pool } = await import('./src/db.js');
    await pool.end();
}

export async function teardown(): Promise<void> {
    await container?.stop();
}
