import { createFileRoute } from '@tanstack/react-router';
import { motion, type MotionProps } from 'motion/react';
import { Component, Plus, Settings, User, Mail, Trash2, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { useMotion } from '@/lib/motion-provider';

export const Route = createFileRoute('/playground/components')({
    component: ComponentsPage,
});

function SectionLabel({ children }: { children: React.ReactNode }) {
    return (
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {children}
        </p>
    );
}

function ComponentsPage() {
    const { variants } = useMotion();

    return (
        <div className="space-y-10 py-4">
            <motion.div {...(variants.fadeInUp as MotionProps)} className="space-y-2">
                <div className="flex items-center gap-2">
                    <Component className="h-6 w-6 text-primary" />
                    <h1 className="text-3xl font-bold tracking-tight">Components</h1>
                </div>
                <p className="text-muted-foreground">
                    Core UI primitives — buttons, badges, avatars, tabs, and layout helpers.
                </p>
            </motion.div>

            <Separator />

            {/* Buttons — variants */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Button</CardTitle>
                    <CardDescription>Six variants for different levels of emphasis.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div>
                        <SectionLabel>Variants</SectionLabel>
                        <div className="flex flex-wrap gap-3">
                            <Button variant="default">Default</Button>
                            <Button variant="secondary">Secondary</Button>
                            <Button variant="outline">Outline</Button>
                            <Button variant="ghost">Ghost</Button>
                            <Button variant="destructive">Destructive</Button>
                            <Button variant="link">Link</Button>
                        </div>
                    </div>

                    <Separator />

                    <div>
                        <SectionLabel>Sizes</SectionLabel>
                        <div className="flex flex-wrap items-center gap-3">
                            <Button size="xs">Extra small</Button>
                            <Button size="sm">Small</Button>
                            <Button size="default">Default</Button>
                            <Button size="lg">Large</Button>
                        </div>
                    </div>

                    <Separator />

                    <div>
                        <SectionLabel>Icon sizes</SectionLabel>
                        <div className="flex flex-wrap items-center gap-3">
                            <Button size="icon-xs" variant="outline" aria-label="Add"><Plus /></Button>
                            <Button size="icon-sm" variant="outline" aria-label="Settings"><Settings /></Button>
                            <Button size="icon" variant="outline" aria-label="User"><User /></Button>
                            <Button size="icon-lg" variant="outline" aria-label="Mail"><Mail /></Button>
                        </div>
                    </div>

                    <Separator />

                    <div>
                        <SectionLabel>With icons</SectionLabel>
                        <div className="flex flex-wrap gap-3">
                            <Button>
                                <Plus />
                                New item
                            </Button>
                            <Button variant="outline">
                                <Settings />
                                Settings
                            </Button>
                            <Button variant="destructive">
                                <Trash2 />
                                Delete
                            </Button>
                            <Button variant="ghost">
                                Continue
                                <ChevronRight />
                            </Button>
                        </div>
                    </div>

                    <Separator />

                    <div>
                        <SectionLabel>States</SectionLabel>
                        <div className="flex flex-wrap gap-3">
                            <Button disabled>Disabled</Button>
                            <Button variant="outline" disabled>Disabled outline</Button>
                            <Button aria-busy="true">
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                                Loading
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Badge */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Badge</CardTitle>
                    <CardDescription>Status labels and category indicators.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div>
                        <SectionLabel>Variants</SectionLabel>
                        <div className="flex flex-wrap gap-2">
                            <Badge variant="default">Default</Badge>
                            <Badge variant="secondary">Secondary</Badge>
                            <Badge variant="outline">Outline</Badge>
                            <Badge variant="destructive">Destructive</Badge>
                        </div>
                    </div>
                    <Separator />
                    <div>
                        <SectionLabel>In context</SectionLabel>
                        <div className="flex flex-wrap gap-2">
                            <Badge variant="default">Active</Badge>
                            <Badge variant="secondary">Inactive</Badge>
                            <Badge variant="outline">Admin</Badge>
                            <Badge variant="outline">Member</Badge>
                            <Badge variant="outline">Viewer</Badge>
                            <Badge variant="destructive">Banned</Badge>
                            <Badge variant="secondary">Popular</Badge>
                            <Badge>New</Badge>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Avatar */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Avatar</CardTitle>
                    <CardDescription>User representation with initials fallback.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div>
                        <SectionLabel>Sizes</SectionLabel>
                        <div className="flex items-end gap-4">
                            {[
                                { size: 'h-6 w-6', text: 'text-[9px]', initials: 'XS' },
                                { size: 'h-8 w-8', text: 'text-xs', initials: 'SM' },
                                { size: 'h-10 w-10', text: 'text-sm', initials: 'MD' },
                                { size: 'h-12 w-12', text: 'text-sm', initials: 'LG' },
                                { size: 'h-16 w-16', text: 'text-base', initials: 'XL' },
                                { size: 'h-20 w-20', text: 'text-lg', initials: '2X' },
                            ].map(({ size, text, initials }) => (
                                <Avatar key={initials} className={size}>
                                    <AvatarFallback className={text}>{initials}</AvatarFallback>
                                </Avatar>
                            ))}
                        </div>
                    </div>
                    <Separator />
                    <div>
                        <SectionLabel>Avatar group</SectionLabel>
                        <div className="flex -space-x-2">
                            {['AS', 'RM', 'PK', 'DL', 'SC'].map((init) => (
                                <Avatar key={init} className="h-9 w-9 ring-2 ring-background">
                                    <AvatarFallback className="text-xs">{init}</AvatarFallback>
                                </Avatar>
                            ))}
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted ring-2 ring-background text-xs font-medium text-muted-foreground">
                                +4
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Tabs */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Tabs</CardTitle>
                    <CardDescription>Switchable content panels.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Tabs defaultValue="account">
                        <TabsList>
                            <TabsTrigger value="account">Account</TabsTrigger>
                            <TabsTrigger value="security">Security</TabsTrigger>
                            <TabsTrigger value="notifications">Notifications</TabsTrigger>
                        </TabsList>
                        <TabsContent value="account">
                            <Card>
                                <CardContent className="pt-4 text-sm text-muted-foreground">
                                    Manage your account details, display name, and connected email addresses here.
                                </CardContent>
                            </Card>
                        </TabsContent>
                        <TabsContent value="security">
                            <Card>
                                <CardContent className="pt-4 text-sm text-muted-foreground">
                                    Update your password, enable two-factor authentication, and review active sessions.
                                </CardContent>
                            </Card>
                        </TabsContent>
                        <TabsContent value="notifications">
                            <Card>
                                <CardContent className="pt-4 text-sm text-muted-foreground">
                                    Choose which events trigger email and in-app notifications for your account.
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>

            {/* Separator */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Separator</CardTitle>
                    <CardDescription>Visual dividers between content sections.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div>
                        <SectionLabel>Horizontal</SectionLabel>
                        <div className="space-y-3">
                            <p className="text-sm text-muted-foreground">Content above the separator.</p>
                            <Separator />
                            <p className="text-sm text-muted-foreground">Content below the separator.</p>
                        </div>
                    </div>
                    <Separator />
                    <div>
                        <SectionLabel>Vertical</SectionLabel>
                        <div className="flex h-8 items-center gap-3 text-sm">
                            <span>Profile</span>
                            <Separator orientation="vertical" />
                            <span>Settings</span>
                            <Separator orientation="vertical" />
                            <span>Billing</span>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
