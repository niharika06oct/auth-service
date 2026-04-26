package com.authservice.demo.android.motion

/**
 * Named registry of [MotionPresets]. Mirrors `demo-web/src/lib/motion-presets.ts`'s `standard /
 * subtle / playful / none` set.
 */
enum class MotionPresetId(val displayName: String) {
    Standard("Standard"),
    Subtle("Subtle"),
    Playful("Playful"),
    None("None"),
}

object MotionPresetRegistry {
    fun get(id: MotionPresetId): MotionPresets = when (id) {
        MotionPresetId.Standard -> MotionPresetFactories.standard()
        MotionPresetId.Subtle -> MotionPresetFactories.subtle()
        MotionPresetId.Playful -> MotionPresetFactories.playful()
        MotionPresetId.None -> MotionPresetFactories.none()
    }

    fun fromKey(key: String?): MotionPresetId =
        MotionPresetId.entries.firstOrNull { it.name.equals(key, ignoreCase = true) }
            ?: MotionPresetId.Standard
}
