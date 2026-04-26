package com.authservice.demo.android.ui.components

import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier

/** Convenience wrapper that hands callers a stable [SnackbarHostState] alongside its host. */
@Composable
fun rememberErrorSnackbar(): SnackbarHostState = remember { SnackbarHostState() }

@Composable
fun ErrorSnackbarHost(state: SnackbarHostState, modifier: Modifier = Modifier) {
    SnackbarHost(hostState = state, modifier = modifier)
}
