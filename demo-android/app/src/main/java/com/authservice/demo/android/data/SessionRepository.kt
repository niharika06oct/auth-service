package com.authservice.demo.android.data

import com.authservice.demo.android.domain.Session
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import javax.inject.Inject
import javax.inject.Singleton

/**
 * The single source of truth for the current [Session]. Everything that depends on
 * "are we logged in?" reads from [session]; anything that mutates auth state ends in a call to
 * [refresh].
 *
 * This is the Android analogue of TanStack Query's `useSession()` reactive hook plus a
 * `queryClient.invalidateQueries({ queryKey: ['auth', 'session'] })` invalidation primitive.
 */
@Singleton
class SessionRepository @Inject constructor(
    private val authRepository: AuthRepository,
    private val tokenStore: TokenStore,
) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private val _session = MutableStateFlow<Session?>(null)
    private val _isReady = MutableStateFlow(false)

    val session: StateFlow<Session?> = _session.asStateFlow()
    val isReady: StateFlow<Boolean> = _isReady.asStateFlow()

    init {
        refresh()
    }

    fun refresh() {
        scope.launch {
            val current = runCatching { authRepository.getSession() }.getOrNull()
            _session.value = current
            _isReady.value = true
            if (current == null) tokenStore.clear()
        }
    }

    fun setSession(session: Session?) {
        _session.value = session
        _isReady.value = true
    }
}
