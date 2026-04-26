package com.authservice.demo.android.ui.auth.vm

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.authservice.demo.android.data.AuthRepository
import com.authservice.demo.android.data.SessionRepository
import com.authservice.demo.android.domain.Session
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
class PhoneOtpViewModel @Inject constructor(
    private val authRepository: AuthRepository,
    private val sessionRepository: SessionRepository,
) : ViewModel() {

    enum class Step { Phone, Code }

    private val _step = MutableStateFlow(Step.Phone)
    val step: StateFlow<Step> = _step.asStateFlow()

    private val _phone = MutableStateFlow<String?>(null)
    val phone: StateFlow<String?> = _phone.asStateFlow()

    private val _state = MutableStateFlow<UiState<Session>>(UiState.Idle)
    val state: StateFlow<UiState<Session>> = _state.asStateFlow()

    private val _events = Channel<UiEvent>(Channel.BUFFERED)
    val events = _events.receiveAsFlow()

    fun sendOtp(phoneE164: String) {
        if (_state.value is UiState.Loading) return
        viewModelScope.launch {
            _state.value = UiState.Loading
            runCatching { authRepository.phoneSendOtp(phoneE164) }
                .onSuccess {
                    _phone.value = phoneE164
                    _step.value = Step.Code
                    _state.value = UiState.Idle
                }
                .onFailure {
                    _state.value = UiState.Error(it)
                    _events.trySend(UiEvent.ShowError(it.message ?: "Couldn't send code."))
                }
        }
    }

    fun verifyOtp(code: String) {
        val current = _phone.value ?: return
        if (_state.value is UiState.Loading) return
        viewModelScope.launch {
            _state.value = UiState.Loading
            runCatching { authRepository.phoneVerify(current, code) }
                .onSuccess { session ->
                    sessionRepository.setSession(session)
                    _state.value = UiState.Success(session)
                }
                .onFailure {
                    _state.value = UiState.Error(it)
                    _events.trySend(UiEvent.ShowError(it.message ?: "Couldn't verify code."))
                }
        }
    }

    fun goBack() {
        _step.value = Step.Phone
        _state.value = UiState.Idle
    }
}
