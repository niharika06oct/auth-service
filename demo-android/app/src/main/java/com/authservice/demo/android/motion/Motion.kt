package com.authservice.demo.android.motion

import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalContext
import com.authservice.demo.android.data.PreferencesStore

/** CompositionLocal carrying the active [MotionPresets]. Default = standard. */
private val LocalMotion = compositionLocalOf { MotionPresetFactories.standard() }

/** Read the active presets. Equivalent to `useMotion()` in `demo-web`. */
@Composable
@ReadOnlyComposable
fun useMotion(): MotionPresets = LocalMotion.current

/**
 * Provides a [MotionPresets] derived from:
 *
 * 1. The persisted user preference (`PreferencesStore.motionPreset`).
 * 2. [ReducedMotion.shouldDisable] for accessibility — forces `none`.
 * 3. Default `standard`.
 */
@Composable
fun MotionProvider(
    preferencesStore: PreferencesStore?,
    content: @Composable () -> Unit,
) {
    val context = LocalContext.current
    val storedPreset = preferencesStore?.motionPreset?.collectAsState(initial = "standard")
    val reduceMotion = remember { ReducedMotion.shouldDisable(context) }

    val resolvedId: MotionPresetId = when {
        reduceMotion -> MotionPresetId.None
        storedPreset != null -> MotionPresetRegistry.fromKey(storedPreset.value)
        else -> MotionPresetId.Standard
    }
    val presets = remember(resolvedId) { MotionPresetRegistry.get(resolvedId) }

    CompositionLocalProvider(LocalMotion provides presets, content = content)
}
