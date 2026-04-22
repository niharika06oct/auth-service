import type { ElementType } from 'react';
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
} from 'lucide-react';
import { cn } from '@/lib/utils';

export const Route = createFileRoute('/playground')({
    component: PlaygroundLayout,
});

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

function NavItem({
    to,
    label,
    icon: Icon,
    exact = false,
}: {
    to: string;
    label: string;
    icon: ElementType;
    exact?: boolean;
}) {
    const pathname = useRouterState({ select: (s) => s.location.pathname });
    const isActive = exact ? pathname === to : pathname === to || pathname.startsWith(to + '/');

    return (
        <Link
            to={to}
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

function PlaygroundLayout() {
    return (
        <div className="flex gap-8">
            {/* Sidebar */}
            <aside className="w-48 shrink-0">
                <nav className="sticky top-24 space-y-5">
                    {NAV_SECTIONS.map((section) => (
                        <div key={section.label}>
                            <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                {section.label}
                            </p>
                            <div className="space-y-0.5">
                                {section.items.map((item) => (
                                    <NavItem key={item.to} {...item} />
                                ))}
                            </div>
                        </div>
                    ))}
                </nav>
            </aside>

            {/* Content */}
            <div className="min-w-0 flex-1">
                <Outlet />
            </div>
        </div>
    );
}
