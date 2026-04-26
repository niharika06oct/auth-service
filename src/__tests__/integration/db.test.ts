import { describe, expect, it } from 'vitest';
import { pool } from '../../db.js';

describe('db', () => {
    it('has the better_auth schema created by global setup', async () => {
        const result = await pool.query<{ exists: boolean }>(
            "SELECT EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = 'better_auth')"
        );

        expect(result.rows[0]?.exists).toBe(true);
    });

    it('pool is usable', async () => {
        const result = await pool.query<{ answer: number }>('SELECT 1 AS answer');
        expect(result.rows[0]?.answer).toBe(1);
    });
});
