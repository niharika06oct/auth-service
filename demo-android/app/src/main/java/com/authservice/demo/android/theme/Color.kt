package com.authservice.demo.android.theme

import androidx.compose.material3.ColorScheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.ui.graphics.Color

// Brand seed (mirrors res/values/colors.xml). The full palette is derived from this.
private val BrandSeed = Color(0xFF5C6BC0)
private val BrandSeedDark = Color(0xFF7986CB)

internal val LightColors: ColorScheme = lightColorScheme(
    primary = BrandSeed,
    onPrimary = Color.White,
    primaryContainer = Color(0xFFDDE1FF),
    onPrimaryContainer = Color(0xFF0F1A52),
    secondary = Color(0xFF5B5D72),
    onSecondary = Color.White,
    secondaryContainer = Color(0xFFE0E1F9),
    onSecondaryContainer = Color(0xFF181A2C),
    tertiary = Color(0xFF77546E),
    onTertiary = Color.White,
    tertiaryContainer = Color(0xFFFFD7F0),
    onTertiaryContainer = Color(0xFF2D1228),
    error = Color(0xFFB3261E),
    onError = Color.White,
    errorContainer = Color(0xFFF9DEDC),
    onErrorContainer = Color(0xFF410E0B),
    background = Color(0xFFFCFCFF),
    onBackground = Color(0xFF1B1B1F),
    surface = Color(0xFFFCFCFF),
    onSurface = Color(0xFF1B1B1F),
    surfaceVariant = Color(0xFFE3E1EC),
    onSurfaceVariant = Color(0xFF46464F),
    outline = Color(0xFF777680),
    outlineVariant = Color(0xFFC7C5D0),
    inverseSurface = Color(0xFF303034),
    inverseOnSurface = Color(0xFFF2F0F4),
    inversePrimary = BrandSeedDark,
    surfaceTint = BrandSeed,
)

internal val DarkColors: ColorScheme = darkColorScheme(
    primary = BrandSeedDark,
    onPrimary = Color(0xFF1A2470),
    primaryContainer = Color(0xFF323F89),
    onPrimaryContainer = Color(0xFFDDE1FF),
    secondary = Color(0xFFC4C5DD),
    onSecondary = Color(0xFF2D2F42),
    secondaryContainer = Color(0xFF434559),
    onSecondaryContainer = Color(0xFFE0E1F9),
    tertiary = Color(0xFFE6BAD7),
    onTertiary = Color(0xFF45263E),
    tertiaryContainer = Color(0xFF5D3D55),
    onTertiaryContainer = Color(0xFFFFD7F0),
    error = Color(0xFFF2B8B5),
    onError = Color(0xFF601410),
    errorContainer = Color(0xFF8C1D18),
    onErrorContainer = Color(0xFFF9DEDC),
    background = Color(0xFF101316),
    onBackground = Color(0xFFE5E1E5),
    surface = Color(0xFF101316),
    onSurface = Color(0xFFE5E1E5),
    surfaceVariant = Color(0xFF46464F),
    onSurfaceVariant = Color(0xFFC7C5D0),
    outline = Color(0xFF918F9A),
    outlineVariant = Color(0xFF46464F),
    inverseSurface = Color(0xFFE5E1E5),
    inverseOnSurface = Color(0xFF303034),
    inversePrimary = BrandSeed,
    surfaceTint = BrandSeedDark,
)

/** Non-themable accents used by docs-flagged exception components (password-strength bar). */
object DemoAccentColors {
    val StrengthWeak = Color(0xFFB3261E)
    val StrengthFair = Color(0xFFE08F19)
    val StrengthOk = Color(0xFFA48800)
    val StrengthGood = Color(0xFF306A37)
    val StrengthGreat = Color(0xFF1F7A37)
}
