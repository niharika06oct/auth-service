/// <reference types="vite/client" />
import type { ReactNode } from 'react';
import { Link, Outlet, createRootRoute, HeadContent, Scripts, useRouterState } from '@tanstack/react-router';
import { motion } from 'motion/react';
import { Shield, LogOut, LayoutDashboard, User } from 'lucide-react';
import { authClient, type Session } from '@/lib/auth-client';
import { useSessionActions } from '@/features/auth/use-session-actions';
import { getSessionServerFn } from '@/lib/server-session';
import { Button } from '@/components/ui/button';
import { Toaster } from 'sonner';
import '@/styles/globals.css';

export const Route = createRootRoute({
    beforeLoad: async () => {
        const serverSession = await getSessionServerFn();
        return { serverSession };
    },
    loader: ({ context }) => ({ serverSession: context.serverSession }),
    head: () => ({
        meta: [
            { charSet: 'utf-8' },
            { name: 'viewport', content: 'width=device-width, initial-scale=1' },
            { title: 'Auth Demo — CB Auth Service' },
        ],
    }),
    component: RootComponent,
});

function NavBar() {
    const { serverSession } = Route.useLoaderData();
    const { data: liveSession, isPending } = authClient.useSession();
    const { signOut, isSigningOut } = useSessionActions();
    // serverSession is available immediately (fetched server-side); liveSession
    // takes over once the client hydrates, keeping the nav in sync thereafter.
    const session: Session | null = liveSession ?? (serverSession as unknown as Session);

    return (
        <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur">
            <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
                <Link to="/" className="flex items-center gap-2 font-semibold">
                    <Shield className="h-5 w-5 text-primary" />
                    <span>CB Auth Demo</span>
                </Link>

                <nav className="flex items-center gap-2">
                    {session ? (
                        <>
                            <Button asChild variant="ghost" size="sm">
                                <Link to="/dashboard">
                                    <LayoutDashboard className="h-4 w-4" />
                                    Dashboard
                                </Link>
                            </Button>
                            <Button asChild variant="ghost" size="sm">
                                <Link to="/profile">
                                    <User className="h-4 w-4" />
                                    Profile
                                </Link>
                            </Button>
                            <Button variant="outline" size="sm" onClick={signOut} disabled={isSigningOut}>
                                <LogOut className="h-4 w-4" />
                                Sign out
                            </Button>
                        </>
                    ) : (
                        <>
                            {isPending ? (
                                <div className="h-8 w-20 animate-pulse rounded-md border border-border bg-muted/70" />
                            ) : (
                                <Button asChild size="sm">
                                    <Link to="/login">Sign in</Link>
                                </Button>
                            )}
                        </>
                    )}
                </nav>
            </div>
        </header>
    );
}

function AnimatedOutlet() {
    const location = useRouterState({ select: (s) => s.location });
    return (
        <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
        >
            <Outlet />
        </motion.div>
    );
}

function RootComponent() {
    return (
        <RootDocument>
            <NavBar />
            <main className="mx-auto min-h-[calc(100vh-3.5rem)] max-w-6xl px-4 py-8">
                <AnimatedOutlet />
            </main>
            <Toaster richColors />
        </RootDocument>
    );
}

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
    return (
        <html lang="en">
            <head>
                <HeadContent />
            </head>
            <body className="min-h-screen bg-background font-sans antialiased" suppressHydrationWarning>
                {children}
                <Scripts />
            </body>
        </html>
    );
}
