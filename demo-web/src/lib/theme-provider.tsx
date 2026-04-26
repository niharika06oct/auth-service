import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
    DESIGN_SYSTEMS,
    THEME_MODES,
    ALL_DS_CLASS_NAMES,
    DEFAULT_DESIGN_SYSTEM,
    DEFAULT_MODE,
    migrateLegacyThemeId,
    type DesignSystemId,
    type ThemeMode,
} from './themes';

const DS_KEY = 'design-system';
const MODE_KEY = 'theme-mode';
const LEGACY_KEY = 'theme';

function readSystemMode(): ThemeMode {
    if (typeof window === 'undefined') return DEFAULT_MODE;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readInitial(): { designSystem: DesignSystemId; mode: ThemeMode } {
    try {
        const storedDs = localStorage.getItem(DS_KEY);
        const storedMode = localStorage.getItem(MODE_KEY);
        if (storedDs && storedDs in DESIGN_SYSTEMS && storedMode && storedMode in THEME_MODES) {
            return { designSystem: storedDs as DesignSystemId, mode: storedMode as ThemeMode };
        }
        // Fall back to legacy single-axis key if present
        const legacy = localStorage.getItem(LEGACY_KEY);
        if (legacy) {
            const migrated = migrateLegacyThemeId(legacy);
            if (migrated) return migrated;
        }
    } catch {
        // localStorage may be unavailable
    }
    return { designSystem: DEFAULT_DESIGN_SYSTEM, mode: readSystemMode() };
}

function applyClasses(designSystem: DesignSystemId, mode: ThemeMode) {
    const root = document.documentElement;
    root.classList.remove(...ALL_DS_CLASS_NAMES, 'dark');
    const dsClass = DESIGN_SYSTEMS[designSystem].className;
    if (dsClass) root.classList.add(dsClass);
    if (mode === 'dark') root.classList.add('dark');
}

interface ThemeContextValue {
    designSystem: DesignSystemId;
    mode: ThemeMode;
    resolvedMode: ThemeMode;
    setDesignSystem: (id: DesignSystemId) => void;
    setMode: (mode: ThemeMode) => void;
    availableDesignSystems: typeof DESIGN_SYSTEMS;
    availableModes: typeof THEME_MODES;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [{ designSystem, mode }, setState] = useState(readInitial);

    useEffect(() => {
        applyClasses(designSystem, mode);
        try {
            localStorage.setItem(DS_KEY, designSystem);
            localStorage.setItem(MODE_KEY, mode);
            // Clean up legacy key so migration runs only once
            localStorage.removeItem(LEGACY_KEY);
        } catch {
            // localStorage may be unavailable
        }
    }, [designSystem, mode]);

    return (
        <ThemeContext.Provider
            value={{
                designSystem,
                mode,
                resolvedMode: mode,
                setDesignSystem: (id) => setState((s) => ({ ...s, designSystem: id })),
                setMode: (m) => setState((s) => ({ ...s, mode: m })),
                availableDesignSystems: DESIGN_SYSTEMS,
                availableModes: THEME_MODES,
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
