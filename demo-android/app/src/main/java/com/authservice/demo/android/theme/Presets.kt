package com.authservice.demo.android.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.googlefonts.Font
import androidx.compose.ui.text.googlefonts.GoogleFont
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.authservice.demo.android.R

/**
 * Per-preset bundle of Material 3 tokens. [DemoTheme] picks one based on the user's selection.
 *
 * Tokens are hand-tuned per brand instead of derived from a seed because each preset has a very
 * different feel (corner radius, font weight, color temperature) that a single seed can't capture.
 */
internal data class PresetTokens(
    val lightColors: ColorScheme,
    val darkColors: ColorScheme,
    val shapes: Shapes,
    val typography: Typography,
)

private val FontProvider = GoogleFont.Provider(
    providerAuthority = "com.google.android.gms.fonts",
    providerPackage = "com.google.android.gms",
    certificates = R.array.com_google_android_gms_fonts_certs,
)

private fun gFontFamily(name: String): FontFamily = FontFamily(
    Font(googleFont = GoogleFont(name), fontProvider = FontProvider, weight = FontWeight.Normal),
    Font(googleFont = GoogleFont(name), fontProvider = FontProvider, weight = FontWeight.Medium),
    Font(googleFont = GoogleFont(name), fontProvider = FontProvider, weight = FontWeight.SemiBold),
    Font(googleFont = GoogleFont(name), fontProvider = FontProvider, weight = FontWeight.Bold),
    Font(googleFont = GoogleFont(name), fontProvider = FontProvider, weight = FontWeight.ExtraBold),
)

/**
 * Build a Material 3 [Typography] using a single [FontFamily] across the scale.
 *
 * Per-band knobs let each preset express its brand voice without expanding the call site:
 * - `*TrackingEm` adds em-relative letter-spacing on display/headline (negative = tight, brand-classic for Linear/Stripe).
 * - `*SizeScale` multiplies sizes/line-heights for display/headline (Linear is denser; Duolingo bumps headlines).
 * - `bodyWeight` / `labelWeight` let brands like Duolingo carry weight into body and label rows.
 */
private fun typographyFor(
    family: FontFamily,
    displayWeight: FontWeight = FontWeight.SemiBold,
    headlineWeight: FontWeight = FontWeight.SemiBold,
    titleWeight: FontWeight = FontWeight.Medium,
    bodyWeight: FontWeight = FontWeight.Normal,
    labelWeight: FontWeight = FontWeight.Medium,
    letterSpacingScale: Float = 1f,
    displayTrackingEm: Float = 0f,
    headlineTrackingEm: Float = 0f,
    displaySizeScale: Float = 1f,
    headlineSizeScale: Float = 1f,
): Typography {
    fun ts(
        weight: FontWeight,
        size: Int,
        lineHeight: Int,
        letterSpacing: Float = 0f,
        extraTrackingEm: Float = 0f,
        sizeScale: Float = 1f,
    ): TextStyle {
        val scaledSize = (size * sizeScale).toInt().coerceAtLeast(1)
        val scaledLineHeight = (lineHeight * sizeScale).toInt().coerceAtLeast(1)
        val emTrackingSp = scaledSize * extraTrackingEm
        val totalLetterSpacing = (letterSpacing * letterSpacingScale) + emTrackingSp
        return TextStyle(
            fontFamily = family,
            fontWeight = weight,
            fontSize = scaledSize.sp,
            lineHeight = scaledLineHeight.sp,
            letterSpacing = totalLetterSpacing.sp,
        )
    }
    return Typography(
        displayLarge = ts(displayWeight, 57, 64, -0.25f, displayTrackingEm, displaySizeScale),
        displayMedium = ts(displayWeight, 45, 52, 0f, displayTrackingEm, displaySizeScale),
        displaySmall = ts(displayWeight, 36, 44, 0f, displayTrackingEm, displaySizeScale),
        headlineLarge = ts(headlineWeight, 32, 40, 0f, headlineTrackingEm, headlineSizeScale),
        headlineMedium = ts(headlineWeight, 28, 36, 0f, headlineTrackingEm, headlineSizeScale),
        headlineSmall = ts(headlineWeight, 24, 32, 0f, headlineTrackingEm, headlineSizeScale),
        titleLarge = ts(titleWeight, 22, 28),
        titleMedium = ts(titleWeight, 16, 24, 0.15f),
        titleSmall = ts(titleWeight, 14, 20, 0.1f),
        bodyLarge = ts(bodyWeight, 16, 24, 0.5f),
        bodyMedium = ts(bodyWeight, 14, 20, 0.25f),
        bodySmall = ts(bodyWeight, 12, 16, 0.4f),
        labelLarge = ts(labelWeight, 14, 20, 0.1f),
        labelMedium = ts(labelWeight, 12, 16, 0.5f),
        labelSmall = ts(labelWeight, 11, 16, 0.5f),
    )
}

