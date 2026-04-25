// Production runner for the TanStack Start build output.
//
// `vite build` emits two trees:
//   dist/client/  — browser assets (hashed JS/CSS under /assets/*)
//   dist/server/  — server.js exporting a `{ fetch }` handler
//
// In a typical deploy, `dist/client/` is served by a CDN or platform static
// host. For a Node/K8s deploy we serve them ourselves: this runner intercepts
// `/assets/*` and streams from disk, falling through to the SSR fetch handler
// for everything else. Static is a deploy-platform concern, so it lives here
// rather than in src/server.ts.
//
// K8s-ready: respects $PORT, drains in-flight requests on SIGTERM, and force-
// exits if drain exceeds the grace window (must be <
// terminationGracePeriodSeconds in the pod spec, default 30s).
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createBrotliCompress, createGzip, constants as zlibConstants } from 'node:zlib';
import { serve } from '@hono/node-server';
import handler from '../dist/server/server.js';

const port = Number(process.env.PORT ?? 3100);
const shutdownTimeoutMs = Number(process.env.SHUTDOWN_TIMEOUT_MS ?? 25_000);

const distRoot = resolve(fileURLToPath(import.meta.url), '../../dist/client');
const assetsRoot = join(distRoot, 'assets');

// Vite emits hashed filenames under /assets/, so they're safe to cache
// indefinitely. Anything else (HTML, probes, API) must not be cached at this
// layer — the fetch handler controls its own headers.
const IMMUTABLE_CACHE = 'public, max-age=31536000, immutable';

const MIME = {
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.ico': 'image/x-icon',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.otf': 'font/otf',
    '.map': 'application/json; charset=utf-8',
};

// Pre-compressed siblings emitted by vite-plugin-compression2. Order matters
// — brotli first so a client that accepts both gets the smaller payload.
const ENCODINGS = [
    { ext: '.br', token: 'br' },
    { ext: '.gz', token: 'gzip' },
];

function pickEncoding(acceptEncoding) {
    if (!acceptEncoding) return null;
    // We don't honor q-values — the spec allows preferring our own order when
    // multiple encodings are accepted, and brotli is always a win when offered.
    const accepted = new Set(
        acceptEncoding
            .toLowerCase()
            .split(',')
            .map((part) => part.split(';')[0].trim()),
    );
    return ENCODINGS.find((enc) => accepted.has(enc.token)) ?? null;
}

async function statOrNull(path) {
    try {
        return await stat(path);
    } catch {
        return null;
    }
}

async function serveAsset(pathname, request) {
    // Resolve and ensure the result stays inside assetsRoot — defense against
    // `/assets/../../etc/passwd`-style traversal.
    const requested = resolve(assetsRoot, '.' + pathname.slice('/assets'.length));
    if (requested !== assetsRoot && !requested.startsWith(assetsRoot + sep)) {
        return new Response('Forbidden', { status: 403 });
    }
    const baseInfo = await statOrNull(requested);
    if (!baseInfo || !baseInfo.isFile()) {
        return new Response('Not Found', { status: 404 });
    }

    const type = MIME[extname(requested).toLowerCase()] ?? 'application/octet-stream';

    // Try to serve a pre-compressed sibling if one exists and the client accepts
    // it. `Vary: Accept-Encoding` is mandatory so caches don't hand a brotli
    // payload to a client that didn't ask for it.
    const picked = pickEncoding(request.headers.get('accept-encoding'));
    if (picked) {
        const compressedPath = requested + picked.ext;
        const compressedInfo = await statOrNull(compressedPath);
        if (compressedInfo?.isFile()) {
            return new Response(Readable.toWeb(createReadStream(compressedPath)), {
                status: 200,
                headers: {
                    'content-type': type,
                    'content-length': String(compressedInfo.size),
                    'content-encoding': picked.token,
                    'vary': 'Accept-Encoding',
                    'cache-control': IMMUTABLE_CACHE,
                },
            });
        }
    }

    return new Response(Readable.toWeb(createReadStream(requested)), {
        status: 200,
        headers: {
            'content-type': type,
            'content-length': String(baseInfo.size),
            'vary': 'Accept-Encoding',
            'cache-control': IMMUTABLE_CACHE,
        },
    });
}

// Content types worth compressing on the fly. Already-compressed formats
// (images, fonts, video) gain nothing and just burn CPU.
const COMPRESSIBLE_TYPE = /^(?:text\/|application\/(?:json|javascript|xml|rss\+xml|atom\+xml|manifest\+json|wasm)|image\/svg\+xml)/i;

function compressDynamic(response, request) {
    if (!response.body || response.headers.has('content-encoding')) return response;
    const contentType = response.headers.get('content-type') ?? '';
    if (!COMPRESSIBLE_TYPE.test(contentType)) return response;

    const picked = pickEncoding(request.headers.get('accept-encoding'));
    if (!picked) return response;

    // Quality 4 is the sweet spot for dynamic SSR: meaningfully smaller than
    // gzip while still keeping per-request CPU well under a millisecond on
    // typical HTML payloads. Static assets already use max quality at build.
    const transform = picked.token === 'br'
        ? createBrotliCompress({
            params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 4 },
        })
        : createGzip({ level: 6 });

    const compressed = Readable.toWeb(Readable.fromWeb(response.body).pipe(transform));

    const headers = new Headers(response.headers);
    headers.set('content-encoding', picked.token);
    headers.delete('content-length');
    headers.set('vary', 'Accept-Encoding');

    return new Response(compressed, {
        status: response.status,
        statusText: response.statusText,
        headers,
    });
}

async function fetch(request) {
    const url = new URL(request.url);
    try {
        if (url.pathname.startsWith('/assets/')) {
            return await serveAsset(url.pathname, request);
        }
        const response = await handler.fetch(request);
        return compressDynamic(response, request);
    } catch (err) {
        // Without this log, an unhandled error inside the SSR handler turns
        // into a generic 500 with no breadcrumb — making "events aren't
        // arriving in Firebase" much harder to diagnose.
        console.log(
            JSON.stringify({
                msg: 'request_error',
                method: request.method,
                path: url.pathname,
                err: err instanceof Error ? err.message : String(err),
                stack: err instanceof Error ? err.stack : undefined,
            }),
        );
        return new Response('Internal Server Error', { status: 500 });
    }
}

const server = serve({ port, fetch }, (info) => {
    console.log(JSON.stringify({ msg: 'listening', port: info.port }));
});

let shuttingDown = false;
function drain(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(JSON.stringify({ msg: 'shutdown_start', signal }));

    const force = setTimeout(() => {
        console.log(JSON.stringify({ msg: 'shutdown_force', signal }));
        process.exit(1);
    }, shutdownTimeoutMs);
    force.unref();

    server.close((err) => {
        if (err) {
            console.log(JSON.stringify({ msg: 'shutdown_error', err: String(err) }));
            process.exit(1);
        }
        console.log(JSON.stringify({ msg: 'shutdown_done', signal }));
        process.exit(0);
    });
}

process.on('SIGTERM', () => drain('SIGTERM'));
process.on('SIGINT', () => drain('SIGINT'));
