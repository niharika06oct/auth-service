package com.authservice.demo.android.ui.nav

import kotlinx.serialization.Serializable

/**
 * Type-safe navigation destinations. Used directly with `NavController.navigate(...)` and
 * `composable<Type> { ... }` in the [AppNavHost].
 *
 * Adding a new screen?
 * 1. Add an `@Serializable` object/class here.
 * 2. Add a matching `composable<Type>` block in `AppNavHost.kt`.
 * 3. If protected, wrap the content in `AuthGuard { ... }`.
 */
sealed interface Destination {
    @Serializable data object Login : Destination
    @Serializable data object Dashboard : Destination
    @Serializable data object Profile : Destination
    @Serializable data object Security : Destination
    @Serializable data object Playground : Destination

    @Serializable data class PlaygroundPage(val slug: String) : Destination
}

/** Slugs for the playground sub-pages — used for both deep links and the inner NavHost. */
object PlaygroundSlugs {
    const val OVERVIEW = "overview"
    const val TYPOGRAPHY = "typography"
    const val COLORS = "colors"
    const val MOTION = "motion"
    const val COMPONENTS = "components"
    const val FORMS = "forms"
    const val FEEDBACK = "feedback"
    const val OVERLAYS = "overlays"
    const val DATA = "data"
    const val PATTERNS = "patterns"
    const val OBSERVABILITY = "observability"
}
