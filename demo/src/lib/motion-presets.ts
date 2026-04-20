import type { MotionProps } from 'motion/react';

export type MotionPresetId = 'standard' | 'subtle' | 'playful' | 'none';

/**
 * A subset of motion props that can be spread onto any motion.* element.
 * Cast to `MotionProps` at call sites: `{...(variants.fadeInUp as MotionProps)}`.
 */
export type AnimBag = Partial<MotionProps>;

/**
 * All named animation slots used across the app.
 *
 * Rules:
 * - Static slots return `AnimBag` — spread directly onto `motion.*`.
 * - Function slots return `AnimBag` keyed by index/delay — call before spreading.
 * - The `none` preset makes every slot resolve to an instant (no-op) animation.
 */
export interface MotionVariants {
    /** Route-level page entrance (AnimatedOutlet in __root.tsx) */
    pageEnter: AnimBag;
    /** General fade + slide from below (cards, sections) */
    fadeInUp: AnimBag;
    /** Fade + slide from above (dashboard/profile page headers) */
    fadeInDown: AnimBag;
    /** Opacity-only fade (feature pills, section headings) */
    fadeIn: AnimBag;
    /** Scale + fade entrance (verification/reset panels) */
    scaleIn: AnimBag;
    /** Scroll-triggered opacity fade (section headings whileInView) */
    fadeInView: AnimBag;
    /** Scroll-triggered fade + slide from below (CTA section) */
    fadeInUpView: AnimBag;
    /** AnimatePresence horizontal slide for tab content */
    tabSwitch: AnimBag;
    /** AnimatePresence vertical slide for tab title/description */
    tabTitle: AnimBag;
    /** AnimatePresence horizontal slide for form mode switches */
    formSwitch: AnimBag;
    /** Stagger wrapper for normal (animate) card grids */
    cardContainer: AnimBag;
    /** Stagger wrapper for scroll-triggered (whileInView) card grids */
    cardContainerInView: AnimBag;
    /** Stagger child card — must be a descendant of cardContainer/cardContainerInView */
    cardItem: AnimBag;
    /** Staggered list row by index */
    listItem: (i: number) => AnimBag;
    /** Hero section element with cascade delay */
    heroItem: (delay: number) => AnimBag;
    /** OTP digit entrance staggered by index */
    otpDigit: (i: number) => AnimBag;
    /** whileHover + whileTap for interactive wrappers (Google button) */
    pressable: AnimBag;
    /** Step/panel reveal (QR code step in profile) */
    qrReveal: AnimBag;
    /** Scale-based reveal (backup codes panel) */
    scaleReveal: AnimBag;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const INSTANT: AnimBag = { initial: {}, animate: {}, exit: {}, transition: { duration: 0 } };
const INSTANT_FN = (): AnimBag => INSTANT;

// ---------------------------------------------------------------------------
// Standard — current app behavior; fade + slide, eased durations
// ---------------------------------------------------------------------------

const standard: MotionVariants = {
    pageEnter: {
        initial: { opacity: 0, y: 8 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.2, ease: 'easeInOut' },
    },
    fadeInUp: {
        initial: { opacity: 0, y: 20 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.4, ease: 'easeOut' },
    },
    fadeInDown: {
        initial: { opacity: 0, y: -12 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.4 },
    },
    fadeIn: {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        transition: { duration: 0.5 },
    },
    scaleIn: {
        initial: { opacity: 0, scale: 0.95 },
        animate: { opacity: 1, scale: 1 },
        transition: { duration: 0.3 },
    },
    fadeInView: {
        initial: { opacity: 0 },
        whileInView: { opacity: 1 },
        viewport: { once: true },
        transition: { duration: 0.5 },
    },
    fadeInUpView: {
        initial: { opacity: 0, y: 24 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true },
        transition: { duration: 0.5 },
    },
    tabSwitch: {
        initial: { opacity: 0, x: 12 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -12 },
        transition: { duration: 0.2 },
    },
    tabTitle: {
        initial: { opacity: 0, y: 6 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -6 },
        transition: { duration: 0.15 },
    },
    formSwitch: {
        initial: { opacity: 0, x: 8 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -8 },
        transition: { duration: 0.18 },
    },
    cardContainer: {
        variants: { hidden: {}, visible: { transition: { staggerChildren: 0.08 } } },
        initial: 'hidden',
        animate: 'visible',
    },
    cardContainerInView: {
        variants: { hidden: {}, visible: { transition: { staggerChildren: 0.1 } } },
        initial: 'hidden',
        whileInView: 'visible',
        viewport: { once: true },
    },
    cardItem: {
        variants: {
            hidden: { opacity: 0, y: 20 },
            visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
        },
    },
    listItem: (i) => ({
        initial: { opacity: 0, x: -12 },
        animate: { opacity: 1, x: 0 },
        transition: { delay: i * 0.06, duration: 0.3 },
    }),
    heroItem: (delay) => ({
        initial: { opacity: 0, y: 20 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.5, ease: 'easeOut', delay },
    }),
    otpDigit: (i) => ({
        initial: { scale: 0.8, opacity: 0 },
        animate: { scale: 1, opacity: 1 },
        transition: { delay: i * 0.04, duration: 0.2 },
    }),
    pressable: {
        whileHover: { scale: 1.01 },
        whileTap: { scale: 0.98 },
    },
    qrReveal: {
        initial: { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0 },
    },
    scaleReveal: {
        initial: { opacity: 0, scale: 0.97 },
        animate: { opacity: 1, scale: 1 },
    },
};

// ---------------------------------------------------------------------------
// Subtle — fade-only, no position offsets, shorter durations
// ---------------------------------------------------------------------------

const subtle: MotionVariants = {
    pageEnter: { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.15, ease: 'linear' } },
    fadeInUp: { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.2 } },
    fadeInDown: { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.2 } },
    fadeIn: { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.15 } },
    scaleIn: { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.15 } },
    fadeInView: {
        initial: { opacity: 0 },
        whileInView: { opacity: 1 },
        viewport: { once: true },
        transition: { duration: 0.3 },
    },
    fadeInUpView: {
        initial: { opacity: 0 },
        whileInView: { opacity: 1 },
        viewport: { once: true },
        transition: { duration: 0.3 },
    },
    tabSwitch: {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.1, ease: 'linear' },
    },
    tabTitle: {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.1, ease: 'linear' },
    },
    formSwitch: {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.1, ease: 'linear' },
    },
    cardContainer: {
        variants: { hidden: {}, visible: { transition: { staggerChildren: 0.04 } } },
        initial: 'hidden',
        animate: 'visible',
    },
    cardContainerInView: {
        variants: { hidden: {}, visible: { transition: { staggerChildren: 0.05 } } },
        initial: 'hidden',
        whileInView: 'visible',
        viewport: { once: true },
    },
    cardItem: {
        variants: {
            hidden: { opacity: 0 },
            visible: { opacity: 1, transition: { duration: 0.2 } },
        },
    },
    listItem: (i) => ({
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        transition: { delay: i * 0.03, duration: 0.15 },
    }),
    heroItem: (delay) => ({
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        transition: { duration: 0.2, delay: delay * 0.4 },
    }),
    otpDigit: (i) => ({
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        transition: { delay: i * 0.02, duration: 0.15 },
    }),
    pressable: { whileHover: { opacity: 0.85 }, whileTap: { opacity: 0.7 } },
    qrReveal: { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.15 } },
    scaleReveal: { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.15 } },
};

