package com.authservice.demo.android.observability

import android.content.Context
import android.os.Bundle
import androidx.navigation.NavController

/**
 * One-shot wiring called from `MainActivity.onCreate`. Initializes Firebase (lazy first call),
 * subscribes a `screen_view` listener to the [NavController], and kicks off Remote Config.
 *
 * No-ops when [com.authservice.demo.android.BuildConfig.OBSERVABILITY_ENABLED] is false.
 */
object ObservabilityBootstrap {
    fun start(context: Context, navController: NavController) {
        if (!FirebaseInit.ensureInitialized(context)) return

        navController.addOnDestinationChangedListener { _, destination, args ->
            val params = Bundle().apply {
                putString("screen_name", destination.route ?: destination.id.toString())
                args?.keySet()?.forEach { key -> putString("arg_$key", args.getString(key)) }
            }
            Analytics.logEvent(context, "screen_view", params)
        }

        runCatching { FirebaseInit.remoteConfig(context)?.fetchAndActivate() }
    }
}
