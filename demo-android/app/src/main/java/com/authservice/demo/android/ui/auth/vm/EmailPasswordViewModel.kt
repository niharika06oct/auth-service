package com.authservice.demo.android.ui.auth.vm

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.authservice.demo.android.data.AuthRepository
import com.authservice.demo.android.data.SessionRepository
import com.authservice.demo.android.domain.Session
import com.authservice.demo.android.domain.UiState
import com.authservice.demo.android.network.AuthError
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class EmailPasswordViewModel @Inject constructor(
    private val authRepository: AuthRepository,
    private val sessionRepository: SessionRepository,
) : ViewModel() {

    enum class Mode { SignIn, SignUp, Forgot }

    private val _state = MutableStateFlow<UiState<EmailPasswordSuccess>>(UiState.Idle)
    val state: StateFlow<UiState<EmailPasswordSuccess>> = _state.asStateFlow()

    private val _events = Channel<UiEvent>(Channel.BUFFERED)
    val events = _events.receiveAsFlow()

    private val _mode = MutableStateFlow(Mode.SignIn)
    val mode: StateFlow<Mode> = _mode.asStateFlow()

    fun setMode(mode: Mode) {
        _mode.value = mode
        _state.value = UiState.Idle
    }

    fun signIn(email: String, password: String) {
        if (_state.value is UiState.Loading) return
        viewModelScope.launch {
            _state.value = UiState.Loading
            runCatching { authRepository.signInEmail(email, password) }
                .onSuccess { onSession(it) }
                .onFailure { onFailure(it) }
        }
    }

    fun signUp(email: String, password: String, name: String) {
        if (_state.value is UiState.Loading) return
        viewModelScope.launch {
            _state.value = UiState.Loading
            runCatching { authRepository.signUpEmail(email, password, name) }
                .onSuccess { onSession(it) }
                .onFailure { onFailure(it) }
        }
    }

    fun forgetPassword(email: String) {
        if (_state.value is UiState.Loading) return
        viewModelScope.launch {
            _state.value = UiState.Loading
            runCatching { authRepository.forgetPassword(email) }
                .onSuccess {
                    _state.value = UiState.Success(EmailPasswordSuccess.PasswordResetSent)
                    _events.trySend(UiEvent.Info("Reset link sent. Check your email."))
                }
                .onFailure { onFailure(it) }
        }
    }

    fun resendVerification() {
        viewModelScope.launch {
            runCatching { authRepository.sendVerificationEmail() }
                .onSuccess { _events.trySend(UiEvent.Info("Verification email sent.")) }
                .onFailure { onFailure(it) }
        }
    }

    private fun onSession(session: Session) {
        sessionRepository.setSession(session)
        _state.value = UiState.Success(EmailPasswordSuccess.Authenticated(session))
    }

    private fun onFailure(throwable: Throwable) {
        _state.value = UiState.Error(throwable)
        when (throwable) {
            is AuthError.Action -> when (throwable.code) {
                AuthError.Action.EMAIL_NOT_VERIFIED -> {
                    _state.value = UiState.Success(EmailPasswordSuccess.NeedsEmailVerification)
                }
                else -> _events.trySend(UiEvent.ShowError(throwable.message))
            }
            else -> _events.trySend(UiEvent.ShowError(throwable.message ?: "Something went wrong."))
        }
    }
}

sealed interface EmailPasswordSuccess {
    data class Authenticated(val session: Session) : EmailPasswordSuccess
    data object NeedsEmailVerification : EmailPasswordSuccess
    data object PasswordResetSent : EmailPasswordSuccess
}

sealed interface UiEvent {
    data class ShowError(val message: String) : UiEvent
    data class Info(val message: String) : UiEvent
}
