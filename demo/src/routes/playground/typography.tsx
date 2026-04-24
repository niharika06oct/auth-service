import { createFileRoute } from '@tanstack/react-router';
import { motion, type MotionProps } from 'motion/react';
import { Type } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { useMotion } from '@/lib/motion-provider';

export const Route = createFileRoute('/playground/typography')({
    component: TypographyPage,
});

function SectionTitle({ children }: { children: React.ReactNode }) {
    return (
        <p className="mb-4 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {children}
        </p>
    );
}

function TypographyPage() {
    const { variants } = useMotion();

    return (
        <div className="space-y-10 py-4">
            {/* Header */}
            <motion.div {...(variants.fadeInUp as MotionProps)} className="space-y-2">
                <div className="flex items-center gap-2">
                    <Type className="h-6 w-6 text-primary" />
                    <h1 className="text-3xl font-bold tracking-tight">Typography</h1>
                </div>
                <p className="text-muted-foreground">
                    Font scale, weights, line heights, and text utilities used across the app.
                </p>
            </motion.div>

            <Separator />

            {/* Heading Scale */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Heading Scale</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    <SectionTitle>Display</SectionTitle>
                    <div className="space-y-4">
                        <div className="flex items-baseline justify-between gap-4 border-b pb-4">
                            <span className="text-6xl font-bold tracking-tight leading-none">Display XL</span>
                            <code className="shrink-0 text-xs text-muted-foreground">text-6xl font-bold tracking-tight</code>
                        </div>
                        <div className="flex items-baseline justify-between gap-4 border-b pb-4">
                            <span className="text-5xl font-bold tracking-tight leading-none">Display LG</span>
                            <code className="shrink-0 text-xs text-muted-foreground">text-5xl font-bold tracking-tight</code>
                        </div>
                        <div className="flex items-baseline justify-between gap-4 border-b pb-4">
                            <span className="text-4xl font-bold tracking-tight">Display MD</span>
                            <code className="shrink-0 text-xs text-muted-foreground">text-4xl font-bold tracking-tight</code>
                        </div>
                    </div>

                    <SectionTitle>Headings</SectionTitle>
                    <div className="space-y-3">
                        {[
                            { tag: 'h1', cls: 'text-3xl font-bold', sample: 'Heading 1 — Page title' },
                            { tag: 'h2', cls: 'text-2xl font-semibold', sample: 'Heading 2 — Section title' },
                            { tag: 'h3', cls: 'text-xl font-semibold', sample: 'Heading 3 — Sub-section' },
                            { tag: 'h4', cls: 'text-lg font-semibold', sample: 'Heading 4 — Card title' },
                            { tag: 'h5', cls: 'text-base font-semibold', sample: 'Heading 5 — Label heading' },
                            { tag: 'h6', cls: 'text-sm font-semibold', sample: 'Heading 6 — Micro heading' },
                        ].map(({ tag, cls, sample }) => (
                            <div key={tag} className="flex items-baseline justify-between gap-4 border-b pb-3">
                                <span className={cls}>{sample}</span>
                                <code className="shrink-0 text-xs text-muted-foreground">{cls}</code>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* Body Text */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Body Text</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    <SectionTitle>Sizes</SectionTitle>
                    <div className="space-y-3">
                        {[
                            { cls: 'text-xl leading-relaxed', label: 'Lead', sample: 'Lead paragraph — used for introductory text that needs emphasis.' },
                            { cls: 'text-base leading-7', label: 'Base', sample: 'Body text — the default size for content, paragraphs, and descriptions.' },
                            { cls: 'text-sm leading-6', label: 'Small', sample: 'Small text — for secondary content, captions, and helper text.' },
                            { cls: 'text-xs leading-5', label: 'Extra small', sample: 'Extra-small text — for labels, timestamps, and fine print.' },
                        ].map(({ cls, label, sample }) => (
                            <div key={label} className="grid grid-cols-[80px_1fr_auto] items-start gap-4 border-b pb-3">
                                <span className="text-xs text-muted-foreground pt-0.5">{label}</span>
                                <span className={cls}>{sample}</span>
                                <code className="shrink-0 text-xs text-muted-foreground">{cls}</code>
                            </div>
                        ))}
                    </div>

                    <SectionTitle>Variants</SectionTitle>
                    <div className="space-y-3">
                        <p className="text-sm text-muted-foreground">Muted text — secondary information, hints, and descriptions.</p>
                        <blockquote className="border-l-4 border-primary/40 pl-4 italic text-muted-foreground">
                            "Blockquote — used for pull quotes and highlighted passages from other sources."
                        </blockquote>
                        <p className="text-sm">
                            Inline <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">code snippet</code> within a sentence.
                        </p>
                        <pre className="rounded-lg bg-muted p-4 font-mono text-xs overflow-x-auto">
{`// Code block
const greet = (name: string) => {
  return \`Hello, \${name}!\`;
};`}
                        </pre>
                    </div>
                </CardContent>
            </Card>

            {/* Font Weights */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Font Weights</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-2">
                        {[
                            { cls: 'font-thin', weight: '100', label: 'Thin' },
                            { cls: 'font-extralight', weight: '200', label: 'Extra light' },
                            { cls: 'font-light', weight: '300', label: 'Light' },
                            { cls: 'font-normal', weight: '400', label: 'Normal' },
                            { cls: 'font-medium', weight: '500', label: 'Medium' },
                            { cls: 'font-semibold', weight: '600', label: 'Semibold' },
                            { cls: 'font-bold', weight: '700', label: 'Bold' },
                            { cls: 'font-extrabold', weight: '800', label: 'Extra bold' },
                            { cls: 'font-black', weight: '900', label: 'Black' },
                        ].map(({ cls, weight, label }) => (
                            <div key={cls} className="flex items-baseline justify-between gap-4 border-b pb-2">
                                <span className={`${cls} text-lg`}>{label} — The quick brown fox</span>
                                <div className="flex items-center gap-3 shrink-0">
                                    <span className="text-xs text-muted-foreground">{weight}</span>
                                    <code className="text-xs text-muted-foreground">{cls}</code>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* Letter Spacing & Line Height */}
            <div className="grid gap-6 sm:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Letter Spacing</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-3">
                            {[
                                { cls: 'tracking-tighter', label: 'tighter' },
                                { cls: 'tracking-tight', label: 'tight' },
                                { cls: 'tracking-normal', label: 'normal' },
                                { cls: 'tracking-wide', label: 'wide' },
                                { cls: 'tracking-wider', label: 'wider' },
                                { cls: 'tracking-widest', label: 'widest' },
                            ].map(({ cls, label }) => (
                                <div key={cls} className="flex items-baseline justify-between gap-4 border-b pb-2">
                                    <span className={`${cls} text-sm font-medium uppercase`}>
                                        {label}
                                    </span>
                                    <code className="shrink-0 text-xs text-muted-foreground">{cls}</code>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Line Height</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {[
                                { cls: 'leading-none', label: 'none' },
                                { cls: 'leading-tight', label: 'tight' },
                                { cls: 'leading-snug', label: 'snug' },
                                { cls: 'leading-normal', label: 'normal' },
                                { cls: 'leading-relaxed', label: 'relaxed' },
                                { cls: 'leading-loose', label: 'loose' },
                            ].map(({ cls, label }) => (
                                <div key={cls} className="flex gap-4 border-b pb-3">
                                    <code className="shrink-0 w-28 text-xs text-muted-foreground pt-0.5">{cls}</code>
                                    <p className={`${cls} text-sm flex-1`}>
                                        The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs.
                                    </p>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Lists */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Lists</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-8 sm:grid-cols-2">
                    <div>
                        <SectionTitle>Unordered</SectionTitle>
                        <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                            <li>Email and password authentication</li>
                            <li>Phone OTP via SMS</li>
                            <li>Google OAuth per tenant</li>
                            <li>TOTP two-factor authentication</li>
                        </ul>
                    </div>
                    <div>
                        <SectionTitle>Ordered</SectionTitle>
                        <ol className="list-decimal list-inside space-y-1 text-sm text-muted-foreground">
                            <li>Install the auth service</li>
                            <li>Configure your database</li>
                            <li>Set environment variables</li>
                            <li>Deploy and verify</li>
                        </ol>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
