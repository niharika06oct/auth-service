package com.authservice.demo.android.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider

/**
 * Root theme for every visible Composable.
 *
 * - [ThemeMode.System] uses [isSystemInDarkTheme]; `Light` and `Dark` force the choice.
 * - [designPreset] selects a brand bundle ([Presets]) — colors, shapes, and typography all swap
 *   together so each preset feels distinct.
 *
 * Material You dynamic color is intentionally not used: it would override the brand-specific
 * palettes that are the whole point of the preset switcher.
 *
 * See [docs/theming.md](../../../../../../../../docs/theming.md).
 */
@Composable
fun DemoTheme(
    themeMode: ThemeMode = ThemeMode.System,
    designPreset: DesignPreset = DesignPreset.GooglePay,
    themeController: ThemeController? = null,
    content: @Composable () -> Unit,
) {
    val isDark = when (themeMode) {
        ThemeMode.System -> isSystemInDarkTheme()
        ThemeMode.Light -> false
        ThemeMode.Dark -> true
    }
    val tokens = Presets.forId(designPreset)
    val colorScheme = if (isDark) tokens.darkColors else tokens.lightColors

    CompositionLocalProvider(LocalThemeController provides themeController) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = tokens.typography,
            shapes = tokens.shapes,
            content = content,
        )
    }
}
