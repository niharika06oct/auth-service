/// <reference types="vite/client" />
import { useState, type ReactNode } from 'react';
import { Link, Outlet, createRootRoute, HeadContent, Scripts, useRouterState } from '@tanstack/react-router';
import { motion, type MotionProps } from 'motion/react';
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
import {
    FIREBASE_MEASUREMENT_ID,
    ANALYTICS_PROXY_PATH,
    ANALYTICS_SCRIPT_PATH,
} from '@/lib/firebase';
import { useObservabilityBootstrap } from '@/lib/observability-bootstrap';
import '@/styles/globals.css';

/**
 * Inline script that runs synchronously before first paint to prevent FOUC.
 * Reads (design-system, theme-mode) from localStorage (with legacy `theme` key
 * migration) and applies matching classes to <html>. Must stay in sync with
 * ThemeProvider in src/lib/theme-provider.tsx.
 */
const THEME_INIT_SCRIPT = `(function(){try{var ds=localStorage.getItem('design-system');var m=localStorage.getItem('theme-mode');if(!ds||!m){var legacy=localStorage.getItem('theme');var map={light:['default','light'],dark:['default','dark'],notion:['notion','light'],linear:['linear','dark'],vercel:['vercel','light'],mastercard:['mastercard','light']};if(legacy&&map[legacy]){ds=ds||map[legacy][0];m=m||map[legacy][1];}}if(!m)m=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';if(!ds)ds='default';var r=document.documentElement;if(ds!=='default')r.classList.add('ds-'+ds);if(m==='dark')r.classList.add('dark');}catch(e){}})();`;

/**
 * Inline bootstrap that runs synchronously in <head> before any module JS.
 *
 * Three jobs:
 *
 * 1. Pre-create dataLayer + gtag stubs and queue a `config` call carrying our
 *    same-origin `transport_url`. When gtag.js (loaded via the same-origin
 *    `/_p/s.js` script tag below) executes, it dequeues this and routes
 *    every beacon — including the first — through `/_p/m/g/collect`.
 *
 * 2. Rewrite outgoing telemetry URLs to same-origin paths. Firebase
 *    Performance hardcodes `firebaselogging.googleapis.com` and
 *    `firebaselogging-pa.googleapis.com` (the latter is even string-obfuscated
 *    inside the SDK to dodge filters). Adblockers block these by host. We
 *    monkey-patch `fetch`, `XMLHttpRequest.prototype.open`, and
 *    `navigator.sendBeacon` to rewrite those hostnames to `/_p/fl[p]/…` —
 *    the server (src/server.ts) proxies them to the real upstream. Patching
 *    all three is required because Firebase Performance uses XHR, gtag.js
 *    uses fetch, and beacons-on-unload use sendBeacon.
 *
 * 3. Block Firebase Analytics' duplicate gtag.js injection. `initializeAnalytics`
 *    calls `document.createElement('script')` then sets `script.src` to
 *    `https://www.googletagmanager.com/gtag/js?l=dataLayer&id=…` because its
 *    internal `findGtagScriptOnPage` check only matches that exact host — it
 *    doesn't recognize our same-origin proxy. Without this guard, every page
 *    load fires a googletagmanager.com request that adblockers will drop,
 *    defeating the whole proxy. We intercept createElement and silently drop
 *    any `src` assignment pointing at googletagmanager.com. gtag.js is
 *    already loaded via our same-origin tag, so nothing functional is lost.
 *
 *    `String(v)` is required because Firebase wraps the URL in a
 *    `TrustedScriptURL` object on browsers that expose `window.trustedTypes`
 *    (Chromium). A `typeof v === 'string'` check misses those.
 */
const OBSERVABILITY_INIT_SCRIPT = `
window.dataLayer=window.dataLayer||[];
function gtag(){dataLayer.push(arguments);}
window.gtag=window.gtag||gtag;
gtag('js',new Date());
gtag('config','${FIREBASE_MEASUREMENT_ID}',{transport_url:location.origin+'${ANALYTICS_PROXY_PATH}',send_page_view:false});
(function(){
var FLP='https://firebaselogging-pa.googleapis.com';
var FL='https://firebaselogging.googleapis.com';
function rewrite(u){
if(u==null)return u;
var s=String(u);
if(s.indexOf(FLP)===0)return location.origin+'/_p/flp'+s.slice(FLP.length);
if(s.indexOf(FL)===0)return location.origin+'/_p/fl'+s.slice(FL.length);
return u;
}
var origFetch=window.fetch;
window.fetch=function(input,init){
if(typeof input==='string'||input instanceof URL)return origFetch.call(this,rewrite(input),init);
if(typeof Request!=='undefined'&&input instanceof Request){
var nu=rewrite(input.url);
if(nu===input.url)return origFetch.call(this,input,init);
return origFetch.call(this,new Request(nu,input),init);
}
return origFetch.call(this,input,init);
};
var origOpen=XMLHttpRequest.prototype.open;
XMLHttpRequest.prototype.open=function(method,url){
arguments[1]=rewrite(url);
return origOpen.apply(this,arguments);
};
if(navigator.sendBeacon){
var origBeacon=navigator.sendBeacon.bind(navigator);
navigator.sendBeacon=function(url,data){return origBeacon(rewrite(url),data);};
}
var origCreate=document.createElement.bind(document);
var srcDesc=Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype,'src');
document.createElement=function(tag){
var el=origCreate(tag);
if(typeof tag==='string'&&tag.toLowerCase()==='script'){
Object.defineProperty(el,'src',{configurable:true,get:function(){return srcDesc.get.call(this);},set:function(v){if(v!=null&&String(v).indexOf('https://www.googletagmanager.com/')===0)return;srcDesc.set.call(this,v);}});
}
return el;
};
})();
`;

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
        scripts: [
            // Same-origin gtag.js. Loads asynchronously and dequeues the
            // pre-staged config from OBSERVABILITY_INIT_SCRIPT below. The
            // path is deliberately neutral (`/_p/s.js`) — uBlock Origin's
            // default lists pattern-match `/gtag/js?id=` regardless of host.
            {
                src: `${ANALYTICS_SCRIPT_PATH}?id=${FIREBASE_MEASUREMENT_ID}`,
                async: true,
            },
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
        <motion.div key={location.pathname} {...(variants.pageEnter as MotionProps)}>
            <Outlet />
        </motion.div>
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
                {/* Runs before gtag.js arrives so the first beacon already
                    knows the same-origin transport. See OBSERVABILITY_INIT_SCRIPT. */}
                <script dangerouslySetInnerHTML={{ __html: OBSERVABILITY_INIT_SCRIPT }} />
            </head>
            <body className="min-h-screen bg-background font-sans antialiased" suppressHydrationWarning>
                {children}
                <Scripts />
            </body>
        </html>
    );
}
