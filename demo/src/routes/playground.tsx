import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { motion, type MotionProps } from 'motion/react';
import {
    Layers,
    Star,
    Zap,
    Lock,
    Globe,
    ArrowRight,
    Bell,
    Settings,
    BarChart3,
    Users,
    Activity,
    Server,
    MoreHorizontal,
    CheckCircle2,
    Info,
    AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetDescription } from '@/components/ui/sheet';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useMotion } from '@/lib/motion-provider';

export const Route = createFileRoute('/playground')({
    component: PlaygroundPage,
});

// ---------------------------------------------------------------------------
// Mock data — static, no auth calls
// ---------------------------------------------------------------------------

const MOCK_STATS = [
    { label: 'Total Users', value: '12,480', trend: '+8%', variant: 'default' as const },
    { label: 'Active Sessions', value: '342', trend: '+12%', variant: 'default' as const },
    { label: 'Organisations', value: '89', trend: '+3%', variant: 'secondary' as const },
    { label: 'Uptime', value: '99.97%', trend: 'stable', variant: 'secondary' as const },
];

const MOCK_USERS = [
    { id: '1', initials: 'AS', name: 'Amara Singh', email: 'amara@acme.dev', role: 'Admin', status: 'Active' },
    { id: '2', initials: 'RM', name: 'Raj Mehta', email: 'raj@acme.dev', role: 'Member', status: 'Active' },
    { id: '3', initials: 'PK', name: 'Priya Kumar', email: 'priya@acme.dev', role: 'Viewer', status: 'Inactive' },
    { id: '4', initials: 'DL', name: 'Diego López', email: 'diego@acme.dev', role: 'Member', status: 'Active' },
    { id: '5', initials: 'SC', name: 'Sofia Chen', email: 'sofia@acme.dev', role: 'Admin', status: 'Active' },
    { id: '6', initials: 'TO', name: 'Tunde Osei', email: 'tunde@acme.dev', role: 'Viewer', status: 'Inactive' },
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
        a: 'The current implementation is configured for Indian numbers (+91) via SMS. The phone plugin supports other regions — simply reconfigure the SMS provider and country code to expand globally.',
    },
    {
        q: 'Is session management automatic?',
        a: 'Yes. Sessions are created on sign-in, cached server-side for 7 days, and automatically invalidated on sign-out or expiry. You can also call revokeOtherSessions to force-logout other devices.',
    },
    {
        q: 'How are backup codes generated for 2FA?',
        a: 'When TOTP 2FA is enabled and verified, Better Auth generates a set of single-use backup codes. These are shown once and should be stored securely. Each code can be used in place of the TOTP token.',
    },
    {
        q: 'What happens if I delete my account?',
        a: 'All your session data, organisation memberships, and user record are permanently removed from the system. This action is irreversible and cannot be undone.',
    },
    {
        q: 'Can I self-host the auth service?',
        a: 'Absolutely. The CB Auth Service is a standard Node.js server that you can deploy anywhere — VPS, containers, or serverless. Configure your database, environment variables, and you\'re ready.',
    },
];

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

