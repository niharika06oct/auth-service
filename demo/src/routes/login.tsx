import { createFileRoute, redirect, useRouter } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Mail, Smartphone, Globe, ShieldCheck } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { EmailPasswordForm } from '@/components/auth/EmailPasswordForm';
import { PhoneOtpForm } from '@/components/auth/PhoneOtpForm';
import { GoogleOAuthButton } from '@/components/auth/GoogleOAuthButton';
import { TwoFactorForm } from '@/components/auth/TwoFactorForm';
import { LOGIN_TAB_DEFINITIONS, type LoginTabId } from '@/features/auth/constants';
import { authClient } from '@/lib/auth-client';
import { getSessionServerFn } from '@/lib/server-session';

export const Route = createFileRoute('/login')({
    beforeLoad: async ({ context }) => {
        const session = context.serverSession ?? (await getSessionServerFn());
        if (session) throw redirect({ to: '/dashboard' });
    },
    component: LoginPage,
});

const tabIcons = {
    mail: Mail,
    smartphone: Smartphone,
    globe: Globe,
    'shield-check': ShieldCheck,
} as const;

function LoginPage() {
    const router = useRouter();
    const [activeTab, setActiveTab] = useState<LoginTabId>('email');
    const { data: liveSession, isPending } = authClient.useSession();
    const activeTabData = LOGIN_TAB_DEFINITIONS.find((tab) => tab.id === activeTab)!;

    useEffect(() => {
        if (!isPending && liveSession) {
            void (async () => {
                await router.invalidate();
                await router.navigate({ to: '/dashboard', replace: true });
            })();
        }
    }, [isPending, liveSession, router]);

    if (isPending || liveSession) {
        return (
            <div className="flex min-h-[calc(100vh-10rem)] items-center justify-center py-8">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
        );
    }

    return (
        <div className="flex min-h-[calc(100vh-10rem)] flex-col items-center justify-center py-8">
            <motion.div
                className="w-full max-w-md"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
            >
                <div className="mb-6 text-center">
                    <h1 className="text-2xl font-bold">Welcome back</h1>
                    <p className="mt-1 text-sm text-muted-foreground">Choose your preferred sign-in method</p>
                </div>

                <Card>
                    <CardHeader className="pb-0">
                        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as LoginTabId)}>
                            <TabsList className="grid w-full grid-cols-4">
                                {LOGIN_TAB_DEFINITIONS.map((tab) => {
                                    const Icon = tabIcons[tab.icon];
                                    return (
                                        <TabsTrigger key={tab.id} value={tab.id} className="gap-1.5 text-xs">
                                            <Icon className="h-3.5 w-3.5" />
                                            <span className="hidden sm:inline">{tab.label}</span>
                                        </TabsTrigger>
                                    );
                                })}
                            </TabsList>

                            {/* Animated title / description */}
                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={activeTab}
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -6 }}
                                    transition={{ duration: 0.15 }}
                                    className="mt-4"
                                >
                                    <CardTitle className="text-base">{activeTabData.title}</CardTitle>
                                    <CardDescription className="mt-0.5 text-xs">
                                        {activeTabData.description}
                                    </CardDescription>
                                </motion.div>
                            </AnimatePresence>

                            <Separator className="mt-4" />

                            <CardContent className="pt-5 pb-6">
                                <AnimatePresence mode="wait">
                                    <motion.div
                                        key={activeTab}
                                        initial={{ opacity: 0, x: 12 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -12 }}
                                        transition={{ duration: 0.2 }}
                                    >
                                        <TabsContent
                                            value="email"
                                            forceMount
                                            className={activeTab !== 'email' ? 'hidden' : ''}
                                        >
                                            <EmailPasswordForm />
                                        </TabsContent>
                                        <TabsContent
                                            value="phone"
                                            forceMount
                                            className={activeTab !== 'phone' ? 'hidden' : ''}
                                        >
                                            <PhoneOtpForm />
                                        </TabsContent>
                                        <TabsContent
                                            value="google"
                                            forceMount
                                            className={activeTab !== 'google' ? 'hidden' : ''}
                                        >
                                            <GoogleOAuthButton />
                                        </TabsContent>
                                        <TabsContent
                                            value="2fa"
                                            forceMount
                                            className={activeTab !== '2fa' ? 'hidden' : ''}
                                        >
                                            <TwoFactorForm />
                                        </TabsContent>
                                    </motion.div>
                                </AnimatePresence>
                            </CardContent>
                        </Tabs>
                    </CardHeader>
                </Card>

                <p className="mt-4 text-center text-xs text-muted-foreground">
                    This is a demo for the CB Auth Service.{' '}
                    <a
                        href="http://localhost:4000/api/auth/reference"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline hover:text-foreground"
                    >
                        View API docs
                    </a>
                </p>
            </motion.div>
        </div>
    );
}
