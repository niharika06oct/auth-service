import { serve } from '@hono/node-server';
import { app } from './app.js';
import { initDb } from './db.js';
import { env } from './lib/env.js';

async function start(): Promise<void> {
    await initDb();

    serve({ fetch: app.fetch, port: env.PORT }, () => {
        console.log(`Auth service listening on http://localhost:${env.PORT}`);
        console.log(`  OpenAPI docs: http://localhost:${env.PORT}/api/auth/reference`);
        console.log(`  Health:       http://localhost:${env.PORT}/health`);
    });
}

start().catch((err) => {
    console.error('Fatal: failed to start auth service:', err);
    process.exit(1);
});