// ---------------------------------------------------------------------------
// Playful — spring physics, larger offsets, bounce, expressive gestures
// ---------------------------------------------------------------------------

const playful: MotionVariants = {
    pageEnter: {
        initial: { opacity: 0, y: 20 },
        animate: { opacity: 1, y: 0 },
        transition: { type: 'spring', stiffness: 300, damping: 22 },
    },
    fadeInUp: {
        initial: { opacity: 0, y: 40 },
        animate: { opacity: 1, y: 0 },
        transition: { type: 'spring', stiffness: 260, damping: 18 },
    },
    fadeInDown: {
        initial: { opacity: 0, y: -24 },
        animate: { opacity: 1, y: 0 },
        transition: { type: 'spring', stiffness: 260, damping: 18 },
    },
    fadeIn: {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        transition: { duration: 0.4, ease: 'easeOut' },
    },
    scaleIn: {
        initial: { opacity: 0, scale: 0.8 },
        animate: { opacity: 1, scale: 1 },
        transition: { type: 'spring', stiffness: 320, damping: 20 },
    },
    fadeInView: {
        initial: { opacity: 0 },
        whileInView: { opacity: 1 },
        viewport: { once: true },
        transition: { duration: 0.5 },
    },
    fadeInUpView: {
        initial: { opacity: 0, y: 40 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true },
        transition: { type: 'spring', stiffness: 200, damping: 20 },
    },
    tabSwitch: {
        initial: { opacity: 0, x: 24 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -24 },
        transition: { type: 'spring', stiffness: 300, damping: 24 },
    },
    tabTitle: {
        initial: { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0, y: -12 },
        transition: { type: 'spring', stiffness: 300, damping: 24 },
    },
    formSwitch: {
        initial: { opacity: 0, x: 16 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -16 },
        transition: { type: 'spring', stiffness: 320, damping: 25 },
    },
    cardContainer: {
        variants: { hidden: {}, visible: { transition: { staggerChildren: 0.12 } } },
        initial: 'hidden',
        animate: 'visible',
    },
    cardContainerInView: {
        variants: { hidden: {}, visible: { transition: { staggerChildren: 0.12 } } },
        initial: 'hidden',
        whileInView: 'visible',
        viewport: { once: true },
    },
    cardItem: {
        variants: {
            hidden: { opacity: 0, y: 32, scale: 0.95 },
            visible: {
                opacity: 1,
                y: 0,
                scale: 1,
                transition: { type: 'spring', stiffness: 280, damping: 20 },
            },
        },
    },
    listItem: (i) => ({
        initial: { opacity: 0, x: -20 },
        animate: { opacity: 1, x: 0 },
        transition: { type: 'spring', stiffness: 300, damping: 22, delay: i * 0.08 },
    }),
    heroItem: (delay) => ({
        initial: { opacity: 0, y: 40 },
        animate: { opacity: 1, y: 0 },
        transition: { type: 'spring', stiffness: 260, damping: 18, delay: delay * 0.8 },
    }),
    otpDigit: (i) => ({
        initial: { scale: 0.5, opacity: 0, y: -10 },
        animate: { scale: 1, opacity: 1, y: 0 },
        transition: { type: 'spring', stiffness: 400, damping: 22, delay: i * 0.06 },
    }),
    pressable: {
        whileHover: { scale: 1.04 },
        whileTap: { scale: 0.94 },
    },
    qrReveal: {
        initial: { opacity: 0, scale: 0.8, y: 20 },
        animate: { opacity: 1, scale: 1, y: 0 },
        transition: { type: 'spring', stiffness: 280, damping: 20 },
    },
    scaleReveal: {
        initial: { opacity: 0, scale: 0.8 },
        animate: { opacity: 1, scale: 1 },
        transition: { type: 'spring', stiffness: 300, damping: 22 },
    },
};

