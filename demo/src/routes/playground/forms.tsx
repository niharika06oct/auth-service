import { createFileRoute } from '@tanstack/react-router';
import { useForm } from '@tanstack/react-form';
import { motion, type MotionProps } from 'motion/react';
import { FormInput } from 'lucide-react';
import { z } from 'zod';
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
import { toast } from '@/hooks/use-toast';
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

const invalidEmailSchema = z.object({
    email: z.string().email('Enter a valid email address.'),
});

function InvalidEmailShowcase() {
    const form = useForm({
        defaultValues: { email: 'bad@' },
        validators: { onChange: invalidEmailSchema },
        onSubmit: async ({ value }) => {
            toast({ title: 'Submitted', description: value.email });
        },
    });

    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                void form.handleSubmit();
            }}
        >
            <form.Field
                name="email"
                children={(field) => {
                    const errorMessage = field.state.meta.errors[0];
                    const errorText =
                        typeof errorMessage === 'string'
                            ? errorMessage
                            : (errorMessage as { message?: string } | undefined)?.message;
                    return (
                        <div className="space-y-1.5">
                            <Label htmlFor={field.name}>Invalid</Label>
                            <Input
                                id={field.name}
                                type="email"
                                aria-invalid={errorText ? true : undefined}
                                value={field.state.value}
                                onBlur={field.handleBlur}
                                onChange={(e) => field.handleChange(e.target.value)}
                            />
                            {errorText && <p className="text-xs text-destructive">{errorText}</p>}
                        </div>
                    );
                }}
            />
        </form>
    );
}

const toggleFormSchema = z.object({
    remember: z.boolean(),
    subscribe: z.boolean(),
    terms: z.boolean(),
    newsletter: z.boolean(),
    darkMode: z.boolean(),
    pushNotifications: z.boolean(),
    require2FA: z.boolean(),
    analytics: z.boolean(),
});

type ToggleFormValues = z.infer<typeof toggleFormSchema>;

const toggleDefaults: ToggleFormValues = {
    remember: true,
    subscribe: false,
    terms: false,
    newsletter: false,
    darkMode: false,
    pushNotifications: true,
    require2FA: false,
    analytics: true,
};

const composedFormSchema = z.object({
    fullName: z.string().min(1, 'Enter your name.'),
    workEmail: z.string().email('Enter a valid work email.'),
    role: z.string().min(1, 'Pick a role.'),
    bio: z.string().max(280, 'Keep it under 280 characters.'),
    terms: z.boolean().refine((v) => v, 'You must accept the terms.'),
});

