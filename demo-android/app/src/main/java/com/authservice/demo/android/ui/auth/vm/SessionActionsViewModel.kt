package com.authservice.demo.android.ui.auth.vm

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.authservice.demo.android.data.AuthRepository
import com.authservice.demo.android.data.SessionRepository
import com.authservice.demo.android.domain.UiState
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class SessionActionsViewModel @Inject constructor(
    private val authRepository: AuthRepository,
    private val sessionRepository: SessionRepository,
) : ViewModel() {

    private val _signOutState = MutableStateFlow<UiState<Unit>>(UiState.Idle)
    val signOutState: StateFlow<UiState<Unit>> = _signOutState.asStateFlow()

    private val _events = Channel<UiEvent>(Channel.BUFFERED)
    val events = _events.receiveAsFlow()

    fun signOut() {
        if (_signOutState.value is UiState.Loading) return
        viewModelScope.launch {
            _signOutState.value = UiState.Loading
            runCatching { authRepository.signOut() }
            sessionRepository.setSession(null)
            _signOutState.value = UiState.Success(Unit)
        }
    }

    fun revokeOtherSessions() {
        viewModelScope.launch {
            runCatching { authRepository.revokeOtherSessions() }
                .onSuccess { _events.trySend(UiEvent.Info("Other sessions revoked.")) }
                .onFailure { _events.trySend(UiEvent.ShowError(it.message ?: "Couldn't revoke sessions.")) }
        }
    }
}
