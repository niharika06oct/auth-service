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
    const { themeId, setTheme, availableThemes } = useTheme();
    const { presetId, setPreset, availablePresets } = useMotion();

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Display settings">
                    <Settings className="h-4 w-4" />
                </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-44">
                {/* Color theme submenu */}
                <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                        <span>Theme</span>
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                        <DropdownMenuLabel>Color theme</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuRadioGroup
                            value={themeId}
                            onValueChange={(v) => setTheme(v as Parameters<typeof setTheme>[0])}
                        >
                            {Object.values(availableThemes).map((theme) => (
                                <DropdownMenuRadioItem key={theme.id} value={theme.id}>
                                    {theme.label}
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
