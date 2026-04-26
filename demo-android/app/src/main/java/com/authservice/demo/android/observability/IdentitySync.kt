package com.authservice.demo.android.observability

import android.content.Context
import com.authservice.demo.android.data.SessionRepository
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.launch

/**
 * Pipes [SessionRepository.session] into Analytics user-id + user-properties. Call once from
 * `MainActivity.onCreate` after `ObservabilityBootstrap.start`.
 */
class IdentitySync(
    private val context: Context,
    private val sessionRepository: SessionRepository,
) {
    fun start(scope: CoroutineScope) {
        scope.launch {
            sessionRepository.session.collectLatest { session ->
                if (session == null) {
                    Analytics.setUserId(context, null)
                    Analytics.setUserProperty(context, "is_authenticated", "false")
                    Analytics.setUserProperty(context, "has_phone", "false")
                } else {
                    Analytics.setUserId(context, session.user.id)
                    Analytics.setUserProperty(context, "is_authenticated", "true")
                    Analytics.setUserProperty(
                        context,
                        "has_phone",
                        if (session.user.phoneNumber != null) "true" else "false",
                    )
                    runCatching { FirebaseInit.remoteConfig(context)?.fetchAndActivate() }
                }
            }
        }
    }
}
