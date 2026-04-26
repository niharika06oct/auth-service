package com.authservice.demo.android.domain

/**
 * Lifecycle states for any async unit of work.
 *
 * Mirrors TanStack Query's `status` (`idle | pending | success | error`). ViewModels expose
 * `StateFlow<UiState<T>>`; Composables `collectAsStateWithLifecycle()` and branch with `when`.
 *
 * See [docs/networking.md](../../../../../../../../docs/networking.md).
 */
sealed interface UiState<out T> {
    data object Idle : UiState<Nothing>
    data object Loading : UiState<Nothing>
    data class Success<T>(val data: T) : UiState<T>
    data class Error(val cause: Throwable) : UiState<Nothing>
}

inline fun <T> UiState<T>.onSuccess(block: (T) -> Unit): UiState<T> = also {
    if (it is UiState.Success) block(it.data)
}

inline fun <T> UiState<T>.onError(block: (Throwable) -> Unit): UiState<T> = also {
    if (it is UiState.Error) block(it.cause)
}