// --------------------------------------------------------------------------------------------
// Google Pay — clean, blue, generous radii, Google Sans Text
// --------------------------------------------------------------------------------------------

private val GooglePayLight = lightColorScheme(
    primary = Color(0xFF1A73E8),
    onPrimary = Color.White,
    primaryContainer = Color(0xFFD2E3FC),
    onPrimaryContainer = Color(0xFF0B57D0),
    secondary = Color(0xFF1E8E3E),
    onSecondary = Color.White,
    secondaryContainer = Color(0xFFCEEAD6),
    onSecondaryContainer = Color(0xFF0D652D),
    tertiary = Color(0xFFE8710A),
    onTertiary = Color.White,
    tertiaryContainer = Color(0xFFFEEFC3),
    onTertiaryContainer = Color(0xFF8E4506),
    error = Color(0xFFD93025),
    onError = Color.White,
    errorContainer = Color(0xFFFAD2CF),
    onErrorContainer = Color(0xFF5A1009),
    background = Color(0xFFF8F9FA),
    onBackground = Color(0xFF202124),
    surface = Color(0xFFFFFFFF),
    onSurface = Color(0xFF202124),
    surfaceVariant = Color(0xFFF1F3F4),
    onSurfaceVariant = Color(0xFF5F6368),
    surfaceContainerLowest = Color(0xFFFFFFFF),
    surfaceContainerLow = Color(0xFFF8F9FA),
    surfaceContainer = Color(0xFFF1F3F4),
    surfaceContainerHigh = Color(0xFFE8EAED),
    surfaceContainerHighest = Color(0xFFDADCE0),
    outline = Color(0xFFDADCE0),
    outlineVariant = Color(0xFFE8EAED),
    inverseSurface = Color(0xFF303134),
    inverseOnSurface = Color(0xFFF1F3F4),
    inversePrimary = Color(0xFF8AB4F8),
    surfaceTint = Color(0xFF1A73E8),
)

private val GooglePayDark = darkColorScheme(
    primary = Color(0xFF8AB4F8),
    onPrimary = Color(0xFF0B2A66),
    primaryContainer = Color(0xFF174EA6),
    onPrimaryContainer = Color(0xFFD2E3FC),
    secondary = Color(0xFF81C995),
    onSecondary = Color(0xFF0D3B1E),
    secondaryContainer = Color(0xFF1E8E3E),
    onSecondaryContainer = Color(0xFFCEEAD6),
    tertiary = Color(0xFFFCAD70),
    onTertiary = Color(0xFF4A2300),
    tertiaryContainer = Color(0xFFB85F0C),
    onTertiaryContainer = Color(0xFFFEEFC3),
    error = Color(0xFFF28B82),
    onError = Color(0xFF601410),
    errorContainer = Color(0xFF8C1D18),
    onErrorContainer = Color(0xFFFAD2CF),
    background = Color(0xFF1B1C1E),
    onBackground = Color(0xFFE8EAED),
    surface = Color(0xFF202124),
    onSurface = Color(0xFFE8EAED),
    surfaceVariant = Color(0xFF303134),
    onSurfaceVariant = Color(0xFF9AA0A6),
    surfaceContainerLowest = Color(0xFF1B1C1E),
    surfaceContainerLow = Color(0xFF28292C),
    surfaceContainer = Color(0xFF2D2E31),
    surfaceContainerHigh = Color(0xFF35363A),
    surfaceContainerHighest = Color(0xFF3F4042),
    outline = Color(0xFF5F6368),
    outlineVariant = Color(0xFF3C4043),
    inverseSurface = Color(0xFFE8EAED),
    inverseOnSurface = Color(0xFF303134),
    inversePrimary = Color(0xFF1A73E8),
    surfaceTint = Color(0xFF8AB4F8),
)

