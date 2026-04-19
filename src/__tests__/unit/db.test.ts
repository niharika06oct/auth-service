import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('db module', () => {
    beforeEach(() => {
        vi.resetModules();
    });

    it('logs when setting the search_path on a new connection fails', async () => {
        const eventHandlers = new Map<string, (...args: any[]) => void>();
        const poolInstance = {
            on: vi.fn((event: string, handler: (...args: any[]) => void) => {
                eventHandlers.set(event, handler);
                return poolInstance;
            }),
            connect: vi.fn(),
        };
        const PoolMock = vi.fn(function Pool() {
            return poolInstance;
        });
        const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

        vi.doMock('pg', () => ({
            Pool: PoolMock,
        }));
        vi.doMock('../../lib/env.js', () => ({
            env: {
                DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
            },
        }));

        await import('../../db.js');

        const connectHandler = eventHandlers.get('connect');
        const failure = new Error('search_path failed');
        connectHandler?.({
            query: vi.fn(() => Promise.reject(failure)),
        });
        await Promise.resolve();

        expect(errorSpy).toHaveBeenCalledWith('Failed to set search_path on new connection:', failure);
    });

    it('logs unexpected pool errors', async () => {
        const eventHandlers = new Map<string, (...args: any[]) => void>();
        const poolInstance = {
            on: vi.fn((event: string, handler: (...args: any[]) => void) => {
                eventHandlers.set(event, handler);
                return poolInstance;
            }),
            connect: vi.fn(),
        };
        const PoolMock = vi.fn(function Pool() {
            return poolInstance;
        });
        const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

        vi.doMock('pg', () => ({
            Pool: PoolMock,
        }));
        vi.doMock('../../lib/env.js', () => ({
            env: {
                DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
            },
        }));

        await import('../../db.js');

        const failure = new Error('socket closed');
        eventHandlers.get('error')?.(failure);

        expect(errorSpy).toHaveBeenCalledWith('Unexpected pg pool error:', failure);
    });

    it('creates the better_auth schema and releases the client', async () => {
        const query = vi.fn(async () => ({}));
        const release = vi.fn();
        const client = { query, release };
        const poolInstance = {
            on: vi.fn(() => poolInstance),
            connect: vi.fn(async () => client),
        };
        const PoolMock = vi.fn(function Pool() {
            return poolInstance;
        });
        const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

        vi.doMock('pg', () => ({
            Pool: PoolMock,
        }));
        vi.doMock('../../lib/env.js', () => ({
            env: {
                DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
            },
        }));

        const { initDb } = await import('../../db.js');

        await initDb();

        expect(query).toHaveBeenCalledWith('CREATE SCHEMA IF NOT EXISTS better_auth');
        expect(release).toHaveBeenCalledTimes(1);
        expect(logSpy).toHaveBeenCalledWith('PostgreSQL schema `better_auth` ready');
    });
});
