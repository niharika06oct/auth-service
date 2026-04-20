import { createFileRoute, Link, redirect } from '@tanstack/react-router';
import { motion, type MotionProps } from 'motion/react';
import { Mail, Smartphone, Globe, ShieldCheck, ArrowRight, Lock, Building2, Zap, Shield, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LANDING_AUTH_METHODS, LANDING_FEATURES } from '@/features/auth/constants';
import { useMotion } from '@/lib/motion-provider';

export const Route = createFileRoute('/')({
    beforeLoad: async ({ context }) => {
        if (context.serverSession) throw redirect({ to: '/dashboard' });
    },
    component: LandingPage,
});

const landingMethodIcons = {
    mail: Mail,
    smartphone: Smartphone,
    globe: Globe,
    'shield-check': ShieldCheck,
} as const;

const landingFeatureIcons = {
    lock: Lock,
    building: Building2,
    zap: Zap,
} as const;

function LandingPage() {
    const { variants } = useMotion();

    return (
        <div className="space-y-20 py-12">
            {/* Hero */}
            <motion.section className="text-center" {...(variants.fadeInUp as MotionProps)}>
                <motion.div
                    className="mb-4 inline-flex items-center gap-2 rounded-full border bg-muted px-4 py-1.5 text-sm text-muted-foreground"
                    {...(variants.heroItem(0.1) as MotionProps)}
                >
                    <ShieldCheck className="h-4 w-4 text-primary" />
                    Powered by Better Auth v1.6
                </motion.div>

                <motion.h1
                    className="mt-6 text-4xl font-bold tracking-tight sm:text-6xl"
                    {...(variants.heroItem(0.2) as MotionProps)}
                >
                    All auth methods,
                    <br />
                    <span className="text-primary">one place.</span>
                </motion.h1>

                <motion.p
                    className="mt-6 max-w-2xl mx-auto text-lg text-muted-foreground"
                    {...(variants.heroItem(0.3) as MotionProps)}
                >
                    A live showcase of the CB Auth Service — email + password, phone OTP, Google OAuth, and TOTP 2FA
                    working against a real Better Auth backend.
                </motion.p>

                <motion.div
                    className="mt-10 flex flex-wrap items-center justify-center gap-4"
                    {...(variants.heroItem(0.4) as MotionProps)}
                >
                    <Button asChild size="lg" className="gap-2">
                        <Link to="/login">
                            Try it now
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    </Button>
                    <Button asChild variant="outline" size="lg">
                        <a href="http://localhost:4000/api/auth/reference" target="_blank" rel="noopener noreferrer">
                            API Reference
                        </a>
                    </Button>
                </motion.div>

                {/* Feature pills */}
                <motion.div
                    className="mt-8 flex flex-wrap items-center justify-center gap-3"
                    {...(variants.heroItem(0.5) as MotionProps)}
                >
                    {LANDING_FEATURES.map((feature) => {
                        const Icon = landingFeatureIcons[feature.icon];
                        return (
                            <span
                                key={feature.text}
                                className="flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground"
                            >
                                <Icon className="h-3.5 w-3.5" />
                                {feature.text}
                            </span>
                        );
                    })}
                </motion.div>
            </motion.section>

            {/* Auth Method Cards */}
            <section>
                <motion.h2
                    className="mb-8 text-center text-2xl font-semibold"
                    {...(variants.fadeInView as MotionProps)}
                >
                    Supported authentication methods
                </motion.h2>

                <motion.div
                    className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
                    {...(variants.cardContainerInView as MotionProps)}
                >
                    {LANDING_AUTH_METHODS.map((method) => {
                        const Icon = landingMethodIcons[method.icon];
                        return (
                            <motion.div key={method.title} {...(variants.cardItem as MotionProps)}>
                                <Card className="h-full transition-shadow hover:shadow-md">
                                    <CardHeader className="pb-3">
                                        <div className={`mb-3 inline-flex rounded-lg p-2.5 ${method.bg}`}>
                                            <Icon className={`h-5 w-5 ${method.color}`} />
                                        </div>
                                        <div className="flex items-start justify-between gap-2">
                                            <CardTitle className="text-base">{method.title}</CardTitle>
                                            <Badge variant="secondary" className="shrink-0 text-xs">
                                                {method.badge}
                                            </Badge>
                                        </div>
                                    </CardHeader>
                                    <CardContent>
                                        <CardDescription className="text-sm leading-relaxed">
                                            {method.description}
                                        </CardDescription>
                                    </CardContent>
                                </Card>
                            </motion.div>
                        );
                    })}
                </motion.div>
            </section>

            {/* Explore section */}
            <section>
                <motion.h2
                    className="mb-8 text-center text-2xl font-semibold"
                    {...(variants.fadeInView as MotionProps)}
                >
                    Explore the playground
                </motion.h2>
                <motion.div
                    className="grid gap-6 sm:grid-cols-2"
                    {...(variants.cardContainerInView as MotionProps)}
                >
                    <motion.div {...(variants.cardItem as MotionProps)}>
                        <Card className="h-full transition-shadow hover:shadow-md">
                            <CardHeader className="pb-3">
                                <div className="mb-3 inline-flex rounded-lg bg-primary/10 p-2.5">
                                    <Shield className="h-5 w-5 text-primary" />
                                </div>
                                <div className="flex items-start justify-between gap-2">
                                    <CardTitle className="text-base">Security Center</CardTitle>
                                    <Badge variant="secondary" className="shrink-0 text-xs">Auth required</Badge>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <CardDescription className="text-sm leading-relaxed">
                                    Change your password with live strength feedback, review and revoke active
                                    sessions, and permanently delete your account — all on one page.
                                </CardDescription>
                                <Button asChild variant="outline" size="sm" className="mt-4 gap-2">
                                    <Link to="/security">
                                        Open Security Center
                                        <ArrowRight className="h-4 w-4" />
                                    </Link>
                                </Button>
                            </CardContent>
                        </Card>
                    </motion.div>

                    <motion.div {...(variants.cardItem as MotionProps)}>
                        <Card className="h-full transition-shadow hover:shadow-md">
                            <CardHeader className="pb-3">
                                <div className="mb-3 inline-flex rounded-lg bg-primary/10 p-2.5">
                                    <Layers className="h-5 w-5 text-primary" />
                                </div>
                                <div className="flex items-start justify-between gap-2">
                                    <CardTitle className="text-base">UI Playground</CardTitle>
                                    <Badge variant="outline" className="shrink-0 text-xs">Public</Badge>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <CardDescription className="text-sm leading-relaxed">
                                    Browse every shadcn/ui component in context — landing patterns, dashboard
                                    cards, data tables, forms, and overlay primitives, all with real mock data.
                                </CardDescription>
                                <Button asChild variant="outline" size="sm" className="mt-4 gap-2">
                                    <Link to="/playground">
                                        Open Playground
                                        <ArrowRight className="h-4 w-4" />
                                    </Link>
                                </Button>
                            </CardContent>
                        </Card>
                    </motion.div>
                </motion.div>
            </section>

            {/* CTA */}
            <motion.section
                className="rounded-2xl border bg-muted/50 p-10 text-center"
                {...(variants.fadeInUpView as MotionProps)}
            >
                <h2 className="text-2xl font-semibold">Ready to explore?</h2>
                <p className="mt-2 text-muted-foreground">
                    Sign in with any method and see the session, org binding, and 2FA setup in action.
                </p>
                <Button asChild size="lg" className="mt-6 gap-2">
                    <Link to="/login">
                        Get started
                        <ArrowRight className="h-4 w-4" />
                    </Link>
                </Button>
            </motion.section>
        </div>
    );
}
