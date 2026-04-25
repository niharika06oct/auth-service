/// <reference types="vite/client" />
import { useState, type ReactNode } from 'react';
import { Link, Outlet, createRootRoute, HeadContent, Scripts, useRouterState } from '@tanstack/react-router';
import { m, type MotionProps } from 'motion/react';
import { Shield, LogOut, LayoutDashboard, User, Layers } from 'lucide-react';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { authClient, type Session } from '@/lib/auth-client';
import { useSessionActions } from '@/features/auth/use-session-actions';
import { getSessionServerFn } from '@/lib/server-session';
import { Button } from '@/components/ui/button';
import { Toaster } from 'sonner';
import { ThemeProvider, useTheme } from '@/lib/theme-provider';
import { MotionProvider, useMotion } from '@/lib/motion-provider';
import { ThemeSwitcher } from '@/components/theme-switcher';
import { createQueryClient } from '@/lib/query-client';
import { useObservabilityBootstrap } from '@/lib/observability-bootstrap';
import interLatinWoff2 from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url';
import '@/styles/globals.css';

/**
 * Inline script that runs synchronously before first paint to prevent FOUC.
 * Reads (design-system, theme-mode) from localStorage (with legacy `theme` key
 * migration) and applies matching classes to <html>. Must stay in sync with
 * ThemeProvider in src/lib/theme-provider.tsx.
 */
const THEME_INIT_SCRIPT = `(function(){try{var ds=localStorage.getItem('design-system');var m=localStorage.getItem('theme-mode');if(!ds||!m){var legacy=localStorage.getItem('theme');var map={light:['default','light'],dark:['default','dark'],notion:['notion','light'],linear:['linear','dark'],vercel:['vercel','light'],mastercard:['mastercard','light']};if(legacy&&map[legacy]){ds=ds||map[legacy][0];m=m||map[legacy][1];}}if(!m)m=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';if(!ds)ds='default';var r=document.documentElement;if(ds!=='default')r.classList.add('ds-'+ds);if(m==='dark')r.classList.add('dark');}catch(e){}})();`;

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
        links: [
            // Preload the latin Inter subset — it's the font for nearly all UI
            // text and is fetched via @font-face in the bundled CSS, so without
            // a preload it sits behind the CSS in the critical chain.
            {
                rel: 'preload',
                href: interLatinWoff2,
                as: 'font',
                type: 'font/woff2',
                crossOrigin: 'anonymous',
            },
            // Firebase Analytics + Remote Config fire shortly after hydration
            // from useObservabilityBootstrap. Preconnect shaves the TLS+DNS
            // handshakes off the critical path of the first beacon.
            { rel: 'preconnect', href: 'https://www.googletagmanager.com', crossOrigin: 'anonymous' },
            { rel: 'preconnect', href: 'https://www.google-analytics.com', crossOrigin: 'anonymous' },
            { rel: 'preconnect', href: 'https://firebaseinstallations.googleapis.com', crossOrigin: 'anonymous' },
            { rel: 'preconnect', href: 'https://firebaseremoteconfig.googleapis.com', crossOrigin: 'anonymous' },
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
                            <Button asChild variant="ghost" size="sm">
                                <Link to="/security">
                                    <Shield className="h-4 w-4" />
                                    Security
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
                    <Button asChild variant="ghost" size="sm">
                        <Link to="/playground">
                            <Layers className="h-4 w-4" />
                            Playground
                        </Link>
                    </Button>
                    <ThemeSwitcher />
                </nav>
            </div>
        </header>
    );
}

function AnimatedOutlet() {
    const location = useRouterState({ select: (s) => s.location });
    const { variants } = useMotion();
    return (
        <m.div key={location.pathname} {...(variants.pageEnter as MotionProps)}>
            <Outlet />
        </m.div>
    );
}

function ThemedToaster() {
    const { resolvedMode } = useTheme();
    return <Toaster richColors theme={resolvedMode} />;
}

function RootComponent() {
    const [queryClient] = useState(() => createQueryClient());
    useObservabilityBootstrap();
    return (
        <RootDocument>
            <QueryClientProvider client={queryClient}>
                <ThemeProvider>
                    <MotionProvider>
                        <NavBar />
                        <main className="mx-auto min-h-[calc(100vh-3.5rem)] max-w-6xl px-4 py-8">
                            <AnimatedOutlet />
                        </main>
                        <ThemedToaster />
                    </MotionProvider>
                </ThemeProvider>
                {import.meta.env.DEV && <ReactQueryDevtools buttonPosition="bottom-left" />}
            </QueryClientProvider>
        </RootDocument>
    );
}

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
    return (
        <html lang="en">
            <head>
                <HeadContent />
                {/* Runs before first paint to prevent flash of wrong theme */}
                <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
            </head>
            <body className="min-h-screen bg-background font-sans antialiased" suppressHydrationWarning>
                {children}
                <Scripts />
            </body>
        </html>
    );
}