function PlaygroundPage() {
    const { variants } = useMotion();

    return (
        <TooltipProvider>
            <div className="space-y-20 py-4">
                {/* Page header */}
                <motion.div {...(variants.fadeInUp as MotionProps)} className="space-y-2">
                    <div className="flex items-center gap-2">
                        <Layers className="h-6 w-6 text-primary" />
                        <h1 className="text-3xl font-bold">UI Playground</h1>
                    </div>
                    <p className="text-muted-foreground max-w-2xl">
                        A comprehensive showcase of shadcn/ui components — landing patterns, dashboards, forms,
                        overlays, and data primitives, all ready to lift into your app.
                    </p>
                </motion.div>

                {/* Section 1: Landing Page Patterns */}
                <section className="space-y-12">
                    <motion.h2
                        className="text-xl font-semibold border-b pb-2"
                        {...(variants.fadeInView as MotionProps)}
                    >
                        1 — Landing Page Patterns
                    </motion.h2>

                    {/* Hero */}
                    <motion.div
                        {...(variants.fadeInUpView as MotionProps)}
                        className="rounded-2xl border bg-muted/30 p-10 text-center space-y-6"
                    >
                        <div className="flex flex-wrap justify-center gap-2">
                            {['Auth', 'Multi-tenant', 'Open source'].map((pill) => (
                                <Badge key={pill} variant="secondary">
                                    {pill}
                                </Badge>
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
                            <Button size="lg" className="gap-2">
                                Get started <ArrowRight className="h-4 w-4" />
                            </Button>
                            <Button size="lg" variant="outline">
                                View docs
                            </Button>
                        </div>
                    </motion.div>

                    {/* Feature Grid */}
                    <div className="space-y-4">
                        <h3 className="font-medium text-muted-foreground text-sm uppercase tracking-wider">
                            Feature Grid
                        </h3>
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
                    </div>

                    {/* Pricing */}
                    <div className="space-y-4">
                        <h3 className="font-medium text-muted-foreground text-sm uppercase tracking-wider">
                            Pricing Cards
                        </h3>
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
                                                {plan.badge && (
                                                    <Badge className="text-xs">{plan.badge}</Badge>
                                                )}
                                            </div>
                                            <div className="mt-2">
                                                <span className="text-3xl font-bold">{plan.price}</span>
                                                {plan.price !== 'Custom' && (
                                                    <span className="text-muted-foreground">/mo</span>
                                                )}
                                            </div>
                                            <CardDescription>{plan.description}</CardDescription>
                                        </CardHeader>
                                        <CardContent className="flex-1 flex flex-col justify-between space-y-4">
                                            <ul className="space-y-2">
                                                {plan.features.map((f) => (
                                                    <li key={f.label} className="flex items-center gap-2 text-sm">
                                                        <Checkbox
                                                            checked={f.included}
                                                            disabled
                                                            className="pointer-events-none"
                                                        />
                                                        <span className={f.included ? '' : 'text-muted-foreground'}>
                                                            {f.label}
                                                        </span>
                                                    </li>
                                                ))}
                                            </ul>
                                            <Button variant={plan.variant} className="w-full">
                                                {plan.cta}
                                            </Button>
                                        </CardContent>
                                    </Card>
                                </motion.div>
                            ))}
                        </motion.div>
                    </div>

                    {/* Testimonials */}
                    <div className="space-y-4">
                        <h3 className="font-medium text-muted-foreground text-sm uppercase tracking-wider">
                            Testimonials (ScrollArea)
                        </h3>
                        <ScrollArea className="w-full">
                            <div className="flex gap-4 pb-4" style={{ width: 'max-content' }}>
                                {MOCK_TESTIMONIALS.map((t) => (
                                    <Card key={t.id} className="w-72 shrink-0">
                                        <CardContent className="pt-5 space-y-4">
                                            <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                                            <p className="text-sm leading-relaxed text-muted-foreground">
                                                "{t.quote}"
                                            </p>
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
                    </div>

                    {/* FAQ */}
                    <div className="space-y-4">
                        <h3 className="font-medium text-muted-foreground text-sm uppercase tracking-wider">
                            FAQ (Accordion)
                        </h3>
                        <Card>
                            <CardContent className="pt-4">
                                <Accordion type="single" collapsible className="w-full">
                                    {MOCK_FAQ.map((item, i) => (
                                        <AccordionItem key={i} value={`faq-${i}`}>
                                            <AccordionTrigger>{item.q}</AccordionTrigger>
                                            <AccordionContent className="text-muted-foreground">
                                                {item.a}
                                            </AccordionContent>
                                        </AccordionItem>
                                    ))}
                                </Accordion>
                            </CardContent>
                        </Card>
                    </div>
                </section>

                {/* Section 2: Dashboard Patterns */}
                <section className="space-y-10">
                    <motion.h2
                        className="text-xl font-semibold border-b pb-2"
                        {...(variants.fadeInView as MotionProps)}
                    >
                        2 — Dashboard Patterns
                    </motion.h2>

                    {/* Stats row */}
                    <div className="space-y-4">
                        <h3 className="font-medium text-muted-foreground text-sm uppercase tracking-wider">
                            Stats Row
                        </h3>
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
                                                <Badge variant={stat.variant} className="text-xs">
                                                    {stat.trend}
                                                </Badge>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </motion.div>
                            ))}
                        </motion.div>
                    </div>

                    {/* Data Table */}
                    <div className="space-y-4">
                        <h3 className="font-medium text-muted-foreground text-sm uppercase tracking-wider">
                            Data Table
                        </h3>
                        <Card>
                            <CardContent className="pt-4">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>User</TableHead>
                                            <TableHead>Email</TableHead>
                                            <TableHead>Role</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead className="w-10" />
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {MOCK_USERS.map((user) => (
                                            <TableRow key={user.id}>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <Avatar className="h-7 w-7">
                                                            <AvatarFallback className="text-xs">
                                                                {user.initials}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                        <span className="text-sm font-medium">{user.name}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="text-muted-foreground text-xs">
                                                    {user.email}
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant="outline" className="text-xs">
                                                        {user.role}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge
                                                        variant={user.status === 'Active' ? 'default' : 'secondary'}
                                                        className="text-xs"
                                                    >
                                                        {user.status}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button variant="ghost" size="icon" className="h-7 w-7">
                                                                <MoreHorizontal className="h-4 w-4" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end">
                                                            <DropdownMenuItem>View profile</DropdownMenuItem>
                                                            <DropdownMenuItem>Change role</DropdownMenuItem>
                                                            <DropdownMenuItem className="text-destructive">
                                                                Remove
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Activity Feed */}
                    <div className="space-y-4">
                        <h3 className="font-medium text-muted-foreground text-sm uppercase tracking-wider">
                            Activity Feed (ScrollArea)
                        </h3>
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
                                                    <span className="shrink-0 text-xs text-muted-foreground">
                                                        {item.time}
                                                    </span>
                                                </div>
                                                {i < MOCK_ACTIVITY.length - 1 && <Separator />}
                                            </div>
                                        ))}
                                    </div>
                                </ScrollArea>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Quick Actions */}
                    <div className="space-y-4">
                        <h3 className="font-medium text-muted-foreground text-sm uppercase tracking-wider">
                            Quick Actions
                        </h3>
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
                    </div>
                </section>

                {/* Section 3: Forms & Controls */}
                <section className="space-y-6">
                    <motion.h2
                        className="text-xl font-semibold border-b pb-2"
                        {...(variants.fadeInView as MotionProps)}
                    >
                        3 — Forms & Controls
                    </motion.h2>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">All form primitives</CardTitle>
                            <CardDescription>Text, select, checkboxes, switches, and progress.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {/* Text inputs */}
                            <div className="space-y-3">
                                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Inputs
                                </p>
                                <div className="grid gap-3 sm:grid-cols-3">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="pg-text">Text</Label>
                                        <Input id="pg-text" placeholder="Your name" />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="pg-email">Email</Label>
                                        <Input id="pg-email" type="email" placeholder="you@example.com" />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="pg-pass">Password</Label>
                                        <Input id="pg-pass" type="password" placeholder="••••••••" />
                                    </div>
                                </div>
                            </div>

                            <Separator />

                            {/* Textarea */}
                            <div className="space-y-1.5">
                                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Textarea
                                </p>
                                <Textarea placeholder="Write a short bio…" rows={3} />
                            </div>

                            <Separator />

                            {/* Select */}
                            <div className="space-y-1.5">
                                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Select
                                </p>
                                <div className="max-w-xs space-y-1.5">
                                    <Label htmlFor="pg-role">Role</Label>
                                    <Select>
                                        <SelectTrigger id="pg-role">
                                            <SelectValue placeholder="Pick a role…" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="admin">Admin</SelectItem>
                                            <SelectItem value="member">Member</SelectItem>
                                            <SelectItem value="viewer">Viewer</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <Separator />

                            {/* Checkboxes */}
                            <div className="space-y-2">
                                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Checkbox
                                </p>
                                <div className="flex flex-col gap-2 sm:flex-row sm:gap-6">
                                    {[
                                        { id: 'pg-remember', label: 'Remember me', defaultChecked: true },
                                        { id: 'pg-subscribe', label: 'Subscribe to emails', defaultChecked: false },
                                        { id: 'pg-terms', label: 'I agree to the terms', defaultChecked: false },
                                    ].map(({ id, label, defaultChecked }) => (
                                        <CheckboxWithLabel key={id} id={id} label={label} defaultChecked={defaultChecked} />
                                    ))}
                                </div>
                            </div>

                            <Separator />

                            {/* Switches */}
                            <div className="space-y-2">
                                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Switch
                                </p>
                                <div className="flex flex-col gap-3 sm:flex-row sm:gap-8">
                                    {[
                                        { id: 'pg-dark', label: 'Dark mode', defaultChecked: false },
                                        { id: 'pg-notif', label: 'Notifications', defaultChecked: true },
                                        { id: 'pg-2fa', label: 'Require 2FA', defaultChecked: false },
                                    ].map(({ id, label, defaultChecked }) => (
                                        <SwitchWithLabel key={id} id={id} label={label} defaultChecked={defaultChecked} />
                                    ))}
                                </div>
                            </div>

                            <Separator />

                            {/* Progress */}
                            <div className="space-y-3">
                                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Progress
                                </p>
                                <div className="space-y-3 max-w-sm">
                                    {[
                                        { value: 25, label: 'Profile setup — 25%' },
                                        { value: 60, label: 'Storage used — 60%' },
                                        { value: 100, label: 'Onboarding complete — 100%' },
                                    ].map(({ value, label }) => (
                                        <div key={label} className="space-y-1">
                                            <div className="flex justify-between text-xs text-muted-foreground">
                                                <span>{label}</span>
                                            </div>
                                            <Progress value={value} />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </section>

                {/* Section 4: Feedback & Overlays */}
                <section className="space-y-6">
                    <motion.h2
                        className="text-xl font-semibold border-b pb-2"
                        {...(variants.fadeInView as MotionProps)}
                    >
                        4 — Feedback & Overlays
                    </motion.h2>

                    {/* Alerts */}
                    <div className="space-y-3">
                        <h3 className="font-medium text-muted-foreground text-sm uppercase tracking-wider">
                            Alerts
                        </h3>
                        <div className="space-y-3">
                            <Alert>
                                <Info className="h-4 w-4" />
                                <AlertTitle>Heads up</AlertTitle>
                                <AlertDescription>
                                    Your session will expire in 30 minutes. Save any unsaved work.
                                </AlertDescription>
                            </Alert>
                            <Alert variant="success">
                                <CheckCircle2 className="h-4 w-4" />
                                <AlertTitle>Password updated</AlertTitle>
                                <AlertDescription>
                                    Your password has been changed successfully. All other sessions have been revoked.
                                </AlertDescription>
                            </Alert>
                            <Alert variant="destructive">
                                <AlertCircle className="h-4 w-4" />
                                <AlertTitle>Authentication failed</AlertTitle>
                                <AlertDescription>
                                    Invalid credentials. Please check your email and password and try again.
                                </AlertDescription>
                            </Alert>
                        </div>
                    </div>

                    {/* Skeleton */}
                    <div className="space-y-3">
                        <h3 className="font-medium text-muted-foreground text-sm uppercase tracking-wider">
                            Skeleton (loading state)
                        </h3>
                        <Card className="max-w-sm">
                            <CardContent className="pt-5 flex gap-4">
                                <Skeleton className="h-12 w-12 rounded-full shrink-0" />
                                <div className="flex-1 space-y-2 pt-1">
                                    <Skeleton className="h-3.5 w-3/4" />
                                    <Skeleton className="h-3 w-1/2" />
                                    <Skeleton className="h-3 w-full" />
                                    <Skeleton className="h-3 w-4/5" />
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Overlays row */}
                    <div className="space-y-3">
                        <h3 className="font-medium text-muted-foreground text-sm uppercase tracking-wider">
                            Overlays
                        </h3>
                        <div className="flex flex-wrap gap-3">
                            {/* Dialog */}
                            <Dialog>
                                <DialogTrigger asChild>
                                    <Button variant="outline">Open Dialog</Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Edit profile</DialogTitle>
                                        <DialogDescription>
                                            Update your display name. Click save when you're done.
                                        </DialogDescription>
                                    </DialogHeader>
                                    <div className="space-y-3 py-2">
                                        <div className="space-y-1.5">
                                            <Label htmlFor="dialog-name">Name</Label>
                                            <Input id="dialog-name" placeholder="Your name" />
                                        </div>
                                    </div>
                                    <div className="flex justify-end gap-2">
                                        <Button variant="outline">Cancel</Button>
                                        <Button>Save changes</Button>
                                    </div>
                                </DialogContent>
                            </Dialog>

                            {/* AlertDialog */}
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="outline">Open AlertDialog</Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            This action cannot be undone. This will permanently delete the selected
                                            resource.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction>Confirm</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>

                            {/* Sheet */}
                            <Sheet>
                                <SheetTrigger asChild>
                                    <Button variant="outline">Open Sheet</Button>
                                </SheetTrigger>
                                <SheetContent>
                                    <SheetHeader>
                                        <SheetTitle>Notification Center</SheetTitle>
                                        <SheetDescription>Your recent activity and alerts.</SheetDescription>
                                    </SheetHeader>
                                    <div className="mt-6 space-y-0">
                                        {MOCK_ACTIVITY.slice(0, 5).map((item, i) => (
                                            <div key={item.id}>
                                                <div className="py-3">
                                                    <p className="text-sm">{item.event}</p>
                                                    <p className="text-xs text-muted-foreground mt-0.5">{item.time}</p>
                                                </div>
                                                {i < 4 && <Separator />}
                                            </div>
                                        ))}
                                    </div>
                                </SheetContent>
                            </Sheet>

                            {/* Popover */}
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline">Open Popover</Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-64">
                                    <div className="flex items-center gap-3">
                                        <Avatar>
                                            <AvatarFallback>AS</AvatarFallback>
                                        </Avatar>
                                        <div>
                                            <p className="text-sm font-medium">Amara Singh</p>
                                            <p className="text-xs text-muted-foreground">amara@acme.dev</p>
                                        </div>
                                    </div>
                                    <Separator className="my-3" />
                                    <div className="flex gap-2">
                                        <Button size="sm" variant="outline" className="flex-1">
                                            Profile
                                        </Button>
                                        <Button size="sm" variant="outline" className="flex-1">
                                            Sign out
                                        </Button>
                                    </div>
                                </PopoverContent>
                            </Popover>

                            {/* Tooltip */}
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button variant="outline">Hover for Tooltip</Button>
                                </TooltipTrigger>
                                <TooltipContent>This action cannot be undone</TooltipContent>
                            </Tooltip>
                        </div>
                    </div>
                </section>

                {/* Section 5: Data & Layout */}
                <section className="space-y-6">
                    <motion.h2
                        className="text-xl font-semibold border-b pb-2"
                        {...(variants.fadeInView as MotionProps)}
                    >
                        5 — Data & Layout
                    </motion.h2>

                    {/* Avatars */}
                    <div className="space-y-3">
                        <h3 className="font-medium text-muted-foreground text-sm uppercase tracking-wider">
                            Avatar (sizes)
                        </h3>
                        <div className="flex items-center gap-4">
                            {[
                                { initials: 'AS', size: 'h-8 w-8', text: 'text-xs' },
                                { initials: 'RM', size: 'h-10 w-10', text: 'text-sm' },
                                { initials: 'PK', size: 'h-12 w-12', text: 'text-sm' },
                                { initials: 'DL', size: 'h-16 w-16', text: 'text-base' },
                            ].map(({ initials, size, text }) => (
                                <Avatar key={initials} className={size}>
                                    <AvatarFallback className={text}>{initials}</AvatarFallback>
                                </Avatar>
                            ))}
                        </div>
                    </div>

                    {/* Badges */}
                    <div className="space-y-3">
                        <h3 className="font-medium text-muted-foreground text-sm uppercase tracking-wider">
                            Badge (variants)
                        </h3>
                        <div className="flex flex-wrap gap-2">
                            <Badge variant="default">Default</Badge>
                            <Badge variant="secondary">Secondary</Badge>
                            <Badge variant="outline">Outline</Badge>
                            <Badge variant="destructive">Destructive</Badge>
                        </div>
                    </div>

                    {/* Tabs */}
                    <div className="space-y-3">
                        <h3 className="font-medium text-muted-foreground text-sm uppercase tracking-wider">
                            Tabs
                        </h3>
                        <Tabs defaultValue="overview">
                            <TabsList>
                                <TabsTrigger value="overview">Overview</TabsTrigger>
                                <TabsTrigger value="analytics">Analytics</TabsTrigger>
                            </TabsList>
                            <TabsContent value="overview">
                                <Card>
                                    <CardContent className="pt-4">
                                        <p className="text-sm text-muted-foreground">
                                            Overview tab — summary metrics, recent events, and quick actions are
                                            displayed here.
                                        </p>
                                    </CardContent>
                                </Card>
                            </TabsContent>
                            <TabsContent value="analytics">
                                <Card>
                                    <CardContent className="pt-4">
                                        <p className="text-sm text-muted-foreground">
                                            Analytics tab — charts, conversion funnels, and session heatmaps live
                                            here.
                                        </p>
                                    </CardContent>
                                </Card>
                            </TabsContent>
                        </Tabs>
                    </div>

                    {/* Separator */}
                    <div className="space-y-3">
                        <h3 className="font-medium text-muted-foreground text-sm uppercase tracking-wider">
                            Separator
                        </h3>
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <p className="text-xs text-muted-foreground">Horizontal</p>
                                <Separator />
                            </div>
                            <div className="flex items-center gap-4">
                                <p className="text-xs text-muted-foreground">Vertical</p>
                                <div className="flex h-6 items-center gap-4">
                                    <span className="text-sm">Left</span>
                                    <Separator orientation="vertical" />
                                    <span className="text-sm">Right</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </TooltipProvider>
    );
}

// ---------------------------------------------------------------------------
// Small stateful helpers
// ---------------------------------------------------------------------------

function CheckboxWithLabel({
    id,
    label,
    defaultChecked,
}: {
    id: string;
    label: string;
    defaultChecked: boolean;
}) {
    const [checked, setChecked] = useState(defaultChecked);
    return (
        <div className="flex items-center gap-2">
            <Checkbox
                id={id}
                checked={checked}
                onCheckedChange={(v) => setChecked(Boolean(v))}
            />
            <Label htmlFor={id} className="cursor-pointer text-sm font-normal">
                {label}
            </Label>
        </div>
    );
}

function SwitchWithLabel({
    id,
    label,
    defaultChecked,
}: {
    id: string;
    label: string;
    defaultChecked: boolean;
}) {
    const [checked, setChecked] = useState(defaultChecked);
    return (
        <div className="flex items-center gap-2">
            <Switch id={id} checked={checked} onCheckedChange={setChecked} />
            <Label htmlFor={id} className="cursor-pointer text-sm font-normal">
                {label}
            </Label>
        </div>
    );
}
