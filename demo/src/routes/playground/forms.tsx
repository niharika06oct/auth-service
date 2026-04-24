import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { motion, type MotionProps } from 'motion/react';
import { FormInput } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { useMotion } from '@/lib/motion-provider';

export const Route = createFileRoute('/playground/forms')({
    component: FormsPage,
});

function SectionLabel({ children }: { children: React.ReactNode }) {
    return (
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {children}
        </p>
    );
}

function CheckboxField({ id, label, defaultChecked = false }: { id: string; label: string; defaultChecked?: boolean }) {
    const [checked, setChecked] = useState(defaultChecked);
    return (
        <div className="flex items-center gap-2">
            <Checkbox id={id} checked={checked} onCheckedChange={(v) => setChecked(Boolean(v))} />
            <Label htmlFor={id} className="cursor-pointer text-sm font-normal">{label}</Label>
        </div>
    );
}

function SwitchField({ id, label, defaultChecked = false }: { id: string; label: string; defaultChecked?: boolean }) {
    const [checked, setChecked] = useState(defaultChecked);
    return (
        <div className="flex items-center gap-2">
            <Switch id={id} checked={checked} onCheckedChange={setChecked} />
            <Label htmlFor={id} className="cursor-pointer text-sm font-normal">{label}</Label>
        </div>
    );
}

