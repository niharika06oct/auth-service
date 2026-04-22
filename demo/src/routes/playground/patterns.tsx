import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { motion, type MotionProps } from 'motion/react';
import {
    LayoutTemplate, Lock, Globe, Zap, ArrowRight, Star,
    Users, BarChart3, Bell, Settings, Server, Activity, CheckCircle2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Checkbox } from '@/components/ui/checkbox';
import { useMotion } from '@/lib/motion-provider';

export const Route = createFileRoute('/playground/patterns')({
    component: PatternsPage,
});

const MOCK_STATS = [
    { label: 'Total Users', value: '12,480', trend: '+8%' },
    { label: 'Active Sessions', value: '342', trend: '+12%' },
    { label: 'Organisations', value: '89', trend: '+3%' },
    { label: 'Uptime', value: '99.97%', trend: 'stable' },
];

const MOCK_ACTIVITY = [
    { id: '1', event: 'User amara@acme.dev signed in', time: '2 min ago' },
    { id: '2', event: 'Session revoked for raj@acme.dev', time: '14 min ago' },
    { id: '3', event: 'Organisation "Acme Corp" created', time: '1 hr ago' },
    { id: '4', event: '2FA enabled for priya@acme.dev', time: '3 hr ago' },
    { id: '5', event: 'Password reset requested by diego@acme.dev', time: '5 hr ago' },
    { id: '6', event: 'New member invited: tunde@acme.dev', time: '8 hr ago' },
    { id: '7', event: 'Google OAuth connected for sofia@acme.dev', time: '1 day ago' },
];

const MOCK_TESTIMONIALS = [
    {
        id: '1',
        quote: 'Integrating CB Auth into our multi-tenant SaaS took one afternoon. The session management is rock-solid.',
        name: 'Amara Singh',
        role: 'CTO, Acme Corp',
        initials: 'AS',
    },
    {
        id: '2',
        quote: 'Phone OTP for Indian users was a game-changer. Onboarding conversion jumped 40% in a week.',
        name: 'Raj Mehta',
        role: 'Product Lead, BuildFast',
        initials: 'RM',
    },
    {
        id: '3',
        quote: 'The TOTP 2FA implementation is flawless. Backup codes, QR setup, everything just works.',
        name: 'Sofia Chen',
        role: 'Security Engineer, DataSync',
        initials: 'SC',
    },
    {
        id: '4',
        quote: 'Per-tenant Google OAuth meant each client keeps their own Google app. No shared credentials, ever.',
        name: 'Diego López',
        role: 'Founder, LocalStack',
        initials: 'DL',
    },
];

const MOCK_PRICING = [
    {
        name: 'Free',
        price: '$0',
        description: 'For side projects and exploration',
        badge: null,
        features: [
            { label: '1 organisation', included: true },
            { label: 'Email + password auth', included: true },
            { label: 'Phone OTP', included: false },
            { label: 'Google OAuth', included: false },
            { label: 'TOTP 2FA', included: false },
        ],
        cta: 'Get started free',
        variant: 'outline' as const,
    },
    {
        name: 'Pro',
        price: '$29',
        description: 'For growing teams',
        badge: 'Popular',
        features: [
            { label: 'Unlimited organisations', included: true },
            { label: 'Email + password auth', included: true },
            { label: 'Phone OTP', included: true },
            { label: 'Google OAuth', included: true },
            { label: 'TOTP 2FA', included: false },
        ],
        cta: 'Start free trial',
        variant: 'default' as const,
    },
    {
        name: 'Enterprise',
        price: 'Custom',
        description: 'For large-scale deployments',
        badge: null,
        features: [
            { label: 'Unlimited organisations', included: true },
            { label: 'Email + password auth', included: true },
            { label: 'Phone OTP', included: true },
            { label: 'Google OAuth', included: true },
            { label: 'TOTP 2FA', included: true },
        ],
        cta: 'Contact sales',
        variant: 'outline' as const,
    },
];

const MOCK_FAQ = [
    {
        q: 'How does multi-tenant organisation support work?',
        a: 'Each organisation is an isolated tenant with its own members, roles, and Google OAuth credentials. Users can belong to multiple organisations with different roles in each.',
    },
    {
        q: 'Can I use phone OTP outside India?',
        a: 'The current implementation is configured for Indian numbers (+91) via SMS. The phone plugin supports other regions — simply reconfigure the SMS provider and country code.',
    },
    {
        q: 'Is session management automatic?',
        a: 'Yes. Sessions are created on sign-in, cached server-side for 7 days, and automatically invalidated on sign-out or expiry.',
    },
    {
        q: 'What happens if I delete my account?',
        a: 'All your session data, organisation memberships, and user record are permanently removed. This action is irreversible.',
    },
];

