import type { ElementType, ReactNode } from 'react';
import { createContext, useContext, useState } from 'react';
import { createFileRoute, Outlet, Link, useRouterState } from '@tanstack/react-router';
import {
    Layers,
    Type,
    Palette,
    Component,
    FormInput,
    Bell,
    PanelTop,
    Table2,
    LayoutTemplate,
    Monitor,
    Smartphone,
    Menu,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';

export const Route = createFileRoute('/playground')({
    component: PlaygroundLayout,
});

// ─── Viewport context ─────────────────────────────────────────────────────────

type ViewportMode = 'desktop' | 'mobile';
const ViewportContext = createContext<ViewportMode>('desktop');
export const useViewport = () => useContext(ViewportContext);

// ─── Nav data ─────────────────────────────────────────────────────────────────

const NAV_SECTIONS = [
    {
        label: 'Foundations',
        items: [
            { to: '/playground', label: 'Overview', icon: Layers, exact: true },
            { to: '/playground/typography', label: 'Typography', icon: Type },
            { to: '/playground/colors', label: 'Colors', icon: Palette },
        ],
    },
    {
        label: 'Components',
        items: [
            { to: '/playground/components', label: 'Components', icon: Component },
            { to: '/playground/forms', label: 'Forms', icon: FormInput },
            { to: '/playground/feedback', label: 'Feedback', icon: Bell },
            { to: '/playground/overlays', label: 'Overlays', icon: PanelTop },
            { to: '/playground/data', label: 'Data Display', icon: Table2 },
        ],
    },
    {
        label: 'Patterns',
        items: [
            { to: '/playground/patterns', label: 'Patterns', icon: LayoutTemplate },
        ],
    },
];

// ─── Nav helpers ──────────────────────────────────────────────────────────────

function NavItem({
    to,
    label,
    icon: Icon,
    exact = false,
    onClick,
}: {
    to: string;
    label: string;
    icon: ElementType;
    exact?: boolean;
    onClick?: () => void;
}) {
    const pathname = useRouterState({ select: (s) => s.location.pathname });
    const isActive = exact ? pathname === to : pathname === to || pathname.startsWith(to + '/');

    return (
        <Link
            to={to}
            onClick={onClick}
            className={cn(
                'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors',
                isActive
                    ? 'bg-primary/10 text-primary font-medium'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
        >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
        </Link>
    );
}

function NavContent({ onNavClick }: { onNavClick?: () => void }) {
    return (
        <nav className="space-y-5">
            {NAV_SECTIONS.map((section) => (
                <div key={section.label}>
                    <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {section.label}
                    </p>
                    <div className="space-y-0.5">
                        {section.items.map((item) => (
                            <NavItem key={item.to} {...item} onClick={onNavClick} />
                        ))}
                    </div>
                </div>
            ))}
        </nav>
    );
}

// ─── Viewport toggle ──────────────────────────────────────────────────────────

function ViewportToggle({
    mode,
    setMode,
}: {
    mode: ViewportMode;
    setMode: (m: ViewportMode) => void;
}) {
    return (
        <div className="flex items-center gap-2">
            <span className="hidden text-xs text-muted-foreground sm:inline">Preview</span>
            <div className="flex items-center gap-0.5 rounded-lg border p-0.5">
                <Button
                    variant={mode === 'desktop' ? 'default' : 'ghost'}
                    size="icon-sm"
                    className="h-7 w-7"
                    title="Desktop view"
                    onClick={() => setMode('desktop')}
                >
                    <Monitor className="h-3.5 w-3.5" />
                </Button>
                <Button
                    variant={mode === 'mobile' ? 'default' : 'ghost'}
                    size="icon-sm"
                    className="h-7 w-7"
                    title="Mobile view"
                    onClick={() => setMode('mobile')}
                >
                    <Smartphone className="h-3.5 w-3.5" />
                </Button>
            </div>
        </div>
    );
}

// ─── Phone frame ──────────────────────────────────────────────────────────────
//
// Tailwind's sm:/lg: responsive variants fire on the *viewport* width, not the
// container. We compensate by injecting scoped CSS that resets the most common
// responsive grid/flex overrides inside .mobile-preview so the layout collapses
// as it would on an actual 390 px device.

const MOBILE_PREVIEW_CSS = `
  .mobile-preview .sm\\:grid-cols-2,
  .mobile-preview .sm\\:grid-cols-3   { grid-template-columns: repeat(1,minmax(0,1fr)) !important; }
  .mobile-preview .sm\\:grid-cols-4   { grid-template-columns: repeat(2,minmax(0,1fr)) !important; }
  .mobile-preview .lg\\:grid-cols-3,
  .mobile-preview .lg\\:grid-cols-4   { grid-template-columns: repeat(2,minmax(0,1fr)) !important; }
  .mobile-preview .sm\\:flex-row      { flex-direction: column !important; }
  .mobile-preview .sm\\:gap-6,
  .mobile-preview .sm\\:gap-8         { gap: 0.75rem !important; }
  .mobile-preview .sm\\:columns-2     { columns: 1 !important; }
`;

function PhoneFrame({ children }: { children: ReactNode }) {
    return (
        <>
            <style dangerouslySetInnerHTML={{ __html: MOBILE_PREVIEW_CSS }} />
            <div className="flex justify-start">
                <div
                    className="mobile-preview relative w-full overflow-hidden rounded-[2.5rem] border-[10px] border-foreground/15 shadow-2xl ring-1 ring-border/40"
                    style={{ maxWidth: 390 }}
                >
                    {/* Dynamic Island */}
                    <div className="flex justify-center bg-background pb-1.5 pt-3">
                        <div className="h-[18px] w-28 rounded-full bg-foreground/10" />
                    </div>

                    {/* Screen — scrollable */}
                    <div className="max-h-[72vh] overflow-x-hidden overflow-y-auto bg-background">
                        {children}
                    </div>

                    {/* Home indicator */}
                    <div className="flex justify-center bg-background py-2.5">
                        <div className="h-1 w-32 rounded-full bg-foreground/20" />
                    </div>
                </div>
            </div>
        </>
    );
}

// ─── Layout ───────────────────────────────────────────────────────────────────

function PlaygroundLayout() {
    const [mode, setMode] = useState<ViewportMode>('desktop');
    const [drawerOpen, setDrawerOpen] = useState(false);

    return (
        <ViewportContext.Provider value={mode}>
            <div className="flex gap-8">
                {/* Desktop sidebar — hidden below lg */}
                <aside className="hidden w-48 shrink-0 lg:block">
                    <div className="sticky top-24 space-y-5">
                        <NavContent />
                    </div>
                </aside>

                {/* Main content */}
                <div className="min-w-0 flex-1">
                    {/* Toolbar */}
                    <div className="mb-6 flex items-center gap-3">
                        {/* Hamburger — visible below lg only */}
                        <div className="lg:hidden">
                            <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
                                <SheetTrigger asChild>
                                    <Button variant="outline" size="icon-sm" aria-label="Open navigation">
                                        <Menu className="h-4 w-4" />
                                    </Button>
                                </SheetTrigger>
                                <SheetContent side="left" className="w-60 pt-8">
                                    <SheetHeader className="mb-4 px-0">
                                        <SheetTitle className="px-3 text-sm">Design System</SheetTitle>
                                    </SheetHeader>
                                    <NavContent onNavClick={() => setDrawerOpen(false)} />
                                </SheetContent>
                            </Sheet>
                        </div>

                        {/* Push toggle to the right */}
                        <div className="flex-1" />

                        <ViewportToggle mode={mode} setMode={setMode} />
                    </div>

                    {/* Page content — wrapped in phone frame when mode === 'mobile' */}
                    {mode === 'mobile' ? (
                        <PhoneFrame>
                            <Outlet />
                        </PhoneFrame>
                    ) : (
                        <Outlet />
                    )}
                </div>
            </div>
        </ViewportContext.Provider>
    );
}
