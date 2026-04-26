package com.authservice.demo.android.ui.components

import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Check
import androidx.compose.material.icons.outlined.Palette
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.WbSunny
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import com.authservice.demo.android.theme.DesignPreset
import com.authservice.demo.android.theme.LocalThemeController
import com.authservice.demo.android.theme.ThemeMode

/**
 * Top-app-bar actions for display settings. Keeps the light/dark switch visible while retaining the
 * full preset/mode menu behind the gear.
 */
@Composable
fun ThemeControls() {
    val controller = LocalThemeController.current ?: return
    val currentMode by controller.mode.collectAsState()

    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier.padding(end = 4.dp),
    ) {
        Icon(
            imageVector = Icons.Outlined.WbSunny,
            contentDescription = null,
            tint = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Switch(
            checked = currentMode == ThemeMode.Dark,
            onCheckedChange = { isDark ->
                controller.setMode(if (isDark) ThemeMode.Dark else ThemeMode.Light)
            },
            modifier = Modifier.padding(horizontal = 8.dp),
        )
        ThemeSwitcherMenu()
    }
}

/**
 * Gear-icon button + dropdown for switching the active [DesignPreset] and [ThemeMode]. Reads
 * [LocalThemeController] so it can be dropped into any screen's top-app-bar `actions` slot
 * without taking a ViewModel dependency.
 *
 * Mirrors the UX of `demo-web`'s `ThemeSwitcher` (settings icon → submenu of presets, submenu of
 * modes), flattened into a single dropdown since Compose `DropdownMenu` doesn't have submenus.
 */
@Composable
fun ThemeSwitcherMenu() {
    val controller = LocalThemeController.current ?: return
    val currentPreset by controller.preset.collectAsState()
    val currentMode by controller.mode.collectAsState()
    var open by remember { mutableStateOf(false) }

    IconButton(onClick = { open = true }) {
        Icon(
            imageVector = Icons.Outlined.Settings,
            contentDescription = "Display settings",
        )
    }

    DropdownMenu(expanded = open, onDismissRequest = { open = false }) {
        SectionLabel(icon = Icons.Outlined.Palette, label = "Design preset")
        DesignPreset.entries.forEach { preset ->
            DropdownMenuItem(
                text = { Text(preset.label) },
                trailingIcon = {
                    if (preset == currentPreset) {
                        Icon(
                            imageVector = Icons.Outlined.Check,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary,
                        )
                    }
                },
                onClick = {
                    controller.setPreset(preset)
                    open = false
                },
            )
        }

        HorizontalDivider()

        SectionLabel(icon = Icons.Outlined.Settings, label = "Mode")
        ThemeMode.entries.forEach { mode ->
            DropdownMenuItem(
                text = { Text(mode.label) },
                trailingIcon = {
                    if (mode == currentMode) {
                        Icon(
                            imageVector = Icons.Outlined.Check,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary,
                        )
                    }
                },
                onClick = {
                    controller.setMode(mode)
                    open = false
                },
            )
        }
    }
}

@Composable
private fun SectionLabel(icon: ImageVector, label: String) {
    DropdownMenuItem(
        enabled = false,
        text = {
            Text(
                text = label,
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        },
        leadingIcon = {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        },
        onClick = {},
    )
}
