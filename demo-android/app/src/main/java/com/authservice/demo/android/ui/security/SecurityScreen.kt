package com.authservice.demo.android.ui.security

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.ArrowBack
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.authservice.demo.android.domain.UiState
import com.authservice.demo.android.ui.auth.vm.SessionActionsViewModel
import com.authservice.demo.android.ui.auth.vm.UiEvent
import com.authservice.demo.android.ui.components.SectionHeader
import com.authservice.demo.android.ui.components.rememberErrorSnackbar

@Composable
fun SecurityScreen(onBack: () -> Unit) {
    val vm: SecurityViewModel = hiltViewModel()
    val sessionActions: SessionActionsViewModel = hiltViewModel()

    val state by vm.sessions.collectAsStateWithLifecycle()
    val snackbar = rememberErrorSnackbar()

    LaunchedEffect(sessionActions) {
        sessionActions.events.collect { event ->
            when (event) {
                is UiEvent.ShowError -> snackbar.showSnackbar(event.message)
                is UiEvent.Info -> {
                    snackbar.showSnackbar(event.message)
                    vm.refresh()
                }
            }
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Security") },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.Outlined.ArrowBack, contentDescription = "Back")
                    }
                },
            )
        },
        snackbarHost = { SnackbarHost(snackbar) },
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            SectionHeader(
                label = "Active sessions",
                title = "Where you're signed in",
                description = "Revoke any session you don't recognize.",
            )
            Button(
                onClick = { sessionActions.revokeOtherSessions() },
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Revoke other sessions")
            }

            when (val s = state) {
                is UiState.Idle, is UiState.Loading -> CircularProgressIndicator()
                is UiState.Success -> {
                    if (s.data.isEmpty()) {
                        Text(
                            "Only this device is currently signed in.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    } else {
                        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            items(s.data, key = { it.id }) { session ->
                                Card(
                                    modifier = Modifier.fillMaxWidth(),
                                    colors = CardDefaults.cardColors(
                                        containerColor = if (session.isCurrent) {
                                            MaterialTheme.colorScheme.surfaceVariant
                                        } else {
                                            MaterialTheme.colorScheme.surface
                                        },
                                    ),
                                ) {
                                    Column(modifier = Modifier.padding(16.dp)) {
                                        Text(
                                            text = session.userAgent ?: "Unknown device",
                                            style = MaterialTheme.typography.titleSmall,
                                        )
                                        Text(
                                            text = session.ipAddress ?: "—",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        )
                                        if (session.isCurrent) {
                                            Text(
                                                "This device",
                                                style = MaterialTheme.typography.labelSmall,
                                                color = MaterialTheme.colorScheme.primary,
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
                is UiState.Error -> {
                    Text(
                        "Couldn't load sessions: ${s.cause.message}",
                        color = MaterialTheme.colorScheme.error,
                    )
                    TextButton(onClick = vm::refresh) { Text("Retry") }
                }
            }
        }
    }
}