function FormsPage() {
    const { variants } = useMotion();

    const toggleForm = useForm({
        defaultValues: toggleDefaults,
        validators: { onChange: toggleFormSchema },
    });

    const composedForm = useForm({
        defaultValues: {
            fullName: '',
            workEmail: '',
            role: '',
            bio: '',
            terms: false,
        },
        validators: { onChange: composedFormSchema },
        onSubmit: async ({ value }) => {
            toast({
                title: 'Form submitted',
                description: `${value.fullName} — ${value.workEmail} (${value.role})`,
            });
        },
    });

    return (
        <div className="space-y-10 py-4">
            <motion.div {...(variants.fadeInUp as MotionProps)} className="space-y-2">
                <div className="flex items-center gap-2">
                    <FormInput className="h-6 w-6 text-primary" />
                    <h1 className="text-3xl font-bold tracking-tight">Forms</h1>
                </div>
                <p className="text-muted-foreground">
                    Input primitives, selection controls, and progress indicators — wired through TanStack Form.
                </p>
            </motion.div>

            <Separator />

            {/* Text Inputs — uncontrolled primitive showcase */}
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
                            <InvalidEmailShowcase />
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Textarea — uncontrolled primitive showcase */}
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

            {/* Select — uncontrolled primitive showcase */}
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

            {/* Checkbox — wired through toggleForm */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Checkbox</CardTitle>
                    <CardDescription>Boolean toggles driven by a shared TanStack Form.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex flex-wrap gap-x-8 gap-y-3">
                        <ToggleCheckbox form={toggleForm} name="remember" label="Remember me" />
                        <ToggleCheckbox form={toggleForm} name="subscribe" label="Subscribe to emails" />
                        <ToggleCheckbox form={toggleForm} name="terms" label="I agree to the terms" />
                        <ToggleCheckbox form={toggleForm} name="newsletter" label="Marketing updates" />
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

            {/* Switch — wired through toggleForm */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Switch</CardTitle>
                    <CardDescription>Toggles for binary settings, also driven by the shared form.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex flex-wrap gap-x-8 gap-y-3">
                        <ToggleSwitch form={toggleForm} name="darkMode" label="Dark mode" />
                        <ToggleSwitch form={toggleForm} name="pushNotifications" label="Push notifications" />
                        <ToggleSwitch form={toggleForm} name="require2FA" label="Require 2FA" />
                        <ToggleSwitch form={toggleForm} name="analytics" label="Usage analytics" />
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

            {/* Progress — uncontrolled primitive showcase */}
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

            {/* Composed form — realistic TanStack Form + Zod integration */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Composed form example</CardTitle>
                    <CardDescription>A realistic form with validation, combining multiple controls.</CardDescription>
                </CardHeader>
                <CardContent>
                    <form
                        className="max-w-sm space-y-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            void composedForm.handleSubmit();
                        }}
                    >
                        <composedForm.Field
                            name="fullName"
                            children={(field) => (
                                <div className="space-y-1.5">
                                    <Label htmlFor={field.name}>Full name</Label>
                                    <Input
                                        id={field.name}
                                        placeholder="Amara Singh"
                                        value={field.state.value}
                                        onBlur={field.handleBlur}
                                        onChange={(e) => field.handleChange(e.target.value)}
                                    />
                                </div>
                            )}
                        />

                        <composedForm.Field
                            name="workEmail"
                            children={(field) => {
                                const errorMessage = field.state.meta.errors[0];
                                const errorText =
                                    typeof errorMessage === 'string'
                                        ? errorMessage
                                        : (errorMessage as { message?: string } | undefined)?.message;
                                return (
                                    <div className="space-y-1.5">
                                        <Label htmlFor={field.name}>Work email</Label>
                                        <Input
                                            id={field.name}
                                            type="email"
                                            placeholder="amara@acme.dev"
                                            aria-invalid={field.state.meta.isTouched && errorText ? true : undefined}
                                            value={field.state.value}
                                            onBlur={field.handleBlur}
                                            onChange={(e) => field.handleChange(e.target.value)}
                                        />
                                        {field.state.meta.isTouched && errorText && (
                                            <p className="text-xs text-destructive">{errorText}</p>
                                        )}
                                    </div>
                                );
                            }}
                        />

                        <composedForm.Field
                            name="role"
                            children={(field) => (
                                <div className="space-y-1.5">
                                    <Label htmlFor="ex-role-select">Role</Label>
                                    <Select value={field.state.value} onValueChange={(v) => field.handleChange(v)}>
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
                            )}
                        />

                        <composedForm.Field
                            name="bio"
                            children={(field) => (
                                <div className="space-y-1.5">
                                    <Label htmlFor={field.name}>Bio</Label>
                                    <Textarea
                                        id={field.name}
                                        placeholder="Tell us a bit about yourself…"
                                        rows={3}
                                        value={field.state.value}
                                        onBlur={field.handleBlur}
                                        onChange={(e) => field.handleChange(e.target.value)}
                                    />
                                </div>
                            )}
                        />

                        <composedForm.Field
                            name="terms"
                            children={(field) => (
                                <div className="flex items-center gap-2">
                                    <Checkbox
                                        id={field.name}
                                        checked={field.state.value}
                                        onCheckedChange={(v) => field.handleChange(Boolean(v))}
                                    />
                                    <Label htmlFor={field.name} className="cursor-pointer text-sm font-normal">
                                        I agree to the terms of service
                                    </Label>
                                </div>
                            )}
                        />

                        <composedForm.Subscribe
                            selector={(state) => ({ canSubmit: state.canSubmit, isSubmitting: state.isSubmitting })}
                            children={({ canSubmit, isSubmitting }) => (
                                <div className="flex gap-2 pt-2">
                                    <Button type="submit" className="flex-1" disabled={!canSubmit || isSubmitting}>
                                        Save changes
                                    </Button>
                                    <Button type="button" variant="outline" onClick={() => composedForm.reset()}>
                                        Cancel
                                    </Button>
                                </div>
                            )}
                        />
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ToggleForm = any;

function ToggleCheckbox({ form, name, label }: { form: ToggleForm; name: keyof ToggleFormValues; label: string }) {
    return (
        <form.Field
            name={name}
            children={(field: { state: { value: boolean }; handleChange: (v: boolean) => void }) => (
                <div className="flex items-center gap-2">
                    <Checkbox
                        id={`toggle-${name}`}
                        checked={field.state.value}
                        onCheckedChange={(v) => field.handleChange(Boolean(v))}
                    />
                    <Label htmlFor={`toggle-${name}`} className="cursor-pointer text-sm font-normal">
                        {label}
                    </Label>
                </div>
            )}
        />
    );
}

function ToggleSwitch({ form, name, label }: { form: ToggleForm; name: keyof ToggleFormValues; label: string }) {
    return (
        <form.Field
            name={name}
            children={(field: { state: { value: boolean }; handleChange: (v: boolean) => void }) => (
                <div className="flex items-center gap-2">
                    <Switch
                        id={`toggle-${name}`}
                        checked={field.state.value}
                        onCheckedChange={(v) => field.handleChange(v)}
                    />
                    <Label htmlFor={`toggle-${name}`} className="cursor-pointer text-sm font-normal">
                        {label}
                    </Label>
                </div>
            )}
        />
    );
}
