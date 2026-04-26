package com.authservice.demo.android.observability

import android.content.Context
import android.os.Bundle

/**
 * Thin wrapper around [com.google.firebase.analytics.FirebaseAnalytics]. Calls become no-ops when
 * observability is disabled or `google-services.json` is missing.
 */
object Analytics {
    fun logEvent(context: Context, name: String, params: Bundle? = null) {
        FirebaseInit.analytics(context)?.logEvent(name, params)
    }

    fun setUserId(context: Context, userId: String?) {
        FirebaseInit.analytics(context)?.setUserId(userId)
    }

    fun setUserProperty(context: Context, key: String, value: String?) {
        FirebaseInit.analytics(context)?.setUserProperty(key, value)
    }
}
