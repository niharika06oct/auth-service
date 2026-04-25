import { createFileRoute, Link } from '@tanstack/react-router';
import { motion, type MotionProps } from 'motion/react';
import {
    Type,
    Palette,
    Component,
    FormInput,
    Bell,
    PanelTop,
    Table2,
    LayoutTemplate,
    Layers,
    Activity,
    ArrowRight,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useMotion } from '@/lib/motion-provider';

export const Route = createFileRoute('/playground/')({
    component: PlaygroundOverview,
});

const SECTIONS = [
    {
        to: '/playground/typography',
        icon: Type,
        label: 'Typography',
        description: 'Heading scale, body text, code, blockquotes, and font utilities.',
        badge: 'Foundation',
    },
    {
        to: '/playground/colors',
        icon: Palette,
        label: 'Colors',
        description: 'Semantic color tokens, chart palette, and theme surface colors.',
        badge: 'Foundation',
    },
    {
        to: '/playground/components',
        icon: Component,
        label: 'Components',
        description: 'Buttons, badges, avatars, tabs, and separators.',
        badge: 'Component',
    },
    {
        to: '/playground/forms',
        icon: FormInput,
        label: 'Forms',
        description: 'Inputs, textareas, selects, checkboxes, switches, and progress.',
        badge: 'Component',
    },
    {
        to: '/playground/feedback',
        icon: Bell,
        label: 'Feedback',
        description: 'Alerts, skeleton loaders, spinners, and progress indicators.',
        badge: 'Component',
    },
    {
        to: '/playground/overlays',
        icon: PanelTop,
        label: 'Overlays',
        description: 'Dialogs, alert dialogs, sheets, popovers, tooltips, and dropdowns.',
        badge: 'Component',
    },
    {
        to: '/playground/data',
        icon: Table2,
        label: 'Data Display',
        description: 'Tables, accordions, scroll areas, and tabbed content.',
        badge: 'Component',
    },
    {
        to: '/playground/patterns',
        icon: LayoutTemplate,
        label: 'Patterns',
        description: 'Hero sections, feature grids, pricing cards, dashboards, and FAQs.',
        badge: 'Pattern',
    },
    {
        to: '/playground/observability',
        icon: Activity,
        label: 'Observability',
        description: 'Analytics events, Remote Config flags, and A/B experiments via Firebase + GA4.',
        badge: 'Pattern',
    },
];

const BADGE_COLORS: Record<string, 'default' | 'secondary' | 'outline'> = {
    Foundation: 'default',
    Component: 'secondary',
    Pattern: 'outline',
};

function PlaygroundOverview() {
    const { variants } = useMotion();

    return (
        <div className="space-y-10 py-4">
            <motion.div {...(variants.fadeInUp as MotionProps)} className="space-y-3">
                <div className="flex items-center gap-2">
                    <Layers className="h-6 w-6 text-primary" />
                    <h1 className="text-3xl font-bold tracking-tight">Design System</h1>
                </div>
                <p className="max-w-2xl text-muted-foreground">
                    A living reference for every token, component, and pattern used across this app. Browse the
                    sections on the left or jump directly from the cards below.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                    <Badge>2 foundations</Badge>
                    <Badge variant="secondary">6 component pages</Badge>
                    <Badge variant="outline">1 pattern page</Badge>
                </div>
            </motion.div>

            <Separator />

            <motion.div
                className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                {...(variants.cardContainerInView as MotionProps)}
            >
                {SECTIONS.map(({ to, icon: Icon, label, description, badge }) => (
                    <motion.div key={to} {...(variants.cardItem as MotionProps)}>
                        <Link to={to} className="block h-full">
                            <Card className="h-full transition-colors hover:border-primary/40 hover:bg-muted/30">
                                <CardHeader className="pb-2">
                                    <div className="mb-2 flex items-center justify-between">
                                        <div className="inline-flex rounded-lg bg-primary/10 p-2">
                                            <Icon className="h-4 w-4 text-primary" />
                                        </div>
                                        <Badge variant={BADGE_COLORS[badge]} className="text-xs">
                                            {badge}
                                        </Badge>
                                    </div>
                                    <CardTitle className="flex items-center justify-between text-base">
                                        {label}
                                        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <CardDescription className="text-sm leading-relaxed">
                                        {description}
                                    </CardDescription>
                                </CardContent>
                            </Card>
                        </Link>
                    </motion.div>
                ))}
            </motion.div>
        </div>
    );
}
