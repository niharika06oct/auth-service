package com.authservice.demo.android.theme

import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.dynamicDarkColorScheme
import androidx.compose.material3.dynamicLightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.platform.LocalContext

/**
 * Root theme for every visible Composable.
 *
 * - [ThemeMode.System] uses [isSystemInDarkTheme]; `Light` and `Dark` force the choice.
 * - On Android 12+ ([Build.VERSION_CODES.S]) we use Material You's wallpaper-derived color
 *   schemes via [dynamicLightColorScheme] / [dynamicDarkColorScheme].
 * - On older devices we fall back to the brand-seed-derived [LightColors] / [DarkColors].
 *
 * See [docs/theming.md](../../../../../../../../docs/theming.md).
 */
@Composable
fun DemoTheme(
    themeMode: ThemeMode = ThemeMode.System,
    themeController: ThemeController? = null,
    useDynamicColor: Boolean = true,
    content: @Composable () -> Unit,
) {
    val isDark = when (themeMode) {
        ThemeMode.System -> isSystemInDarkTheme()
        ThemeMode.Light -> false
        ThemeMode.Dark -> true
    }
    val context = LocalContext.current
    val colorScheme = when {
        useDynamicColor && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ->
            if (isDark) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
        isDark -> DarkColors
        else -> LightColors
    }

    CompositionLocalProvider(LocalThemeController provides themeController) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = DemoTypography,
            shapes = DemoShapes,
            content = content,
        )
    }
}
