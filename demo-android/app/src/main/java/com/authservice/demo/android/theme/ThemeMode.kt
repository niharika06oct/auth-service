package com.authservice.demo.android.theme

/**
 * The three modes the user can pick. `System` follows the OS dark-mode setting; `Light` and
 * `Dark` force the choice. Persisted via [com.authservice.demo.android.data.PreferencesStore].
 */
enum class ThemeMode(val label: String) {
    System("System"),
    Light("Light"),
    Dark("Dark"),
}