function SectionLabel({ children }: { children: React.ReactNode }) {
    return (
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {children}
        </p>
    );
}

function PatternBlock({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <div className="space-y-3">
            <SectionLabel>{title}</SectionLabel>
            {children}
        </div>
    );
}

function PatternsPage() {
    const { variants } = useMotion();

    return (
        <div className="space-y-16 py-4">
            <motion.div {...(variants.fadeInUp as MotionProps)} className="space-y-2">
                <div className="flex items-center gap-2">
                    <LayoutTemplate className="h-6 w-6 text-primary" />
                    <h1 className="text-3xl font-bold tracking-tight">Patterns</h1>
                </div>
                <p className="text-muted-foreground">
                    Composed page sections ready to lift into real screens — hero, pricing, dashboard, and more.
                </p>
            </motion.div>

            <Separator />

            {/* ── Landing patterns ── */}
            <section className="space-y-10">
                <motion.h2 className="text-lg font-semibold border-b pb-2" {...(variants.fadeInView as MotionProps)}>
                    Landing page patterns
                </motion.h2>

                {/* Hero */}
                <PatternBlock title="Hero section">
                    <motion.div
                        {...(variants.fadeInUpView as MotionProps)}
                        className="rounded-2xl border bg-muted/30 p-10 text-center space-y-6"
                    >
                        <div className="flex flex-wrap justify-center gap-2">
                            {['Auth', 'Multi-tenant', 'Open source'].map((pill) => (
                                <Badge key={pill} variant="secondary">{pill}</Badge>
                            ))}
                        </div>
                        <h2 className="text-4xl font-bold tracking-tight">
                            The auth layer your
                            <br />
                            <span className="text-primary">SaaS deserves.</span>
                        </h2>
                        <p className="text-muted-foreground max-w-lg mx-auto">
                            Email, phone OTP, Google OAuth, and TOTP 2FA — all in one service, ready for
                            multi-tenant production use.
                        </p>
                        <div className="flex flex-wrap justify-center gap-3">
                            <Button size="lg">
                                Get started <ArrowRight className="h-4 w-4" />
                            </Button>
                            <Button size="lg" variant="outline">View docs</Button>
                        </div>
                    </motion.div>
                </PatternBlock>

                {/* Feature Grid */}
                <PatternBlock title="Feature grid">
                    <motion.div
                        className="grid gap-6 sm:grid-cols-3"
                        {...(variants.cardContainerInView as MotionProps)}
                    >
                        {[
                            { icon: Lock, title: 'Secure by default', desc: 'Sessions, rate limits, and CORS configured out of the box.' },
                            { icon: Globe, title: 'Per-tenant OAuth', desc: 'Every organisation brings its own Google app credentials.' },
                            { icon: Zap, title: 'Instant OTP', desc: 'SMS one-time passwords delivered in under 3 seconds.' },
                        ].map(({ icon: Icon, title, desc }) => (
                            <motion.div key={title} {...(variants.cardItem as MotionProps)}>
                                <Card className="h-full">
                                    <CardHeader className="pb-3">
                                        <div className="mb-2 inline-flex rounded-lg bg-primary/10 p-2.5">
                                            <Icon className="h-5 w-5 text-primary" />
                                        </div>
                                        <CardTitle className="text-base">{title}</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <CardDescription>{desc}</CardDescription>
                                    </CardContent>
                                </Card>
                            </motion.div>
                        ))}
                    </motion.div>
                </PatternBlock>

                {/* Pricing */}
                <PatternBlock title="Pricing cards">
                    <motion.div
                        className="grid gap-6 sm:grid-cols-3"
                        {...(variants.cardContainerInView as MotionProps)}
                    >
                        {MOCK_PRICING.map((plan) => (
                            <motion.div key={plan.name} {...(variants.cardItem as MotionProps)}>
                                <Card className={`h-full flex flex-col ${plan.badge ? 'border-primary shadow-md' : ''}`}>
                                    <CardHeader className="pb-3">
                                        <div className="flex items-center justify-between">
                                            <CardTitle className="text-base">{plan.name}</CardTitle>
                                            {plan.badge && <Badge className="text-xs">{plan.badge}</Badge>}
                                        </div>
                                        <div className="mt-2">
                                            <span className="text-3xl font-bold">{plan.price}</span>
                                            {plan.price !== 'Custom' && (
                                                <span className="text-muted-foreground">/mo</span>
                                            )}
                                        </div>
                                        <CardDescription>{plan.description}</CardDescription>
                                    </CardHeader>
                                    <CardContent className="flex flex-1 flex-col justify-between space-y-4">
                                        <ul className="space-y-2">
                                            {plan.features.map((f) => (
                                                <li key={f.label} className="flex items-center gap-2 text-sm">
                                                    <Checkbox checked={f.included} disabled className="pointer-events-none" />
                                                    <span className={f.included ? '' : 'text-muted-foreground'}>{f.label}</span>
                                                </li>
                                            ))}
                                        </ul>
                                        <Button variant={plan.variant} className="w-full">{plan.cta}</Button>
                                    </CardContent>
                                </Card>
                            </motion.div>
                        ))}
                    </motion.div>
                </PatternBlock>

                {/* Testimonials */}
                <PatternBlock title="Testimonials (horizontal scroll)">
                    <ScrollArea className="w-full">
                        <div className="flex gap-4 pb-4" style={{ width: 'max-content' }}>
                            {MOCK_TESTIMONIALS.map((t) => (
                                <Card key={t.id} className="w-72 shrink-0">
                                    <CardContent className="pt-5 space-y-4">
                                        <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                                        <p className="text-sm leading-relaxed text-muted-foreground">"{t.quote}"</p>
                                        <div className="flex items-center gap-2">
                                            <Avatar className="h-8 w-8">
                                                <AvatarFallback className="text-xs">{t.initials}</AvatarFallback>
                                            </Avatar>
                                            <div>
                                                <p className="text-xs font-medium">{t.name}</p>
                                                <p className="text-xs text-muted-foreground">{t.role}</p>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </ScrollArea>
                </PatternBlock>

                {/* FAQ */}
                <PatternBlock title="FAQ (accordion)">
                    <Card>
                        <CardContent className="pt-4">
                            <Accordion type="single" collapsible className="w-full">
                                {MOCK_FAQ.map((item, i) => (
                                    <AccordionItem key={i} value={`faq-${i}`}>
                                        <AccordionTrigger>{item.q}</AccordionTrigger>
                                        <AccordionContent className="text-muted-foreground">{item.a}</AccordionContent>
                                    </AccordionItem>
                                ))}
                            </Accordion>
                        </CardContent>
                    </Card>
                </PatternBlock>
            </section>

            {/* ── Dashboard patterns ── */}
            <section className="space-y-10">
                <motion.h2 className="text-lg font-semibold border-b pb-2" {...(variants.fadeInView as MotionProps)}>
                    Dashboard patterns
                </motion.h2>

                {/* Stats row */}
                <PatternBlock title="Stats row">
                    <motion.div
                        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
                        {...(variants.cardContainerInView as MotionProps)}
                    >
                        {MOCK_STATS.map((stat) => (
                            <motion.div key={stat.label} {...(variants.cardItem as MotionProps)}>
                                <Card>
                                    <CardHeader className="pb-2">
                                        <CardDescription className="text-xs">{stat.label}</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="flex items-end justify-between">
                                            <span className="text-2xl font-bold">{stat.value}</span>
                                            <Badge variant="secondary" className="text-xs">{stat.trend}</Badge>
                                        </div>
                                    </CardContent>
                                </Card>
                            </motion.div>
                        ))}
                    </motion.div>
                </PatternBlock>

                {/* Activity feed */}
                <PatternBlock title="Activity feed">
                    <Card>
                        <CardHeader>
                            <div className="flex items-center gap-2">
                                <Activity className="h-4 w-4 text-primary" />
                                <CardTitle className="text-base">Recent Activity</CardTitle>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <ScrollArea className="h-56">
                                <div className="space-y-0 pr-3">
                                    {MOCK_ACTIVITY.map((item, i) => (
                                        <div key={item.id}>
                                            <div className="flex items-start justify-between gap-4 py-2.5">
                                                <span className="text-sm">{item.event}</span>
                                                <span className="shrink-0 text-xs text-muted-foreground">{item.time}</span>
                                            </div>
                                            {i < MOCK_ACTIVITY.length - 1 && <Separator />}
                                        </div>
                                    ))}
                                </div>
                            </ScrollArea>
                        </CardContent>
                    </Card>
                </PatternBlock>

                {/* Quick actions */}
                <PatternBlock title="Quick actions grid">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Quick Actions</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                {[
                                    { icon: Users, label: 'Manage users' },
                                    { icon: BarChart3, label: 'View reports' },
                                    { icon: Bell, label: 'Notifications' },
                                    { icon: Settings, label: 'Settings' },
                                    { icon: Server, label: 'Infrastructure' },
                                    { icon: Lock, label: 'Security' },
                                    { icon: Globe, label: 'Integrations' },
                                    { icon: Activity, label: 'Activity log' },
                                ].map(({ icon: Icon, label }) => (
                                    <Button
                                        key={label}
                                        variant="outline"
                                        className="flex h-auto flex-col gap-1.5 py-3"
                                    >
                                        <Icon className="h-4 w-4" />
                                        <span className="text-xs">{label}</span>
                                    </Button>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </PatternBlock>
            </section>
        </div>
    );
}
