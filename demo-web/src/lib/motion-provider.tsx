import { createContext, useContext, useState, type ReactNode } from 'react';
import { LazyMotion, domAnimation } from 'motion/react';
import { MOTION_PRESETS, DEFAULT_PRESET_ID, type MotionPresetId, type MotionVariants } from './motion-presets';

const STORAGE_KEY = 'motion-preset';

function getDefaultPreset(): MotionPresetId {
    if (typeof window === 'undefined') return DEFAULT_PRESET_ID;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'none';
    return DEFAULT_PRESET_ID;
}

function readStoredPreset(): MotionPresetId | null {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored && stored in MOTION_PRESETS) return stored as MotionPresetId;
    } catch {
        // localStorage may be unavailable in some environments
    }
    return null;
}

interface MotionContextValue {
    presetId: MotionPresetId;
    variants: MotionVariants;
    setPreset: (id: MotionPresetId) => void;
    availablePresets: typeof MOTION_PRESETS;
}

const MotionContext = createContext<MotionContextValue | null>(null);

export function MotionProvider({ children }: { children: ReactNode }) {
    const [presetId, setPresetId] = useState<MotionPresetId>(() => readStoredPreset() ?? getDefaultPreset());

    const setPreset = (id: MotionPresetId) => {
        try {
            localStorage.setItem(STORAGE_KEY, id);
        } catch {
            // localStorage may be unavailable in some environments
        }
        setPresetId(id);
    };

    return (
        <MotionContext.Provider
            value={{
                presetId,
                variants: MOTION_PRESETS[presetId].variants,
                setPreset,
                availablePresets: MOTION_PRESETS,
            }}
        >
            <LazyMotion features={domAnimation} strict>
                {children}
            </LazyMotion>
        </MotionContext.Provider>
    );
}

export function useMotion(): MotionContextValue {
    const ctx = useContext(MotionContext);
    if (!ctx) throw new Error('useMotion must be used within MotionProvider');
    return ctx;
}
