import { createFileRoute } from '@tanstack/react-router';
import { motion, type MotionProps } from 'motion/react';
import { Palette } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useMotion } from '@/lib/motion-provider';

export const Route = createFileRoute('/playground/colors')({
    component: ColorsPage,
});

function Swatch({ token, label, bg, fg }: { token: string; label: string; bg: string; fg?: string }) {
    return (
        <div className="space-y-1.5">
            <div
                className="h-14 w-full rounded-lg border"
                style={{ background: `var(${token})` }}
            />
            <div>
                <p className="text-xs font-medium">{label}</p>
                <code className="text-[10px] text-muted-foreground">{token}</code>
            </div>
        </div>
    );
}

function PairedSwatch({ bgToken, fgToken, label }: { bgToken: string; fgToken: string; label: string }) {
    return (
        <div className="space-y-1.5">
            <div
                className="flex h-14 w-full items-center justify-center rounded-lg border text-xs font-medium"
                style={{
                    background: `var(${bgToken})`,
                    color: `var(${fgToken})`,
                }}
            >
                {label}
            </div>
            <div>
                <p className="text-xs font-medium">{label}</p>
                <code className="text-[10px] text-muted-foreground">{bgToken}</code>
            </div>
        </div>
    );
}

function ColorsPage() {
    const { variants } = useMotion();

    return (
        <div className="space-y-10 py-4">
            {/* Header */}
            <motion.div {...(variants.fadeInUp as MotionProps)} className="space-y-2">
                <div className="flex items-center gap-2">
                    <Palette className="h-6 w-6 text-primary" />
                    <h1 className="text-3xl font-bold tracking-tight">Colors</h1>
                </div>
                <p className="text-muted-foreground">
                    Semantic color tokens defined as CSS custom properties. All colors adapt to light and dark mode.
                </p>
            </motion.div>

            <Separator />

            {/* Semantic Pairs */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Semantic Color Pairs</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                        <PairedSwatch bgToken="--background" fgToken="--foreground" label="Background" />
                        <PairedSwatch bgToken="--card" fgToken="--card-foreground" label="Card" />
                        <PairedSwatch bgToken="--popover" fgToken="--popover-foreground" label="Popover" />
                        <PairedSwatch bgToken="--primary" fgToken="--primary-foreground" label="Primary" />
                        <PairedSwatch bgToken="--secondary" fgToken="--secondary-foreground" label="Secondary" />
                        <PairedSwatch bgToken="--muted" fgToken="--muted-foreground" label="Muted" />
                        <PairedSwatch bgToken="--accent" fgToken="--accent-foreground" label="Accent" />
                        <PairedSwatch bgToken="--destructive" fgToken="--destructive-foreground" label="Destructive" />
                    </div>
                </CardContent>
            </Card>

            {/* Utility Colors */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Utility Tokens</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-6">
                        <Swatch token="--border" label="Border" />
                        <Swatch token="--input" label="Input" />
                        <Swatch token="--ring" label="Ring" />
                    </div>
                </CardContent>
            </Card>

            {/* Chart Colors */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Chart Palette</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-5 gap-4">
                        {[1, 2, 3, 4, 5].map((n) => (
                            <div key={n} className="space-y-1.5">
                                <div
                                    className="h-16 w-full rounded-lg"
                                    style={{ background: `var(--chart-${n})` }}
                                />
                                <div>
                                    <p className="text-xs font-medium">Chart {n}</p>
                                    <code className="text-[10px] text-muted-foreground">--chart-{n}</code>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Visual bar preview */}
                    <div className="mt-6 flex h-6 w-full overflow-hidden rounded-full">
                        {[1, 2, 3, 4, 5].map((n) => (
                            <div key={n} className="flex-1" style={{ background: `var(--chart-${n})` }} />
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* Sidebar Colors */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Sidebar Tokens</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                        <PairedSwatch bgToken="--sidebar" fgToken="--sidebar-foreground" label="Sidebar" />
                        <PairedSwatch bgToken="--sidebar-primary" fgToken="--sidebar-primary-foreground" label="Sidebar Primary" />
                        <PairedSwatch bgToken="--sidebar-accent" fgToken="--sidebar-accent-foreground" label="Sidebar Accent" />
                        <Swatch token="--sidebar-border" label="Sidebar Border" />
                    </div>
                </CardContent>
            </Card>

            {/* Usage note */}
            <Card className="border-primary/20 bg-primary/5">
                <CardContent className="pt-5">
                    <p className="text-sm text-muted-foreground">
                        <strong className="font-semibold text-foreground">Usage:</strong> Reference tokens with{' '}
                        <code className="rounded bg-muted px-1.5 py-0.5 text-xs">bg-primary</code>,{' '}
                        <code className="rounded bg-muted px-1.5 py-0.5 text-xs">text-muted-foreground</code>, etc.
                        Tokens are declared in{' '}
                        <code className="rounded bg-muted px-1.5 py-0.5 text-xs">globals.css</code> and adapt
                        automatically when the <code className="rounded bg-muted px-1.5 py-0.5 text-xs">.dark</code>{' '}
                        class is applied to <code className="rounded bg-muted px-1.5 py-0.5 text-xs">&lt;html&gt;</code>.
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