// Buttons in M3 1.3+ resolve through Shapes.large; setting it to RoundedCornerShape(50)
// makes the GPay filled button render as a pill — its signature look.
private val GooglePayShapes = Shapes(
    extraSmall = RoundedCornerShape(8.dp),
    small = RoundedCornerShape(12.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(percent = 50),
    extraLarge = RoundedCornerShape(28.dp),
)

// --------------------------------------------------------------------------------------------
// Duolingo — vibrant green, chunky rounded, Nunito ExtraBold
// --------------------------------------------------------------------------------------------

private val DuolingoLight = lightColorScheme(
    primary = Color(0xFF58CC02),
    onPrimary = Color.White,
    primaryContainer = Color(0xFFD7FFB8),
    onPrimaryContainer = Color(0xFF1F6B00),
    secondary = Color(0xFF1CB0F6),
    onSecondary = Color.White,
    secondaryContainer = Color(0xFFCDEEFF),
    onSecondaryContainer = Color(0xFF005377),
    tertiary = Color(0xFFFFC800),
    onTertiary = Color(0xFF3F2E00),
    tertiaryContainer = Color(0xFFFFEEAB),
    onTertiaryContainer = Color(0xFF6B4F00),
    error = Color(0xFFFF4B4B),
    onError = Color.White,
    errorContainer = Color(0xFFFFD9D9),
    onErrorContainer = Color(0xFF7A0E0E),
    background = Color(0xFFFFFFFF),
    onBackground = Color(0xFF3C3C3C),
    surface = Color(0xFFFFFFFF),
    onSurface = Color(0xFF3C3C3C),
    surfaceVariant = Color(0xFFF7F7F7),
    onSurfaceVariant = Color(0xFF777777),
    surfaceContainerLowest = Color(0xFFFFFFFF),
    surfaceContainerLow = Color(0xFFF7FBF1),
    surfaceContainer = Color(0xFFEFF7E5),
    surfaceContainerHigh = Color(0xFFE5F0D6),
    surfaceContainerHighest = Color(0xFFD7E8C2),
    outline = Color(0xFFE5E5E5),
    outlineVariant = Color(0xFFF0F0F0),
    inverseSurface = Color(0xFF2D2D2D),
    inverseOnSurface = Color(0xFFF7F7F7),
    inversePrimary = Color(0xFF89E219),
    surfaceTint = Color(0xFF58CC02),
)

private val DuolingoDark = darkColorScheme(
    primary = Color(0xFF89E219),
    onPrimary = Color(0xFF0E2D00),
    primaryContainer = Color(0xFF3F8A02),
    onPrimaryContainer = Color(0xFFD7FFB8),
    secondary = Color(0xFF4DD0FF),
    onSecondary = Color(0xFF002535),
    secondaryContainer = Color(0xFF0A6F9C),
    onSecondaryContainer = Color(0xFFCDEEFF),
    tertiary = Color(0xFFFFD84D),
    onTertiary = Color(0xFF3F2E00),
    tertiaryContainer = Color(0xFFB38C00),
    onTertiaryContainer = Color(0xFFFFEEAB),
    error = Color(0xFFFF7878),
    onError = Color(0xFF4A0000),
    errorContainer = Color(0xFFA51212),
    onErrorContainer = Color(0xFFFFD9D9),
    background = Color(0xFF131F24),
    onBackground = Color(0xFFE5F4FF),
    surface = Color(0xFF131F24),
    onSurface = Color(0xFFE5F4FF),
    surfaceVariant = Color(0xFF1F2A30),
    onSurfaceVariant = Color(0xFF93A1AD),
    surfaceContainerLowest = Color(0xFF0E1619),
    surfaceContainerLow = Color(0xFF18252B),
    surfaceContainer = Color(0xFF1F2C32),
    surfaceContainerHigh = Color(0xFF28363C),
    surfaceContainerHighest = Color(0xFF324047),
    outline = Color(0xFF37464F),
    outlineVariant = Color(0xFF253239),
    inverseSurface = Color(0xFFE5F4FF),
    inverseOnSurface = Color(0xFF1F2A30),
    inversePrimary = Color(0xFF58CC02),
    surfaceTint = Color(0xFF89E219),
)

private val DuolingoShapes = Shapes(
    extraSmall = RoundedCornerShape(12.dp),
    small = RoundedCornerShape(16.dp),
    medium = RoundedCornerShape(20.dp),
    large = RoundedCornerShape(24.dp),
    extraLarge = RoundedCornerShape(32.dp),
)

// --------------------------------------------------------------------------------------------
// Linear — sleek, near-black surfaces, tight radii, indigo accent, Inter
// --------------------------------------------------------------------------------------------

private val LinearLight = lightColorScheme(
    primary = Color(0xFF5E6AD2),
    onPrimary = Color.White,
    primaryContainer = Color(0xFFE3E5FB),
    onPrimaryContainer = Color(0xFF2A338F),
    secondary = Color(0xFF6B7280),
    onSecondary = Color.White,
    secondaryContainer = Color(0xFFE5E7EB),
    onSecondaryContainer = Color(0xFF1F2937),
    tertiary = Color(0xFF8B5CF6),
    onTertiary = Color.White,
    tertiaryContainer = Color(0xFFEDE9FE),
    onTertiaryContainer = Color(0xFF4C1D95),
    error = Color(0xFFE5484D),
    onError = Color.White,
    errorContainer = Color(0xFFFFDBDC),
    onErrorContainer = Color(0xFF7A0F12),
    background = Color(0xFFFCFCFD),
    onBackground = Color(0xFF101828),
    surface = Color(0xFFFCFCFD),
    onSurface = Color(0xFF101828),
    surfaceVariant = Color(0xFFF4F5F7),
    onSurfaceVariant = Color(0xFF6B7280),
    surfaceContainerLowest = Color(0xFFFFFFFF),
    surfaceContainerLow = Color(0xFFFAFAFB),
    surfaceContainer = Color(0xFFF4F5F7),
    surfaceContainerHigh = Color(0xFFEEEFF1),
    surfaceContainerHighest = Color(0xFFE5E7EB),
    outline = Color(0xFFE5E7EB),
    outlineVariant = Color(0xFFEEEFF1),
    inverseSurface = Color(0xFF1F2937),
    inverseOnSurface = Color(0xFFF4F5F7),
    inversePrimary = Color(0xFF7170FF),
    surfaceTint = Color(0xFF5E6AD2),
)

private val LinearDark = darkColorScheme(
    primary = Color(0xFF7170FF),
    onPrimary = Color.White,
    primaryContainer = Color(0xFF2D2E78),
    onPrimaryContainer = Color(0xFFE3E5FB),
    secondary = Color(0xFF8B92A1),
    onSecondary = Color(0xFF111318),
    secondaryContainer = Color(0xFF222428),
    onSecondaryContainer = Color(0xFFE6E8EC),
    tertiary = Color(0xFFA78BFA),
    onTertiary = Color(0xFF1F0E47),
    tertiaryContainer = Color(0xFF3B2A75),
    onTertiaryContainer = Color(0xFFEDE9FE),
    error = Color(0xFFFF6369),
    onError = Color(0xFF460000),
    errorContainer = Color(0xFF8E1318),
    onErrorContainer = Color(0xFFFFDBDC),
    background = Color(0xFF08090A),
    onBackground = Color(0xFFEAEAF0),
    surface = Color(0xFF08090A),
    onSurface = Color(0xFFEAEAF0),
    surfaceVariant = Color(0xFF161719),
    onSurfaceVariant = Color(0xFF8B92A1),
    surfaceContainerLowest = Color(0xFF050506),
    surfaceContainerLow = Color(0xFF0F1011),
    surfaceContainer = Color(0xFF161719),
    surfaceContainerHigh = Color(0xFF1C1D20),
    surfaceContainerHighest = Color(0xFF222428),
    outline = Color(0xFF222428),
    outlineVariant = Color(0xFF161719),
    inverseSurface = Color(0xFFEAEAF0),
    inverseOnSurface = Color(0xFF161719),
    inversePrimary = Color(0xFF5E6AD2),
    // Linear's dark surfaces are inert — kill the M3 elevation overlay so cards don't bleed purple.
    surfaceTint = Color.Transparent,
)

private val LinearShapes = Shapes(
    extraSmall = RoundedCornerShape(4.dp),
    small = RoundedCornerShape(6.dp),
    medium = RoundedCornerShape(8.dp),
    large = RoundedCornerShape(12.dp),
    extraLarge = RoundedCornerShape(16.dp),
)

// --------------------------------------------------------------------------------------------
// Stripe — purple-violet primary, lavender backgrounds, Inter
// --------------------------------------------------------------------------------------------

private val StripeLight = lightColorScheme(
    primary = Color(0xFF635BFF),
    onPrimary = Color.White,
    primaryContainer = Color(0xFFE0DDFF),
    onPrimaryContainer = Color(0xFF2F2A8A),
    secondary = Color(0xFF00D4FF),
    onSecondary = Color(0xFF002A33),
    secondaryContainer = Color(0xFFCDF7FF),
    onSecondaryContainer = Color(0xFF005566),
    tertiary = Color(0xFFFF5996),
    onTertiary = Color.White,
    tertiaryContainer = Color(0xFFFFD9E5),
    onTertiaryContainer = Color(0xFF7A0E3A),
    error = Color(0xFFDF1B41),
    onError = Color.White,
    errorContainer = Color(0xFFFFD9DE),
    onErrorContainer = Color(0xFF7A0E1F),
    background = Color(0xFFF6F9FC),
    // #0A2540 is Stripe's "ink" — deep navy that reads more brand-true than generic dark grey.
    onBackground = Color(0xFF0A2540),
    surface = Color(0xFFFFFFFF),
    onSurface = Color(0xFF0A2540),
    surfaceVariant = Color(0xFFEFF2F6),
    onSurfaceVariant = Color(0xFF425466),
    surfaceContainerLowest = Color(0xFFFFFFFF),
    surfaceContainerLow = Color(0xFFFBFCFE),
    surfaceContainer = Color(0xFFF0F4F9),
    surfaceContainerHigh = Color(0xFFE6ECF3),
    surfaceContainerHighest = Color(0xFFD8E0EA),
    outline = Color(0xFFE3E8EE),
    outlineVariant = Color(0xFFF0F3F7),
    inverseSurface = Color(0xFF0A2540),
    inverseOnSurface = Color(0xFFEFF2F6),
    inversePrimary = Color(0xFFA78BFA),
    surfaceTint = Color(0xFF635BFF),
)

private val StripeDark = darkColorScheme(
    primary = Color(0xFFA78BFA),
    onPrimary = Color(0xFF1A0F4A),
    primaryContainer = Color(0xFF3D2E9F),
    onPrimaryContainer = Color(0xFFE0DDFF),
    secondary = Color(0xFF4DD8FF),
    onSecondary = Color(0xFF002A33),
    secondaryContainer = Color(0xFF005566),
    onSecondaryContainer = Color(0xFFCDF7FF),
    tertiary = Color(0xFFFF8FB6),
    onTertiary = Color(0xFF4A0020),
    tertiaryContainer = Color(0xFF8E1D52),
    onTertiaryContainer = Color(0xFFFFD9E5),
    error = Color(0xFFFF6B85),
    onError = Color(0xFF4A0010),
    errorContainer = Color(0xFF8E1326),
    onErrorContainer = Color(0xFFFFD9DE),
    background = Color(0xFF0A0A1F),
    onBackground = Color(0xFFE6E8F0),
    surface = Color(0xFF12122E),
    onSurface = Color(0xFFE6E8F0),
    surfaceVariant = Color(0xFF1C1D3F),
    onSurfaceVariant = Color(0xFF9CA3B8),
    surfaceContainerLowest = Color(0xFF08081A),
    surfaceContainerLow = Color(0xFF0F0F26),
    surfaceContainer = Color(0xFF16163A),
    surfaceContainerHigh = Color(0xFF1E1E48),
    surfaceContainerHighest = Color(0xFF272760),
    outline = Color(0xFF2A2C52),
    outlineVariant = Color(0xFF1C1D3F),
    inverseSurface = Color(0xFFE6E8F0),
    inverseOnSurface = Color(0xFF12122E),
    inversePrimary = Color(0xFF635BFF),
    surfaceTint = Color(0xFFA78BFA),
)

private val StripeShapes = Shapes(
    extraSmall = RoundedCornerShape(6.dp),
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(14.dp),
    large = RoundedCornerShape(20.dp),
    extraLarge = RoundedCornerShape(28.dp),
)

// --------------------------------------------------------------------------------------------
// Registry
// --------------------------------------------------------------------------------------------

internal object Presets {
    private val cache = mutableMapOf<DesignPreset, PresetTokens>()

    fun forId(id: DesignPreset): PresetTokens = cache.getOrPut(id) {
        when (id) {
            DesignPreset.GooglePay -> PresetTokens(
                lightColors = GooglePayLight,
                darkColors = GooglePayDark,
                shapes = GooglePayShapes,
                // "Google Sans" is proprietary; "Roboto" is Google's open analogue and ships on
                // Google Fonts so the GoogleFont provider can fetch it.
                typography = typographyFor(
                    family = gFontFamily("Roboto"),
                    displayWeight = FontWeight.Medium,
                    headlineWeight = FontWeight.Medium,
                    titleWeight = FontWeight.Medium,
                    displayTrackingEm = -0.01f,
                ),
            )
            DesignPreset.Duolingo -> PresetTokens(
                lightColors = DuolingoLight,
                darkColors = DuolingoDark,
                shapes = DuolingoShapes,
                typography = typographyFor(
                    family = gFontFamily("Nunito"),
                    displayWeight = FontWeight.ExtraBold,
                    headlineWeight = FontWeight.ExtraBold,
                    titleWeight = FontWeight.Bold,
                    bodyWeight = FontWeight.Medium,
                    labelWeight = FontWeight.ExtraBold,
                    headlineSizeScale = 1.05f,
                ),
            )
            DesignPreset.Linear -> PresetTokens(
                lightColors = LinearLight,
                darkColors = LinearDark,
                shapes = LinearShapes,
                // Linear's signature: FontWeight(510) sits between Medium and SemiBold; Inter is
                // served as a variable font so Compose can interpolate. Tight tracking + smaller
                // display sizes give the dense, technical feel of the real app.
                typography = typographyFor(
                    family = gFontFamily("Inter"),
                    displayWeight = FontWeight(510),
                    headlineWeight = FontWeight(510),
                    titleWeight = FontWeight.Medium,
                    letterSpacingScale = 0.5f,
                    displayTrackingEm = -0.022f,
                    headlineTrackingEm = -0.014f,
                    displaySizeScale = 0.78f,
                    headlineSizeScale = 0.88f,
                ),
            )
            DesignPreset.Stripe -> PresetTokens(
                lightColors = StripeLight,
                darkColors = StripeDark,
                shapes = StripeShapes,
                typography = typographyFor(
                    family = gFontFamily("Inter"),
                    displayWeight = FontWeight.Bold,
                    headlineWeight = FontWeight.SemiBold,
                    displayTrackingEm = -0.02f,
                    headlineTrackingEm = -0.01f,
                ),
            )
        }
    }
}
