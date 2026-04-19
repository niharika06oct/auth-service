import { describe, expect, it } from 'vitest';

import { normalizeHost, resolveRequestHost } from '../../lib/host.js';

describe('normalizeHost', () => {
    it('returns an empty string for blank input', () => {
        expect(normalizeHost('   ')).toBe('');
    });

    it('normalizes casing, strips ports, and removes a trailing dot', () => {
        expect(normalizeHost(' Tenant.Example.COM:443. ')).toBe('tenant.example.com');
    });

    it('removes a trailing dot when no port is present', () => {
        expect(normalizeHost('Tenant.Example.COM.')).toBe('tenant.example.com');
    });

    it('uses the first host from a forwarded host chain', () => {
        expect(normalizeHost('tenant.example.com, proxy.example.com')).toBe('tenant.example.com');
    });

    it('extracts the hostname when a scheme is present', () => {
        expect(normalizeHost('HTTPS://Tenant.Example.COM:8443/path')).toBe('tenant.example.com');
    });

    it('returns an empty string for malformed hosts with a scheme', () => {
        expect(normalizeHost('https://%zz')).toBe('');
    });

    it('strips path fragments from bare hostnames', () => {
        expect(normalizeHost('tenant.example.com/some/path')).toBe('tenant.example.com');
    });

    it('extracts IPv6 hosts from bracket notation with a port', () => {
        expect(normalizeHost('[2001:db8::1]:3000')).toBe('2001:db8::1');
    });

    it('leaves malformed bracketed hosts in their normalized fallback form', () => {
        expect(normalizeHost('[2001:db8::1')).toBe('[2001');
    });
});

describe('resolveRequestHost', () => {
    it('prefers x-forwarded-host over host', () => {
        const request = new Request('http://service.test', {
            headers: {
                host: 'fallback.example.com',
                'x-forwarded-host': 'tenant.example.com:443',
            },
        });

        expect(resolveRequestHost(request)).toBe('tenant.example.com');
    });

    it('falls back to host when forwarded host normalizes to an empty value', () => {
        const request = new Request('http://service.test', {
            headers: {
                host: 'fallback.example.com:3000',
                'x-forwarded-host': 'https://%zz',
            },
        });

        expect(resolveRequestHost(request)).toBe('fallback.example.com');
    });

    it('uses the host header when no forwarded host is present', () => {
        const request = new Request('http://service.test', {
            headers: {
                host: 'tenant.example.com:3000',
            },
        });

        expect(resolveRequestHost(request)).toBe('tenant.example.com');
    });

    it('returns null when neither header produces a usable host', () => {
        const request = new Request('http://service.test', {
            headers: {
                host: '   ',
            },
        });

        expect(resolveRequestHost(request)).toBeNull();
    });

    it('returns null when the request has no host headers', () => {
        const request = new Request('http://service.test');

        expect(resolveRequestHost(request)).toBeNull();
    });
});
