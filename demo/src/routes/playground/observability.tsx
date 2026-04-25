import { useEffect, useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { motion, type MotionProps } from 'motion/react';
import { Activity, Send, Flag, FlaskConical, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useMotion } from '@/lib/motion-provider';
import { logFirebaseEvent, FIREBASE_MEASUREMENT_ID } from '@/lib/firebase';
import {
    activateRemoteConfig,
    getAllRemoteConfigValues,
    logExperimentConversion,
} from '@/features/experiments/firebase-experiments';
import { useFlag } from '@/features/experiments/use-flag';
import { useExperiment } from '@/features/experiments/use-experiment';

export const Route = createFileRoute('/playground/observability')({
    component: ObservabilityPage,
});

// ─── Analytics tester ─────────────────────────────────────────────────────────

function AnalyticsTester() {
    const [eventName, setEventName] = useState('playground_button_clicked');
    const [paramKey, setParamKey] = useState('source');
    const [paramValue, setParamValue] = useState('observability_playground');

    const fire = () => {
        const params = paramKey ? { [paramKey]: paramValue } : undefined;
        void logFirebaseEvent(eventName, params);
        toast.success(`Sent "${eventName}"`, {
            description: paramKey ? `${paramKey}=${paramValue}` : 'no params',
        });
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center gap-2">
                    <Send className="h-4 w-4 text-primary" />
                    <CardTitle className="text-base">Analytics tester</CardTitle>
                </div>
                <CardDescription>
                    Fires a custom GA4 event directly to{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">google-analytics.com/g/collect</code>.
                    Inspect DevTools → Network → filter <code>collect</code> to confirm. Ad
                    blockers will drop these requests.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-1.5">
                        <Label htmlFor="evt-name">Event name</Label>
                        <Input
                            id="evt-name"
                            value={eventName}
                            onChange={(e) => setEventName(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="evt-key">Param key</Label>
                        <Input
                            id="evt-key"
                            value={paramKey}
                            onChange={(e) => setParamKey(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="evt-val">Param value</Label>
                        <Input
                            id="evt-val"
                            value={paramValue}
                            onChange={(e) => setParamValue(e.target.value)}
                        />
                    </div>
                </div>
                <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">
                        Measurement ID: <code>{FIREBASE_MEASUREMENT_ID}</code>
                    </p>
                    <Button size="sm" onClick={fire}>
                        <Send className="h-4 w-4" />
                        Fire event
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}

// ─── Remote Config viewer ─────────────────────────────────────────────────────

type RcRow = { key: string; value: string; source: string };

function RemoteConfigViewer() {
    const [rows, setRows] = useState<RcRow[] | null>(null);
    const [loading, setLoading] = useState(false);

    const refresh = async () => {
        setLoading(true);
        try {
            const all = await getAllRemoteConfigValues();
            if (!all) {
                setRows([]);
                return;
            }
            setRows(
                Object.entries(all)
                    .map(([key, v]) => ({
                        key,
                        value: v.asString(),
                        source: v.getSource(),
                    }))
                    .sort((a, b) => a.key.localeCompare(b.key)),
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void refresh();
    }, []);

    // Demo flag — define `playground_demo_flag` (boolean) in Firebase Console
    // to see it flip here.
    const demoFlag = useFlag('playground_demo_flag', 'boolean', false);

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <Flag className="h-4 w-4 text-primary" />
                        <CardTitle className="text-base">Remote Config</CardTitle>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => void refresh()} disabled={loading}>
                        <RefreshCw className={loading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
                        Refresh
                    </Button>
                </div>
                <CardDescription>
                    Live values from the Firebase Console. Demo flag{' '}
                    <code className="rounded bg-muted px-1 py-0.5 text-xs">playground_demo_flag</code>:{' '}
                    <Badge variant={demoFlag ? 'default' : 'outline'}>
                        {String(demoFlag)}
                    </Badge>
                </CardDescription>
            </CardHeader>
            <CardContent>
                {rows === null ? (
                    <p className="text-sm text-muted-foreground">Loading…</p>
                ) : rows.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        No parameters defined yet. Add some in Firebase Console → Remote Config.
                    </p>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Key</TableHead>
                                <TableHead>Value</TableHead>
                                <TableHead className="w-32">Source</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {rows.map((r) => (
                                <TableRow key={r.key}>
                                    <TableCell className="font-mono text-xs">{r.key}</TableCell>
                                    <TableCell className="font-mono text-xs">{r.value}</TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className="text-[10px]">
                                            {r.source}
                                        </Badge>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    );
}

// ─── A/B harness ──────────────────────────────────────────────────────────────

const PRICING_VARIANTS = {
    control: <span className="text-2xl font-bold">$29/mo</span>,
    anchor_high: (
        <span className="space-x-2">
            <span className="text-base text-muted-foreground line-through">$49/mo</span>
            <span className="text-2xl font-bold">$29/mo</span>
        </span>
    ),
    annual_first: (
        <span className="space-x-2">
            <span className="text-2xl font-bold">$290/yr</span>
            <span className="text-xs text-muted-foreground">($24/mo billed annually)</span>
        </span>
    ),
} as const;

const HEADLINE_VARIANTS = {
    control: <span>Sign in to your account</span>,
    benefit: <span>Pick up where you left off — in seconds</span>,
    urgency: <span>Your team is waiting. Sign back in.</span>,
} as const;

const CTA_VARIANTS = {
    primary: 'default',
    success: 'default',
    outline: 'outline',
} as const;

function ExperimentCard({
    title,
    description,
    experimentId,
    variants,
    defaultVariant,
    convertParams,
}: {
    title: string;
    description: string;
    experimentId: string;
    variants: Record<string, React.ReactNode>;
    defaultVariant: string;
    convertParams?: Record<string, unknown>;
}) {
    const { variant, node } = useExperiment(experimentId, variants, defaultVariant);

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">{title}</CardTitle>
                    <Badge variant="outline" className="font-mono text-[10px]">
                        {variant}
                    </Badge>
                </div>
                <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="rounded-md border border-dashed bg-muted/30 p-6">
                    <div className="flex items-center justify-center text-center">{node}</div>
                </div>
                <div className="flex items-center justify-between">
                    <code className="text-xs text-muted-foreground">
                        {experimentId} = {variant}
                    </code>
                    <Button
                        size="sm"
                        onClick={() => {
                            logExperimentConversion(experimentId, variant, convertParams);
                            toast.success(`Conversion logged: ${experimentId}=${variant}`);
                        }}
                    >
                        Convert
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}

type CtaColorVariant = 'primary' | 'success' | 'outline';

function CtaColorExperiment() {
    const { variant } = useExperiment<CtaColorVariant>(
        'cta_color',
        { primary: null, success: null, outline: null },
        'primary',
    );
    const buttonVariant = CTA_VARIANTS[variant];
    const className =
        variant === 'success'
            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
            : undefined;

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base">CTA color (cta_color)</CardTitle>
                    <Badge variant="outline" className="font-mono text-[10px]">
                        {variant}
                    </Badge>
                </div>
                <CardDescription>
                    Variant changes the visual treatment of the conversion button.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="rounded-md border border-dashed bg-muted/30 p-6">
                    <div className="flex items-center justify-center">
                        <Button
                            variant={buttonVariant}
                            className={className}
                            onClick={() => {
                                logExperimentConversion('cta_color', variant);
                                toast.success(`Conversion logged: cta_color=${variant}`);
                            }}
                        >
                            Start free trial
                        </Button>
                    </div>
                </div>
                <code className="text-xs text-muted-foreground">cta_color = {variant}</code>
            </CardContent>
        </Card>
    );
}

function ExperimentsHarness() {
    return (
        <div className="space-y-4">
            <div className="flex items-start gap-2">
                <FlaskConical className="mt-0.5 h-4 w-4 text-primary" />
                <div>
                    <h2 className="text-lg font-semibold">A/B experiments</h2>
                    <p className="text-sm text-muted-foreground">
                        Each card binds to a Remote Config string parameter. Define the parameter in
                        Firebase Console with values matching the variant keys, then create an A/B
                        experiment using GA4 as the activation source.
                    </p>
                </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
                <ExperimentCard
                    title="Pricing anchor (pricing_anchor)"
                    description="Three pricing layouts to test conversion impact."
                    experimentId="pricing_anchor"
                    variants={PRICING_VARIANTS}
                    defaultVariant="control"
                />
                <ExperimentCard
                    title="Hero headline (hero_headline)"
                    description="Different value-prop framings for the sign-in headline."
                    experimentId="hero_headline"
                    variants={HEADLINE_VARIANTS}
                    defaultVariant="control"
                />
                <CtaColorExperiment />
            </div>
        </div>
    );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

function ObservabilityPage() {
    const { variants } = useMotion();

    // Eagerly trigger RC activation so the table populates faster on first load.
    useEffect(() => {
        void activateRemoteConfig();
    }, []);

    return (
        <div className="space-y-10 py-4">
            <motion.div {...(variants.fadeInUp as MotionProps)} className="space-y-2">
                <div className="flex items-center gap-2">
                    <Activity className="h-6 w-6 text-primary" />
                    <h1 className="text-3xl font-bold tracking-tight">Observability</h1>
                </div>
                <p className="max-w-2xl text-muted-foreground">
                    Firebase Analytics, Remote Config, and A/B experiments — wired up with the
                    stock Firebase SDKs. Requests go directly to Google&apos;s domains; ad blockers
                    will silently drop them for affected users.
                </p>
            </motion.div>

            <Separator />

            <AnalyticsTester />
            <RemoteConfigViewer />
            <ExperimentsHarness />
        </div>
    );
}
