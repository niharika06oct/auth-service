import { useEffect, useState } from 'react';
import { activateRemoteConfig } from './firebase-experiments';

type FlagType = 'boolean' | 'number' | 'string';

type FlagValue<T extends FlagType> = T extends 'boolean'
    ? boolean
    : T extends 'number'
      ? number
      : string;

/**
 * Reads a Remote Config parameter and re-renders once activation finishes.
 *
 * Until `fetchAndActivate` resolves, the hook serves `defaultValue` so first
 * paint is never blocked. Subsequent mounts hit the cached `activatePromise`
 * and resolve synchronously on the next microtask.
 *
 * `kind` controls the RC reader used (`getBoolean` / `getNumber` / `getString`)
 * and narrows the return type. JSON values should be modeled as `string` and
 * parsed at the call site.
 */
export function useFlag<T extends FlagType>(
    key: string,
    kind: T,
    defaultValue: FlagValue<T>,
): FlagValue<T> {
    const [value, setValue] = useState<FlagValue<T>>(defaultValue);

    useEffect(() => {
        let cancelled = false;
        void (async () => {
            const rc = await activateRemoteConfig();
            if (cancelled || !rc) return;
            const mod = await import('firebase/remote-config');
            const next =
                kind === 'boolean'
                    ? (mod.getBoolean(rc, key) as FlagValue<T>)
                    : kind === 'number'
                      ? (mod.getNumber(rc, key) as FlagValue<T>)
                      : (mod.getString(rc, key) as FlagValue<T>);
            setValue(next);
        })();
        return () => {
            cancelled = true;
        };
    }, [key, kind]);

    return value;
}
