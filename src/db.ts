import { Pool } from 'pg';
import { env } from './lib/env.js';

export const pool = new Pool({
    connectionString: env.DATABASE_URL,
    max: 20,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 2_000,
});

// In production/dev, scope every connection to the dedicated better_auth schema.
// In test mode (Testcontainers), the database is throwaway so the default public
// schema is fine — and avoids Postgres type conflicts during migration.
// if (env.NODE_ENV !== 'test') {
pool.on('connect', (client) => {
    client.query('SET search_path TO better_auth, public').catch((err: unknown) => {
        /* v8 ignore next */
        console.error('Failed to set search_path on new connection:', err);
    });
});

pool.on('error', (err) => {
    /* v8 ignore next */
    console.error('Unexpected pg pool error:', err);
});

/**
 * Creates the `better_auth` PostgreSQL schema if it does not yet exist.
 * Must be called once on startup before Better Auth runs any queries.
 */
export async function initDb(): Promise<void> {
    const client = await pool.connect();
    try {
        await client.query('CREATE SCHEMA IF NOT EXISTS better_auth');
        console.log('PostgreSQL schema `better_auth` ready');
    } finally {
        client.release();
    }
}
