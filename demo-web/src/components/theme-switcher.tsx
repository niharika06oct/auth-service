import { Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuSub,
    DropdownMenuSubContent,
    DropdownMenuSubTrigger,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTheme } from '@/lib/theme-provider';
import { useMotion } from '@/lib/motion-provider';

export function ThemeSwitcher() {
    const { designSystem, mode, setDesignSystem, setMode, availableDesignSystems, availableModes } = useTheme();
    const { presetId, setPreset, availablePresets } = useMotion();

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Display settings">
                    <Settings className="h-4 w-4" />
                </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-48">
                {/* Design system submenu */}
                <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                        <span>Design system</span>
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                        <DropdownMenuLabel>Design system</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuRadioGroup
                            value={designSystem}
                            onValueChange={(v) => setDesignSystem(v as Parameters<typeof setDesignSystem>[0])}
                        >
                            {Object.values(availableDesignSystems).map((ds) => (
                                <DropdownMenuRadioItem key={ds.id} value={ds.id}>
                                    {ds.label}
                                </DropdownMenuRadioItem>
                            ))}
                        </DropdownMenuRadioGroup>
                    </DropdownMenuSubContent>
                </DropdownMenuSub>

                {/* Mode submenu */}
                <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                        <span>Mode</span>
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                        <DropdownMenuLabel>Mode</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuRadioGroup
                            value={mode}
                            onValueChange={(v) => setMode(v as Parameters<typeof setMode>[0])}
                        >
                            {Object.values(availableModes).map((m) => (
                                <DropdownMenuRadioItem key={m.id} value={m.id}>
                                    {m.label}
                                </DropdownMenuRadioItem>
                            ))}
                        </DropdownMenuRadioGroup>
                    </DropdownMenuSubContent>
                </DropdownMenuSub>

                <DropdownMenuSeparator />

                {/* Motion preset submenu */}
                <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                        <span>Motion</span>
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                        <DropdownMenuLabel>Animation preset</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuRadioGroup
                            value={presetId}
                            onValueChange={(v) => setPreset(v as Parameters<typeof setPreset>[0])}
                        >
                            {Object.values(availablePresets).map((preset) => (
                                <DropdownMenuRadioItem key={preset.id} value={preset.id}>
                                    {preset.label}
                                </DropdownMenuRadioItem>
                            ))}
                        </DropdownMenuRadioGroup>
                    </DropdownMenuSubContent>
                </DropdownMenuSub>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
