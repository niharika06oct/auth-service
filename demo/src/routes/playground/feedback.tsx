import { createFileRoute } from '@tanstack/react-router';
import { motion, type MotionProps } from 'motion/react';
import { Bell, Info, CheckCircle2, AlertCircle, AlertTriangle, Loader2 } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { Spinner } from '@/components/ui/spinner';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useMotion } from '@/lib/motion-provider';

export const Route = createFileRoute('/playground/feedback')({
    component: FeedbackPage,
});

function SectionLabel({ children }: { children: React.ReactNode }) {
    return (
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {children}
        </p>
    );
}

function FeedbackPage() {
    const { variants } = useMotion();

    return (
        <div className="space-y-10 py-4">
            <motion.div {...(variants.fadeInUp as MotionProps)} className="space-y-2">
                <div className="flex items-center gap-2">
                    <Bell className="h-6 w-6 text-primary" />
                    <h1 className="text-3xl font-bold tracking-tight">Feedback</h1>
                </div>
                <p className="text-muted-foreground">
                    Alerts, skeletons, spinners, and progress — all the ways to communicate state.
                </p>
            </motion.div>

            <Separator />

            {/* Alerts */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Alert</CardTitle>
                    <CardDescription>Inline notifications with contextual variants.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                    <Alert>
                        <Info className="h-4 w-4" />
                        <AlertTitle>Information</AlertTitle>
                        <AlertDescription>
                            Your session will expire in 30 minutes. Save any unsaved changes.
                        </AlertDescription>
                    </Alert>

                    <Alert variant="success">
                        <CheckCircle2 className="h-4 w-4" />
                        <AlertTitle>Success</AlertTitle>
                        <AlertDescription>
                            Password updated successfully. All other sessions have been revoked.
                        </AlertDescription>
                    </Alert>

                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>
                            Authentication failed. Check your email and password then try again.
                        </AlertDescription>
                    </Alert>
                </CardContent>
            </Card>

            {/* Alerts without title */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Alert — compact (no title)</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    <Alert>
                        <Info className="h-4 w-4" />
                        <AlertDescription>You have 3 unread notifications.</AlertDescription>
                    </Alert>
                    <Alert variant="success">
                        <CheckCircle2 className="h-4 w-4" />
                        <AlertDescription>Email verified. You can now sign in.</AlertDescription>
                    </Alert>
                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>Failed to delete account. Please contact support.</AlertDescription>
                    </Alert>
                </CardContent>
            </Card>

            {/* Skeleton */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Skeleton</CardTitle>
                    <CardDescription>Placeholder loading states before content appears.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-6 sm:grid-cols-2">
                    {/* Profile card skeleton */}
                    <div>
                        <SectionLabel>Profile card</SectionLabel>
                        <div className="flex gap-4 p-4 border rounded-lg">
                            <Skeleton className="h-12 w-12 shrink-0 rounded-full" />
                            <div className="flex-1 space-y-2 pt-1">
                                <Skeleton className="h-3.5 w-3/4" />
                                <Skeleton className="h-3 w-1/2" />
                                <Skeleton className="h-3 w-full" />
                                <Skeleton className="h-3 w-4/5" />
                            </div>
                        </div>
                    </div>

                    {/* Table skeleton */}
                    <div>
                        <SectionLabel>Table rows</SectionLabel>
                        <div className="border rounded-lg overflow-hidden">
                            <div className="flex gap-4 p-3 border-b bg-muted/30">
                                <Skeleton className="h-3 w-24" />
                                <Skeleton className="h-3 w-32" />
                                <Skeleton className="h-3 w-16" />
                            </div>
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="flex gap-4 items-center p-3 border-b last:border-0">
                                    <Skeleton className="h-7 w-7 rounded-full shrink-0" />
                                    <div className="flex-1 space-y-1.5">
                                        <Skeleton className="h-3 w-28" />
                                        <Skeleton className="h-2.5 w-40" />
                                    </div>
                                    <Skeleton className="h-5 w-12 rounded-full" />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Article skeleton */}
                    <div>
                        <SectionLabel>Article / content block</SectionLabel>
                        <div className="space-y-3 p-4 border rounded-lg">
                            <Skeleton className="h-4 w-2/3" />
                            <Skeleton className="h-3 w-full" />
                            <Skeleton className="h-3 w-full" />
                            <Skeleton className="h-3 w-4/5" />
                            <Skeleton className="h-3 w-3/5" />
                        </div>
                    </div>

                    {/* Image placeholder */}
                    <div>
                        <SectionLabel>Media + caption</SectionLabel>
                        <div className="space-y-2">
                            <Skeleton className="h-32 w-full rounded-lg" />
                            <Skeleton className="h-3 w-2/3" />
                            <Skeleton className="h-2.5 w-1/2" />
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Spinners */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Spinner</CardTitle>
                    <CardDescription>Indeterminate loading indicator for async operations.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div>
                        <SectionLabel>Sizes</SectionLabel>
                        <div className="flex items-center gap-6">
                            <div className="flex flex-col items-center gap-2">
                                <Spinner className="size-3" />
                                <span className="text-xs text-muted-foreground">size-3</span>
                            </div>
                            <div className="flex flex-col items-center gap-2">
                                <Spinner className="size-4" />
                                <span className="text-xs text-muted-foreground">size-4</span>
                            </div>
                            <div className="flex flex-col items-center gap-2">
                                <Spinner className="size-5" />
                                <span className="text-xs text-muted-foreground">size-5</span>
                            </div>
                            <div className="flex flex-col items-center gap-2">
                                <Spinner className="size-6" />
                                <span className="text-xs text-muted-foreground">size-6</span>
                            </div>
                            <div className="flex flex-col items-center gap-2">
                                <Spinner className="size-8" />
                                <span className="text-xs text-muted-foreground">size-8</span>
                            </div>
                        </div>
                    </div>

                    <Separator />

                    <div>
                        <SectionLabel>In context</SectionLabel>
                        <div className="space-y-3">
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Spinner className="size-4" />
                                <span>Verifying your email address…</span>
                            </div>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Spinner className="size-4" />
                                <span>Syncing session data…</span>
                            </div>
                            <div className="inline-flex items-center gap-2 rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground">
                                <Spinner className="size-4 text-primary-foreground" />
                                Signing in…
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Progress — determinate */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Progress</CardTitle>
                    <CardDescription>Determinate steps and upload / import states.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="max-w-md space-y-4">
                        {[
                            { value: 15, label: 'Uploading file', color: '' },
                            { value: 40, label: 'Processing data', color: '' },
                            { value: 72, label: 'Importing records', color: '' },
                            { value: 100, label: 'Complete', color: '' },
                        ].map(({ value, label }) => (
                            <div key={label} className="space-y-1.5">
                                <div className="flex justify-between text-xs">
                                    <span className="font-medium">{label}</span>
                                    <span className="text-muted-foreground">{value}%</span>
                                </div>
                                <Progress value={value} />
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
