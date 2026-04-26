import type { ElementType } from 'react';
import { useState } from 'react';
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
    Activity,
    Menu,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';

export const Route = createFileRoute('/playground')({
    component: PlaygroundLayout,
});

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
    {
        label: 'Observability',
        items: [
            { to: '/playground/observability', label: 'Observability', icon: Activity },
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

// ─── Layout ───────────────────────────────────────────────────────────────────

function PlaygroundLayout() {
    const [drawerOpen, setDrawerOpen] = useState(false);

    return (
        <div className="flex gap-8">
            {/* Desktop sidebar — hidden below lg */}
            <aside className="hidden w-48 shrink-0 lg:block">
                <div className="sticky top-24 space-y-5">
                    <NavContent />
                </div>
            </aside>

            {/* Main content */}
            <div className="min-w-0 flex-1">
                {/* Mobile nav trigger — hidden on lg+ */}
                <div className="mb-6 lg:hidden">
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

                <Outlet />
            </div>
        </div>
    );
}
