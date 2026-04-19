import { describe, expect, it } from 'vitest';
import { initDb, pool } from '../../db.js';

describe('initDb', () => {
    it('creates the better_auth schema idempotently without throwing', async () => {
        // Called once already by global-setup migrations; a second call must
        // succeed because the SQL uses CREATE SCHEMA IF NOT EXISTS.
        await expect(initDb()).resolves.toBeUndefined();
    });

    it('pool is usable after initDb', async () => {
        await initDb();
        const result = await pool.query<{ answer: number }>('SELECT 1 AS answer');
        expect(result.rows[0]?.answer).toBe(1);
    });
});
