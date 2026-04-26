package com.authservice.demo.android.ui.auth.vm

import android.app.Activity
import android.content.Context
import androidx.credentials.CredentialManager
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialException
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.authservice.demo.android.BuildConfig
import com.authservice.demo.android.data.AuthRepository
import com.authservice.demo.android.data.SessionRepository
import com.authservice.demo.android.domain.Session
import com.authservice.demo.android.domain.UiState
import com.authservice.demo.android.ui.auth.CustomTabsOAuthLauncher
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class GoogleSignInViewModel @Inject constructor(
    private val authRepository: AuthRepository,
    private val sessionRepository: SessionRepository,
) : ViewModel() {

    private val _state = MutableStateFlow<UiState<Session>>(UiState.Idle)
    val state: StateFlow<UiState<Session>> = _state.asStateFlow()

    private val _events = Channel<UiEvent>(Channel.BUFFERED)
    val events = _events.receiveAsFlow()

    /**
     * Primary path: Credential Manager. Requires `GOOGLE_WEB_CLIENT_ID` to be set. On any
     * recoverable failure (no credential available, backend ID-token endpoint missing, user
     * cancels) the caller can invoke [signInWithCustomTabs] as a fallback.
     */
    fun signInWithCredentialManager(activity: Activity) {
        if (BuildConfig.GOOGLE_WEB_CLIENT_ID.isBlank()) {
            _events.trySend(UiEvent.ShowError("Google client ID not configured. Use the browser fallback."))
            return
        }
        if (_state.value is UiState.Loading) return

        viewModelScope.launch {
            _state.value = UiState.Loading
            val outcome = runCatching {
                val manager = CredentialManager.create(activity)
                val request = GetCredentialRequest.Builder()
                    .addCredentialOption(
                        GetGoogleIdOption.Builder()
                            .setServerClientId(BuildConfig.GOOGLE_WEB_CLIENT_ID)
                            .setFilterByAuthorizedAccounts(false)
                            .setAutoSelectEnabled(false)
                            .build(),
                    ).build()
                manager.getCredential(activity, request)
            }
            outcome
                .onFailure { failure ->
                    if (failure is GetCredentialException) {
                        _state.value = UiState.Idle
                        _events.trySend(UiEvent.ShowError("Couldn't sign in: ${failure.type}"))
                    } else {
                        _state.value = UiState.Error(failure)
                        _events.trySend(UiEvent.ShowError(failure.message ?: "Sign-in failed."))
                    }
                }
                .onSuccess { response ->
                    val googleIdTokenCredential = try {
                        GoogleIdTokenCredential.createFrom(response.credential.data)
                    } catch (e: Exception) {
                        _state.value = UiState.Idle
                        _events.trySend(UiEvent.ShowError("Couldn't read Google credential."))
                        return@onSuccess
                    }
                    val raw = googleIdTokenCredential.idToken
                    runCatching { authRepository.signInWithGoogleIdToken(raw) }
                        .onSuccess { session ->
                            if (session == null) {
                                _state.value = UiState.Idle
                                _events.trySend(
                                    UiEvent.Info(
                                        "Backend doesn't support ID-token exchange yet. Use browser sign-in.",
                                    ),
                                )
                            } else {
                                sessionRepository.setSession(session)
                                _state.value = UiState.Success(session)
                            }
                        }
                        .onFailure {
                            _state.value = UiState.Error(it)
                            _events.trySend(UiEvent.ShowError(it.message ?: "Sign-in failed."))
                        }
                }
        }
    }

    /**
     * Fallback path: launch `/api/auth/sign-in/google` in a Custom Tabs intent and resume on the
     * deep-link callback. Requires the backend to redirect to `authdemo://oauth-callback?token=...`.
     */
    fun signInWithCustomTabs(context: Context) {
        if (_state.value is UiState.Loading) return
        viewModelScope.launch {
            _state.value = UiState.Loading
            val token = CustomTabsOAuthLauncher.launch(context)
            if (token == null) {
                _state.value = UiState.Idle
                _events.trySend(UiEvent.ShowError("Sign-in canceled."))
                return@launch
            }
            sessionRepository.refresh()
            // After refresh, SessionRepository.session emits the new session; treat that as
            // success for navigation.
            _state.value = UiState.Idle
            _events.trySend(UiEvent.Info("Signed in via browser."))
        }
    }
}
