package com.authservice.demo.android.ui.dashboard

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AdminPanelSettings
import androidx.compose.material.icons.outlined.Dashboard
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.ScreenSearchDesktop
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.authservice.demo.android.domain.UiState
import com.authservice.demo.android.ui.auth.vm.SessionActionsViewModel
import com.authservice.demo.android.ui.auth.vm.UiEvent
import com.authservice.demo.android.ui.components.SectionHeader
import com.authservice.demo.android.ui.components.ThemeSwitcherMenu
import com.authservice.demo.android.ui.components.rememberErrorSnackbar

@Composable
fun DashboardScreen(
    onOpenProfile: () -> Unit,
    onOpenSecurity: () -> Unit,
    onOpenPlayground: () -> Unit,
    onSignedOut: () -> Unit,
) {
    val vm: DashboardViewModel = hiltViewModel()
    val sessionActions: SessionActionsViewModel = hiltViewModel()
    val session by vm.session.collectAsState()
    val orgs by vm.orgs.collectAsStateWithLifecycle()
    val signOutState by sessionActions.signOutState.collectAsStateWithLifecycle()

    LaunchedEffect(signOutState) {
        if (signOutState is UiState.Success) onSignedOut()
    }

    val snackbar = rememberErrorSnackbar()
    LaunchedEffect(sessionActions) {
        sessionActions.events.collect { event ->
            when (event) {
                is UiEvent.ShowError -> snackbar.showSnackbar(event.message)
                is UiEvent.Info -> snackbar.showSnackbar(event.message)
            }
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Dashboard") },
                actions = { ThemeSwitcherMenu() },
            )
        },
        snackbarHost = { SnackbarHost(snackbar) },
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(16.dp)
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            SectionHeader(
                label = "Welcome back",
                title = session?.user?.name ?: session?.user?.email ?: "",
                description = session?.user?.email,
            )

            ElevatedCard(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Active session", style = MaterialTheme.typography.titleMedium)
                    Text(
                        "Authenticated as ${session?.user?.email}",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Text(
                        "Active org: ${session?.activeOrganizationId ?: "-"}",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }

            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                ActionTile(
                    icon = Icons.Outlined.Person,
                    title = "Profile",
                    description = "Edit your name",
                    onClick = onOpenProfile,
                    modifier = Modifier.weight(1f),
                )
                ActionTile(
                    icon = Icons.Outlined.AdminPanelSettings,
                    title = "Security",
                    description = "Sessions",
                    onClick = onOpenSecurity,
                    modifier = Modifier.weight(1f),
                )
            }
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                ActionTile(
                    icon = Icons.Outlined.ScreenSearchDesktop,
                    title = "Playground",
                    description = "Design system",
                    onClick = onOpenPlayground,
                    modifier = Modifier.weight(1f),
                )
                ActionTile(
                    icon = Icons.Outlined.Dashboard,
                    title = "Sign out",
                    description = "End this session",
                    onClick = { sessionActions.signOut() },
                    modifier = Modifier.weight(1f),
                )
            }

            Text(
                text = "Organizations",
                style = MaterialTheme.typography.titleMedium,
                modifier = Modifier.padding(top = 8.dp),
            )

            when (val s = orgs) {
                is UiState.Idle, is UiState.Loading -> CircularProgressIndicator()
                is UiState.Success -> {
                    if (s.data.isEmpty()) {
                        Text(
                            "You aren't a member of any organizations yet.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    } else {
                        LazyColumn(
                            verticalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            items(s.data, key = { it.id }) { org ->
                                Card(modifier = Modifier.fillMaxWidth()) {
                                    Column(modifier = Modifier.padding(16.dp)) {
                                        Text(org.name, style = MaterialTheme.typography.titleSmall)
                                        Text(
                                            org.slug ?: org.id,
                                            style = MaterialTheme.typography.bodySmall,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
                is UiState.Error -> {
                    Text(
                        "Couldn't load organizations: ${s.cause.message}",
                        color = MaterialTheme.colorScheme.error,
                    )
                    TextButton(onClick = vm::refresh) { Text("Retry") }
                }
            }
        }
    }
}

@Composable
private fun ActionTile(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    title: String,
    description: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Card(
        modifier = modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
        onClick = onClick,
    ) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Icon(icon, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
            Text(title, style = MaterialTheme.typography.titleSmall)
            Text(
                description,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}
