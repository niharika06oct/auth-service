import { defineConfig } from 'vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import tailwindcss from '@tailwindcss/vite';
import viteReact from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';
import { compression } from 'vite-plugin-compression2';

export default defineConfig({
    server: {
        port: 3001,
        proxy: {
            // Mirrors the production reverse proxy:
            //   /api/auth/*  →  auth-service
            //   /_a/g/*      →  www.google-analytics.com (GA4 collect)
            //   /_a/gtag/*   →  www.googletagmanager.com (gtag.js)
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
            // Order matters: Vite matches by URL.startsWith(key), so `/_a/gtag`
            // must precede `/_a/g/` (which is *also* a prefix of `/_a/gtag` if
            // we drop the trailing slash). The trailing slash on `/_a/g/` keeps
            // the collect rule from swallowing gtag.js requests.
            '/_a/gtag': {
                target: 'https://www.googletagmanager.com',
                changeOrigin: true,
                rewrite: (p) => p.replace(/^\/_a/, ''),
                cookieDomainRewrite: '',
                cookiePathRewrite: '',
            },
            '/_a/g/': {
                target: 'https://www.google-analytics.com',
                changeOrigin: true,
                rewrite: (p) => p.replace(/^\/_a\/g/, ''),
                cookieDomainRewrite: '',
                cookiePathRewrite: '',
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
