/**
 * Strips the port and normalises a raw host string to a bare lowercase hostname.
 * Handles IPv6 addresses, proxied comma-separated chains, and trailing dots.
 */
export function normalizeHost(value: string): string {
    let host = value.trim().toLowerCase();
    if (!host) return '';

    // X-Forwarded-Host can be a comma-separated chain — take the first entry.
    host = host.split(',')[0]?.trim() ?? '';
    if (!host) return '';

    // Strip scheme if accidentally present (e.g. "https://tenant.com").
    if (host.startsWith('http://') || host.startsWith('https://')) {
        try {
            return new URL(host).hostname.toLowerCase();
        } catch {
            return '';
        }
    }

    // Strip path fragments if present.
    host = host.split('/')[0] ?? host;

    // IPv6 with port: [::1]:3000
    if (host.startsWith('[')) {
        const ipv6End = host.indexOf(']');
        if (ipv6End !== -1) {
            return host.slice(1, ipv6End).toLowerCase();
        }
    }

    // Hostname with port: tenant.example.com:443
    const colonIndex = host.indexOf(':');
    if (colonIndex !== -1) {
        host = host.slice(0, colonIndex);
    }

    // Normalize trailing dot.
    if (host.endsWith('.')) {
        host = host.slice(0, -1);
    }

    return host;
}

/**
 * Resolves the effective request hostname from `X-Forwarded-Host` (preferred
 * when running behind a reverse proxy) or falls back to the `Host` header.
 * Returns `null` when neither is present or the value is empty.
 */
export function resolveRequestHost(request: Request): string | null {
    const forwardedHost = request.headers.get('x-forwarded-host');
    if (forwardedHost) {
        const normalized = normalizeHost(forwardedHost);
        if (normalized) return normalized;
    }

    const host = request.headers.get('host');
    if (!host) return null;

    const normalized = normalizeHost(host);
    return normalized || null;
}
