/// <reference types="vite/client" />
import type { RemoteConfig, Value } from 'firebase/remote-config';
import { getRemoteConfigLazy, logFirebaseEvent } from '@/lib/firebase';

/**
 * Shared Remote Config client + experiment helpers.
 *
 * `activate()` resolves once per page load — the `activatePromise` cache makes
 * concurrent callers (every `useFlag` / `useExperiment` mount) share a single
 * `fetchAndActivate` round-trip. Callers should treat the resolved value as
 * "RC is ready, you may now read parameters" rather than a config snapshot.
 *
 * Experiment exposure / conversion events follow the GA4 convention used by
 * Firebase Console A/B experiments: `experiment_id` + `variant` parameters on
 * a custom event name. Console-side experiment setup (with GA4 as activation
 * source) is what wires these into the experiment's results dashboard — see
 * `docs/observability.md`.
 */

// In dev we want flag changes to show up immediately; in prod the SDK default
// (12 hours) keeps RC traffic bounded. `0` here means "always refetch on
// fetchAndActivate" — useful when iterating on experiments locally.
const MIN_FETCH_INTERVAL_DEV_MS = 0;
const MIN_FETCH_INTERVAL_PROD_MS = 12 * 60 * 60 * 1000;

let activatePromise: Promise<RemoteConfig | null> | null = null;

export function activateRemoteConfig(): Promise<RemoteConfig | null> {
    if (!activatePromise) {
        activatePromise = (async () => {
            const rc = await getRemoteConfigLazy();
            if (!rc) return null;
            rc.settings.minimumFetchIntervalMillis = import.meta.env.DEV
                ? MIN_FETCH_INTERVAL_DEV_MS
                : MIN_FETCH_INTERVAL_PROD_MS;
            const { fetchAndActivate } = await import('firebase/remote-config');
            try {
                await fetchAndActivate(rc);
            } catch {
                // Stale defaults are better than a thrown promise — RC will
                // serve in-memory defaults until the next successful fetch.
            }
            return rc;
        })();
    }
    return activatePromise;
}

// Bypasses the `activatePromise` cache so callers can re-fetch after a user
// identity change. RC variant assignment is sticky to the Firebase Installation
// ID, but audience-targeted parameters need a fresh `fetchAndActivate` to
// re-evaluate against newly-set user properties.
export async function refetchRemoteConfig(): Promise<void> {
    const rc = await getRemoteConfigLazy();
    if (!rc) return;
    const { fetchAndActivate } = await import('firebase/remote-config');
    try {
        await fetchAndActivate(rc);
    } catch {
        // Stale defaults are better than a thrown promise.
    }
}

export async function getRemoteConfigValue(key: string): Promise<Value | null> {
    const rc = await activateRemoteConfig();
    if (!rc) return null;
    const { getValue } = await import('firebase/remote-config');
    return getValue(rc, key);
}

export async function getAllRemoteConfigValues(): Promise<Record<string, Value> | null> {
    const rc = await activateRemoteConfig();
    if (!rc) return null;
    const { getAll } = await import('firebase/remote-config');
    return getAll(rc);
}

export function logExperimentExposure(experimentId: string, variant: string): void {
    void logFirebaseEvent('experiment_exposure', {
        experiment_id: experimentId,
        variant,
    });
}

export function logExperimentConversion(
    experimentId: string,
    variant: string,
    params?: Record<string, unknown>,
): void {
    void logFirebaseEvent('experiment_conversion', {
        experiment_id: experimentId,
        variant,
        ...params,
    });
}
