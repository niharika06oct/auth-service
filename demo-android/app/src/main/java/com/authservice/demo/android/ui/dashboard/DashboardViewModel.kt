package com.authservice.demo.android.ui.dashboard

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.authservice.demo.android.data.AuthRepository
import com.authservice.demo.android.data.SessionRepository
import com.authservice.demo.android.domain.Organization
import com.authservice.demo.android.domain.UiState
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class DashboardViewModel @Inject constructor(
    private val authRepository: AuthRepository,
    sessionRepository: SessionRepository,
) : ViewModel() {

    val session = sessionRepository.session

    private val _orgs = MutableStateFlow<UiState<List<Organization>>>(UiState.Idle)
    val orgs: StateFlow<UiState<List<Organization>>> = _orgs.asStateFlow()

    init {
        refresh()
    }

    fun refresh() {
        viewModelScope.launch {
            _orgs.value = UiState.Loading
            runCatching { authRepository.listOrganizations() }
                .onSuccess { _orgs.value = UiState.Success(it) }
                .onFailure { _orgs.value = UiState.Error(it) }
        }
    }
}
