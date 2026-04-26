package com.authservice.demo.android.observability

import android.content.Context
import com.authservice.demo.android.BuildConfig
import com.google.firebase.FirebaseApp
import com.google.firebase.analytics.FirebaseAnalytics
import com.google.firebase.remoteconfig.FirebaseRemoteConfig
import com.google.firebase.remoteconfig.remoteConfigSettings

/**
 * Lazy Firebase initializers gated by [BuildConfig.OBSERVABILITY_ENABLED]. When disabled, every
 * accessor returns `null` and downstream call sites short-circuit.
 *
 * No-op without `google-services.json` because [FirebaseApp.initializeApp] returns null in that
 * case — guard accordingly.
 */
object FirebaseInit {

    @Volatile private var inited: Boolean = false

    fun ensureInitialized(context: Context): Boolean {
        if (!BuildConfig.OBSERVABILITY_ENABLED) return false
        if (inited) return true
        synchronized(this) {
            if (inited) return true
            // Returns null when google-services.json isn't present.
            val app = FirebaseApp.initializeApp(context.applicationContext)
            inited = app != null
            if (inited) {
                runCatching {
                    FirebaseRemoteConfig.getInstance().setConfigSettingsAsync(
                        remoteConfigSettings { minimumFetchIntervalInSeconds = REMOTE_CONFIG_FETCH_INTERVAL_S }
                    )
                }
            }
        }
        return inited
    }

    fun analytics(context: Context): FirebaseAnalytics? =
        if (ensureInitialized(context)) FirebaseAnalytics.getInstance(context) else null

    fun remoteConfig(context: Context): FirebaseRemoteConfig? =
        if (ensureInitialized(context)) FirebaseRemoteConfig.getInstance() else null

    private const val REMOTE_CONFIG_FETCH_INTERVAL_S: Long = 60 * 60 // 1 hour in production
}
