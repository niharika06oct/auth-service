package com.authservice.demo.android.motion

import android.content.Context
import android.provider.Settings

/**
 * Detects whether the OS user prefers reduced motion. We check the global animator scale,
 * which is what most accessibility tools toggle. When this returns true, [MotionProvider]
 * forces the [MotionPresetId.None] preset.
 */
object ReducedMotion {
    fun shouldDisable(context: Context): Boolean = runCatching {
        Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE) == 0f
    }.getOrDefault(false)
}
