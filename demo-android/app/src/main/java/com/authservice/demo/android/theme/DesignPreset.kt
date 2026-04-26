package com.authservice.demo.android.theme

/**
 * Brand-flavored design presets the user can switch between at runtime. Each value points to a
 * full bundle of Material 3 tokens (colors, shapes, typography) defined in [Presets].
 *
 * Persisted by name through [com.authservice.demo.android.data.PreferencesStore].
 */
enum class DesignPreset(val label: String) {
    GooglePay("Google Pay"),
    Duolingo("Duolingo"),
    Linear("Linear"),
    Stripe("Stripe"),
}
