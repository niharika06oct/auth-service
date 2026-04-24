import { createFileRoute } from '@tanstack/react-router';
import { motion, type MotionProps } from 'motion/react';
import { PanelTop, Settings, User, LogOut, ChevronDown, MoreHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
    AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetDescription } from '@/components/ui/sheet';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuLabel } from '@/components/ui/dropdown-menu';
import { useMotion } from '@/lib/motion-provider';

export const Route = createFileRoute('/playground/overlays')({
    component: OverlaysPage,
});

const MOCK_ACTIVITY = [
    { id: '1', event: 'User amara@acme.dev signed in', time: '2 min ago' },
    { id: '2', event: 'Session revoked for raj@acme.dev', time: '14 min ago' },
    { id: '3', event: 'Organisation "Acme Corp" created', time: '1 hr ago' },
    { id: '4', event: '2FA enabled for priya@acme.dev', time: '3 hr ago' },
    { id: '5', event: 'Password reset requested', time: '5 hr ago' },
];

function SectionLabel({ children }: { children: React.ReactNode }) {
    return (
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {children}
        </p>
    );
}

function OverlaysPage() {
    const { variants } = useMotion();

    return (
        <TooltipProvider>
            <div className="space-y-10 py-4">
                <motion.div {...(variants.fadeInUp as MotionProps)} className="space-y-2">
                    <div className="flex items-center gap-2">
                        <PanelTop className="h-6 w-6 text-primary" />
                        <h1 className="text-3xl font-bold tracking-tight">Overlays</h1>
                    </div>
                    <p className="text-muted-foreground">
                        Dialogs, sheets, popovers, tooltips, and dropdown menus.
                    </p>
                </motion.div>

                <Separator />

                {/* Dialog */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Dialog</CardTitle>
                        <CardDescription>Modal overlay for focused tasks requiring user input.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-3">
                        {/* Basic dialog */}
                        <Dialog>
                            <DialogTrigger asChild>
                                <Button variant="outline">Edit profile</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Edit profile</DialogTitle>
                                    <DialogDescription>
                                        Update your display name. Click save when you're done.
                                    </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-3 py-2">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="dl-name">Display name</Label>
                                        <Input id="dl-name" defaultValue="Amara Singh" />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="dl-email">Email</Label>
                                        <Input id="dl-email" type="email" defaultValue="amara@acme.dev" />
                                    </div>
                                </div>
                                <DialogFooter>
                                    <Button variant="outline">Cancel</Button>
                                    <Button>Save changes</Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>

                        {/* Invite dialog */}
                        <Dialog>
                            <DialogTrigger asChild>
                                <Button variant="outline">Invite member</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Invite a team member</DialogTitle>
                                    <DialogDescription>
                                        Enter an email address and select a role. An invitation will be sent.
                                    </DialogDescription>
                                </DialogHeader>
                                <div className="space-y-3 py-2">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="dl-invite">Email address</Label>
                                        <Input id="dl-invite" type="email" placeholder="colleague@company.com" />
                                    </div>
                                </div>
                                <DialogFooter>
                                    <Button variant="outline">Cancel</Button>
                                    <Button>Send invite</Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    </CardContent>
                </Card>

                {/* AlertDialog */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Alert Dialog</CardTitle>
                        <CardDescription>Confirmation dialog for destructive or irreversible actions.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-3">
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="destructive">Delete account</Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This action is permanent and cannot be undone. All your data, sessions, and
                                        organisation memberships will be removed immediately.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction>Yes, delete my account</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>

                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="outline">Revoke all sessions</Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Revoke all sessions?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        You will be signed out on all devices. You'll need to sign in again on each
                                        device you use.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction>Revoke all</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </CardContent>
                </Card>

                {/* Sheet */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Sheet</CardTitle>
                        <CardDescription>Side drawer for supplementary content and navigation.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-3">
                        <Sheet>
                            <SheetTrigger asChild>
                                <Button variant="outline">Notifications</Button>
                            </SheetTrigger>
                            <SheetContent>
                                <SheetHeader>
                                    <SheetTitle>Notification Center</SheetTitle>
                                    <SheetDescription>Your recent activity and alerts.</SheetDescription>
                                </SheetHeader>
                                <div className="mt-6 space-y-0">
                                    {MOCK_ACTIVITY.map((item, i) => (
                                        <div key={item.id}>
                                            <div className="py-3">
                                                <p className="text-sm">{item.event}</p>
                                                <p className="mt-0.5 text-xs text-muted-foreground">{item.time}</p>
                                            </div>
                                            {i < MOCK_ACTIVITY.length - 1 && <Separator />}
                                        </div>
                                    ))}
                                </div>
                            </SheetContent>
                        </Sheet>

                        <Sheet>
                            <SheetTrigger asChild>
                                <Button variant="outline">Settings panel</Button>
                            </SheetTrigger>
                            <SheetContent>
                                <SheetHeader>
                                    <SheetTitle>Organisation settings</SheetTitle>
                                    <SheetDescription>Update your organisation details below.</SheetDescription>
                                </SheetHeader>
                                <div className="mt-6 space-y-4">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="sh-org">Organisation name</Label>
                                        <Input id="sh-org" defaultValue="Acme Corp" />
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="sh-slug">Slug</Label>
                                        <Input id="sh-slug" defaultValue="acme-corp" />
                                    </div>
                                    <div className="flex gap-2 pt-2">
                                        <Button className="flex-1">Save</Button>
                                        <Button variant="outline">Cancel</Button>
                                    </div>
                                </div>
                            </SheetContent>
                        </Sheet>
                    </CardContent>
                </Card>

                {/* Popover */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Popover</CardTitle>
                        <CardDescription>Floating panel anchored to a trigger element.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-3">
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="outline">
                                    <Avatar className="h-5 w-5">
                                        <AvatarFallback className="text-[9px]">AS</AvatarFallback>
                                    </Avatar>
                                    Amara Singh
                                    <ChevronDown className="h-3 w-3" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-64">
                                <div className="flex items-center gap-3">
                                    <Avatar>
                                        <AvatarFallback>AS</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <p className="text-sm font-medium">Amara Singh</p>
                                        <p className="text-xs text-muted-foreground">amara@acme.dev</p>
                                    </div>
                                </div>
                                <Separator className="my-3" />
                                <div className="space-y-1">
                                    <Button variant="ghost" size="sm" className="w-full justify-start gap-2">
                                        <User className="h-3.5 w-3.5" />Profile
                                    </Button>
                                    <Button variant="ghost" size="sm" className="w-full justify-start gap-2">
                                        <Settings className="h-3.5 w-3.5" />Settings
                                    </Button>
                                </div>
                                <Separator className="my-3" />
                                <Button variant="ghost" size="sm" className="w-full justify-start gap-2 text-destructive hover:text-destructive">
                                    <LogOut className="h-3.5 w-3.5" />Sign out
                                </Button>
                            </PopoverContent>
                        </Popover>
                    </CardContent>
                </Card>

                {/* Tooltip */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Tooltip</CardTitle>
                        <CardDescription>Hover hints for icons and truncated content.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex flex-wrap gap-3">
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button variant="outline">Hover me</Button>
                                </TooltipTrigger>
                                <TooltipContent>This action cannot be undone</TooltipContent>
                            </Tooltip>

                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button variant="ghost" size="icon" aria-label="Settings">
                                        <Settings className="h-4 w-4" />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>Open settings</TooltipContent>
                            </Tooltip>

                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button variant="ghost" size="icon" aria-label="User profile">
                                        <User className="h-4 w-4" />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent side="bottom">View profile</TooltipContent>
                            </Tooltip>
                        </div>
                    </CardContent>
                </Card>

                {/* Dropdown Menu */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Dropdown Menu</CardTitle>
                        <CardDescription>Contextual action menus triggered by a button.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-3">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline">
                                    Actions
                                    <ChevronDown className="h-3.5 w-3.5" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                                <DropdownMenuLabel>Account</DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem>
                                    <User className="h-4 w-4" />View profile
                                </DropdownMenuItem>
                                <DropdownMenuItem>
                                    <Settings className="h-4 w-4" />Settings
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem className="text-destructive focus:text-destructive">
                                    <LogOut className="h-4 w-4" />Sign out
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>

                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" aria-label="More options">
                                    <MoreHorizontal className="h-4 w-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem>Edit</DropdownMenuItem>
                                <DropdownMenuItem>Duplicate</DropdownMenuItem>
                                <DropdownMenuItem>Archive</DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem className="text-destructive focus:text-destructive">
                                    Delete
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </CardContent>
                </Card>
            </div>
        </TooltipProvider>
    );
}