// ---------------------------------------------------------------------------
// None — all animations disabled (instant, respects prefers-reduced-motion)
// ---------------------------------------------------------------------------

const none: MotionVariants = {
    pageEnter: INSTANT,
    fadeInUp: INSTANT,
    fadeInDown: INSTANT,
    fadeIn: INSTANT,
    scaleIn: INSTANT,
    fadeInView: INSTANT,
    fadeInUpView: INSTANT,
    tabSwitch: INSTANT,
    tabTitle: INSTANT,
    formSwitch: INSTANT,
    cardContainer: {
        variants: { hidden: {}, visible: {} },
        initial: 'hidden',
        animate: 'visible',
    },
    cardContainerInView: {
        variants: { hidden: {}, visible: {} },
        initial: 'hidden',
        whileInView: 'visible',
        viewport: { once: true },
    },
    cardItem: {
        variants: { hidden: {}, visible: {} },
    },
    listItem: INSTANT_FN,
    heroItem: INSTANT_FN,
    otpDigit: INSTANT_FN,
    pressable: {},
    qrReveal: INSTANT,
    scaleReveal: INSTANT,
};

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------

export interface MotionPresetDef {
    id: MotionPresetId;
    label: string;
    variants: MotionVariants;
}

export const MOTION_PRESETS: Record<MotionPresetId, MotionPresetDef> = {
    standard: { id: 'standard', label: 'Standard', variants: standard },
    subtle: { id: 'subtle', label: 'Subtle', variants: subtle },
    playful: { id: 'playful', label: 'Playful', variants: playful },
    none: { id: 'none', label: 'None', variants: none },
};

export const DEFAULT_PRESET_ID: MotionPresetId = 'standard';
