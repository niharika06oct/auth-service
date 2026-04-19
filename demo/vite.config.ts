import { defineConfig } from 'vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import tailwindcss from '@tailwindcss/vite';
import viteReact from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
    server: {
        port: 3001,
        proxy: {
            // Mirrors the production reverse proxy:
            //   /api/auth/*  →  auth-service
            //   /*           →  this app (Vite)
            // Requests are same-origin from the browser's perspective, so cookies
            // are first-party and no CORS configuration is needed on either side.
            '/api/auth': {
                target: process.env.VITE_AUTH_URL ?? 'http://localhost:4000',
                changeOrigin: true,
                headers: {
                    // Simulate the production reverse-proxy behaviour so the
                    // requireRegisteredHost guard can identify the tenant.
                    'X-Forwarded-Host': 'localhost:3001',
                },
            },
        },
    },
    plugins: [tanstackStart(), viteReact(), tailwindcss(), tsconfigPaths()],
});
