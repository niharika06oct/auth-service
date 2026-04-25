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
            // Mirrors the production reverse proxy (see src/server.ts):
            //   /api/auth/*  →  auth-service
            //   /_p/s.js     →  www.googletagmanager.com/gtag/js   (gtag bootstrap)
            //   /_p/m/*      →  www.google-analytics.com/*         (GA4 beacons)
            //   /_p/flp/*    →  firebaselogging-pa.googleapis.com  (Performance firelog)
            //   /_p/fl/*     →  firebaselogging.googleapis.com     (Performance v0cc/log)
            //   /*           →  this app (Vite)
            // Same-origin from the browser's perspective → first-party cookies,
            // no CORS, and adblock filters that target google domains can't drop
            // the requests. Path names are deliberately neutral: uBlock's
            // default lists pattern-match `/gtag/js?id=` and `/g/collect`
            // regardless of host.
            '/api/auth': {
                target: process.env.VITE_AUTH_URL ?? 'http://localhost:4000',
                changeOrigin: true,
                headers: {
                    // Simulate the production reverse-proxy behaviour so the
                    // requireRegisteredHost guard can identify the tenant.
                    'X-Forwarded-Host': 'localhost:3001',
                },
            },
            // Order matters: Vite matches by URL.startsWith(key) and iterates
            // in declaration order. Most-specific routes first.
            //   `/_p/s.js`   exact path for the gtag bootstrap script
            //   `/_p/flp/`   must precede `/_p/fl/` (the latter is its prefix)
            //   `/_p/fl/`
            //   `/_p/m/`
            '/_p/s.js': {
                target: 'https://www.googletagmanager.com',
                changeOrigin: true,
                rewrite: () => '/gtag/js',
                cookieDomainRewrite: '',
                cookiePathRewrite: '',
            },
            '/_p/flp/': {
                target: 'https://firebaselogging-pa.googleapis.com',
                changeOrigin: true,
                rewrite: (p) => p.replace(/^\/_p\/flp/, ''),
                cookieDomainRewrite: '',
                cookiePathRewrite: '',
            },
            '/_p/fl/': {
                target: 'https://firebaselogging.googleapis.com',
                changeOrigin: true,
                rewrite: (p) => p.replace(/^\/_p\/fl/, ''),
                cookieDomainRewrite: '',
                cookiePathRewrite: '',
            },
            '/_p/m/': {
                target: 'https://www.google-analytics.com',
                changeOrigin: true,
                rewrite: (p) => p.replace(/^\/_p\/m/, ''),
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
