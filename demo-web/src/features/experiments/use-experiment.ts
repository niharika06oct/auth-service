import { useEffect, useRef, useState } from 'react';
import { activateRemoteConfig, logExperimentExposure } from './firebase-experiments';

/**
 * Reads a Remote Config parameter as a discriminator for a UI variant and
 * fires an `experiment_exposure` event exactly once per mount.
 *
 * The RC parameter is expected to be a string whose value matches one of the
 * keys in `variants`. If RC returns an unknown value (or hasn't activated
 * yet), `defaultVariant` is used.
 *
 * To attribute conversions, call `logExperimentConversion(key, variant)` from
 * the CTA handler — see `firebase-experiments.ts`. Use `experimentId` as a
 * stable identifier matching the Firebase Console experiment, which is also
 * the RC parameter `key` in our convention.
 */
export function useExperiment<K extends string>(
    key: string,
    variants: Record<K, React.ReactNode>,
    defaultVariant: K,
): { variant: K; node: React.ReactNode } {
    const [variant, setVariant] = useState<K>(defaultVariant);
    const exposureLogged = useRef(false);

    useEffect(() => {
        let cancelled = false;
        void (async () => {
            const rc = await activateRemoteConfig();
            if (cancelled) return;
            let resolved: K = defaultVariant;
            if (rc) {
                const mod = await import('firebase/remote-config');
                const raw = mod.getString(rc, key);
                if (raw && Object.prototype.hasOwnProperty.call(variants, raw)) {
                    resolved = raw as K;
                }
            }
            if (cancelled) return;
            setVariant(resolved);
            if (!exposureLogged.current) {
                exposureLogged.current = true;
                logExperimentExposure(key, resolved);
            }
        })();
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    return { variant, node: variants[variant] };
}