function FormsPage() {
    const { variants } = useMotion();

    return (
        <div className="space-y-10 py-4">
            <motion.div {...(variants.fadeInUp as MotionProps)} className="space-y-2">
                <div className="flex items-center gap-2">
                    <FormInput className="h-6 w-6 text-primary" />
                    <h1 className="text-3xl font-bold tracking-tight">Forms</h1>
                </div>
                <p className="text-muted-foreground">
                    Input primitives, selection controls, and progress indicators.
                </p>
            </motion.div>

            <Separator />

            {/* Text Inputs */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Input</CardTitle>
                    <CardDescription>Text field variants and states.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div>
                        <SectionLabel>Types</SectionLabel>
                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="f-text">Text</Label>
                                <Input id="f-text" placeholder="Your name" />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="f-email">Email</Label>
                                <Input id="f-email" type="email" placeholder="you@example.com" />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="f-pass">Password</Label>
                                <Input id="f-pass" type="password" placeholder="••••••••" />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="f-num">Number</Label>
                                <Input id="f-num" type="number" placeholder="0" />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="f-search">Search</Label>
                                <Input id="f-search" type="search" placeholder="Search…" />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="f-url">URL</Label>
                                <Input id="f-url" type="url" placeholder="https://example.com" />
                            </div>
                        </div>
                    </div>

                    <Separator />

                    <div>
                        <SectionLabel>States</SectionLabel>
                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="f-default">Default</Label>
                                <Input id="f-default" placeholder="Placeholder text" />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="f-filled">Filled</Label>
                                <Input id="f-filled" defaultValue="Filled value" />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="f-disabled">Disabled</Label>
                                <Input id="f-disabled" disabled placeholder="Disabled" />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="f-readonly">Read only</Label>
                                <Input id="f-readonly" readOnly value="Read only value" />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="f-invalid">Invalid</Label>
                                <Input id="f-invalid" aria-invalid="true" defaultValue="bad@" />
                                <p className="text-xs text-destructive">Enter a valid email address.</p>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Textarea */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Textarea</CardTitle>
                    <CardDescription>Multi-line text input.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="f-bio">Bio (default)</Label>
                        <Textarea id="f-bio" placeholder="Write a short bio…" />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="f-note">Note (4 rows)</Label>
                        <Textarea id="f-note" placeholder="Add a note…" rows={4} />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="f-ta-disabled">Disabled</Label>
                        <Textarea id="f-ta-disabled" disabled placeholder="This field is disabled" />
                    </div>
                </CardContent>
            </Card>

            {/* Select */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Select</CardTitle>
                    <CardDescription>Single-value dropdown picker.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5">
                        <Label htmlFor="f-role">Role</Label>
                        <Select>
                            <SelectTrigger id="f-role">
                                <SelectValue placeholder="Pick a role…" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="admin">Admin</SelectItem>
                                <SelectItem value="member">Member</SelectItem>
                                <SelectItem value="viewer">Viewer</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="f-country">Country</Label>
                        <Select>
                            <SelectTrigger id="f-country">
                                <SelectValue placeholder="Select country…" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="in">India</SelectItem>
                                <SelectItem value="us">United States</SelectItem>
                                <SelectItem value="gb">United Kingdom</SelectItem>
                                <SelectItem value="sg">Singapore</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5">
                        <Label>Disabled</Label>
                        <Select disabled>
                            <SelectTrigger>
                                <SelectValue placeholder="Disabled" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="x">Option</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardContent>
            </Card>

            {/* Checkbox */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Checkbox</CardTitle>
                    <CardDescription>Boolean toggle with label.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex flex-wrap gap-x-8 gap-y-3">
                        <CheckboxField id="f-remember" label="Remember me" defaultChecked />
                        <CheckboxField id="f-subscribe" label="Subscribe to emails" />
                        <CheckboxField id="f-terms" label="I agree to the terms" />
                        <CheckboxField id="f-newsletter" label="Marketing updates" />
                    </div>
                    <Separator />
                    <div className="flex items-center gap-2">
                        <Checkbox id="f-disabled-cb" disabled />
                        <Label htmlFor="f-disabled-cb" className="text-sm font-normal text-muted-foreground">
                            Disabled checkbox
                        </Label>
                    </div>
                    <div className="flex items-center gap-2">
                        <Checkbox id="f-disabled-checked" disabled checked />
                        <Label htmlFor="f-disabled-checked" className="text-sm font-normal text-muted-foreground">
                            Disabled + checked
                        </Label>
                    </div>
                </CardContent>
            </Card>

            {/* Switch */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Switch</CardTitle>
                    <CardDescription>Toggle for binary settings.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex flex-wrap gap-x-8 gap-y-3">
                        <SwitchField id="f-dark" label="Dark mode" />
                        <SwitchField id="f-notif" label="Push notifications" defaultChecked />
                        <SwitchField id="f-2fa" label="Require 2FA" />
                        <SwitchField id="f-analytics" label="Usage analytics" defaultChecked />
                    </div>
                    <Separator />
                    <div className="flex items-center gap-2">
                        <Switch id="f-sw-disabled" disabled />
                        <Label htmlFor="f-sw-disabled" className="text-sm font-normal text-muted-foreground">
                            Disabled switch
                        </Label>
                    </div>
                </CardContent>
            </Card>

            {/* Progress */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Progress</CardTitle>
                    <CardDescription>Determinate completion indicators.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="max-w-md space-y-4">
                        {[
                            { value: 10, label: 'Getting started — 10%' },
                            { value: 25, label: 'Profile setup — 25%' },
                            { value: 60, label: 'Storage used — 60%' },
                            { value: 80, label: 'Import progress — 80%' },
                            { value: 100, label: 'Onboarding complete — 100%' },
                        ].map(({ value, label }) => (
                            <div key={label} className="space-y-1.5">
                                <div className="flex justify-between text-xs text-muted-foreground">
                                    <span>{label}</span>
                                    <span>{value}%</span>
                                </div>
                                <Progress value={value} />
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* Composed form example */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Composed form example</CardTitle>
                    <CardDescription>A realistic form combining multiple controls.</CardDescription>
                </CardHeader>
                <CardContent>
                    <form className="max-w-sm space-y-4" onSubmit={(e) => e.preventDefault()}>
                        <div className="space-y-1.5">
                            <Label htmlFor="ex-name">Full name</Label>
                            <Input id="ex-name" placeholder="Amara Singh" />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="ex-email">Work email</Label>
                            <Input id="ex-email" type="email" placeholder="amara@acme.dev" />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="ex-role-select">Role</Label>
                            <Select>
                                <SelectTrigger id="ex-role-select">
                                    <SelectValue placeholder="Select role…" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="admin">Admin</SelectItem>
                                    <SelectItem value="member">Member</SelectItem>
                                    <SelectItem value="viewer">Viewer</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="ex-bio">Bio</Label>
                            <Textarea id="ex-bio" placeholder="Tell us a bit about yourself…" rows={3} />
                        </div>
                        <CheckboxField id="ex-terms" label="I agree to the terms of service" />
                        <div className="flex gap-2 pt-2">
                            <Button type="submit" className="flex-1">Save changes</Button>
                            <Button type="button" variant="outline">Cancel</Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
