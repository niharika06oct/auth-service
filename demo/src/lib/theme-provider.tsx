import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { THEMES, ALL_THEME_CLASS_NAMES, DEFAULT_THEME_ID, type ThemeId, type ThemeMode } from './themes';

const STORAGE_KEY = 'theme';

function getSystemTheme(): ThemeId {
    if (typeof window === 'undefined') return DEFAULT_THEME_ID;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readStoredTheme(): ThemeId | null {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored && stored in THEMES) return stored as ThemeId;
    } catch {
        // localStorage may be unavailable in some environments
    }
    return null;
}

function applyTheme(themeId: ThemeId) {
    const root = document.documentElement;
    root.classList.remove(...ALL_THEME_CLASS_NAMES);
    const className = THEMES[themeId].className;
    if (className) root.classList.add(className);
}

interface ThemeContextValue {
    themeId: ThemeId;
    resolvedMode: ThemeMode;
    setTheme: (id: ThemeId) => void;
    availableThemes: typeof THEMES;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [themeId, setThemeId] = useState<ThemeId>(() => readStoredTheme() ?? getSystemTheme());

    useEffect(() => {
        applyTheme(themeId);
        try {
            localStorage.setItem(STORAGE_KEY, themeId);
        } catch {
            // localStorage may be unavailable in some environments
        }
    }, [themeId]);

    return (
        <ThemeContext.Provider
            value={{
                themeId,
                resolvedMode: THEMES[themeId].mode,
                setTheme: setThemeId,
                availableThemes: THEMES,
            }}
        >
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme(): ThemeContextValue {
    const ctx = useContext(ThemeContext);
    if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
    return ctx;
}
