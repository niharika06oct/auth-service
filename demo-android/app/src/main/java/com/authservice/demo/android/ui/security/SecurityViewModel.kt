package com.authservice.demo.android.ui.security

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.authservice.demo.android.data.AuthRepository
import com.authservice.demo.android.domain.ActiveSession
import com.authservice.demo.android.domain.UiState
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class SecurityViewModel @Inject constructor(
    private val authRepository: AuthRepository,
) : ViewModel() {

    private val _sessions = MutableStateFlow<UiState<List<ActiveSession>>>(UiState.Idle)
    val sessions: StateFlow<UiState<List<ActiveSession>>> = _sessions.asStateFlow()

    init { refresh() }

    fun refresh() {
        viewModelScope.launch {
            _sessions.value = UiState.Loading
            runCatching { authRepository.listSessions() }
                .onSuccess { _sessions.value = UiState.Success(it) }
                .onFailure { _sessions.value = UiState.Error(it) }
        }
    }
}
