import { defineConfig } from 'vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import tailwindcss from '@tailwindcss/vite';
import viteReact from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';
import { compression } from 'vite-plugin-compression2';

export default defineConfig({
    build: {
        rollupOptions: {
            output: {
                experimentalMinChunkSize: 10_000,
                manualChunks(id) {
                    if (id.includes('/lucide-react/')) return 'lucide';
                },
            },
        },
    },
    server: {
        port: 3001,
        proxy: {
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
    plugins: [
        tanstackStart(),
        viteReact(),
        tailwindcss(),
        tsconfigPaths(),
        // Emit `.br` and `.gz` siblings for JS/CSS/SVG/JSON. The runtime
        // (scripts/start.mjs) negotiates Accept-Encoding and serves the matching
        // sibling — pre-compression at build time means zero CPU per request,
        // and brotli at level 11 ships ~20% smaller than gzip. Already-compressed
        // formats (woff2/png/jpg) are skipped: they don't shrink further.
        compression({
            algorithms: ['brotliCompress', 'gzip'],
            include: [/\.(js|mjs|css|html|svg|json|map)$/],
            threshold: 1024,
            deleteOriginalAssets: false,
        }),
    ],
});
