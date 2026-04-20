export type ThemeId = 'light' | 'dark';
export type ThemeMode = 'light' | 'dark';

export interface ThemeDef {
    id: ThemeId;
    label: string;
    /** CSS class(es) applied to <html>. Empty string = default light (no class needed). */
    className: string;
    mode: ThemeMode;
}

/**
 * Central theme registry. Adding a new theme requires:
 * 1. Extending the `ThemeId` union above.
 * 2. Adding an entry here.
 * 3. Adding a matching `.theme-<id> { --token: ...; }` block in globals.css.
 */
export const THEMES: Record<ThemeId, ThemeDef> = {
    light: { id: 'light', label: 'Light', className: '', mode: 'light' },
    dark: { id: 'dark', label: 'Dark', className: 'dark', mode: 'dark' },
};

/** Every non-empty className used by any registered theme. Used to safely swap classes on <html>. */
export const ALL_THEME_CLASS_NAMES: string[] = Object.values(THEMES)
    .map((t) => t.className)
    .filter(Boolean);

export const DEFAULT_THEME_ID: ThemeId = 'light';
