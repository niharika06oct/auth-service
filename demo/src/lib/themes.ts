export type DesignSystemId = 'default' | 'notion' | 'linear' | 'vercel' | 'mastercard';
export type ThemeMode = 'light' | 'dark';

export interface DesignSystemDef {
    id: DesignSystemId;
    label: string;
    /** CSS class applied to <html>. Empty = no class (default). */
    className: string;
}

export interface ThemeModeDef {
    id: ThemeMode;
    label: string;
}

/**
 * Design system registry. Adding a new brand requires:
 * 1. Extending the `DesignSystemId` union above.
 * 2. Adding an entry here.
 * 3. Adding `.ds-<id>` and `.ds-<id>.dark` blocks in globals.css.
 */
export const DESIGN_SYSTEMS: Record<DesignSystemId, DesignSystemDef> = {
    default:    { id: 'default',    label: 'Default',    className: '' },
    notion:     { id: 'notion',     label: 'Notion',     className: 'ds-notion' },
    linear:     { id: 'linear',     label: 'Linear',     className: 'ds-linear' },
    vercel:     { id: 'vercel',     label: 'Vercel',     className: 'ds-vercel' },
    mastercard: { id: 'mastercard', label: 'Mastercard', className: 'ds-mastercard' },
};

export const THEME_MODES: Record<ThemeMode, ThemeModeDef> = {
    light: { id: 'light', label: 'Light' },
    dark:  { id: 'dark',  label: 'Dark' },
};

/** Every non-empty className used by any design system. Used to safely swap classes on <html>. */
export const ALL_DS_CLASS_NAMES: string[] = Object.values(DESIGN_SYSTEMS)
    .map((d) => d.className)
    .filter(Boolean);

export const DEFAULT_DESIGN_SYSTEM: DesignSystemId = 'default';
export const DEFAULT_MODE: ThemeMode = 'light';

/**
 * Map legacy single-axis theme IDs (as written by earlier versions to the `theme`
 * localStorage key) to the new (designSystem, mode) pair. Returns null for unknown IDs.
 */
export function migrateLegacyThemeId(id: string): { designSystem: DesignSystemId; mode: ThemeMode } | null {
    switch (id) {
        case 'light':      return { designSystem: 'default',    mode: 'light' };
        case 'dark':       return { designSystem: 'default',    mode: 'dark' };
        case 'notion':     return { designSystem: 'notion',     mode: 'light' };
        case 'linear':     return { designSystem: 'linear',     mode: 'dark' };
        case 'vercel':     return { designSystem: 'vercel',     mode: 'light' };
        case 'mastercard': return { designSystem: 'mastercard', mode: 'light' };
        default:           return null;
    }
}
