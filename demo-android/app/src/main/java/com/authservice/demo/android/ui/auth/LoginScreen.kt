package com.authservice.demo.android.ui.auth

import androidx.compose.animation.AnimatedContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AccountCircle
import androidx.compose.material.icons.outlined.Email
import androidx.compose.material.icons.outlined.Phone
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.authservice.demo.android.data.SessionRepository
import com.authservice.demo.android.motion.useMotion
import com.authservice.demo.android.ui.auth.vm.EmailPasswordViewModel
import com.authservice.demo.android.ui.auth.vm.GoogleSignInViewModel
import com.authservice.demo.android.ui.auth.vm.PhoneOtpViewModel
import com.authservice.demo.android.ui.auth.vm.UiEvent
import com.authservice.demo.android.ui.components.SectionHeader
import com.authservice.demo.android.ui.components.ThemeControls
import com.authservice.demo.android.ui.components.rememberErrorSnackbar
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject

/**
 * Auth hub. Three tabs (Email / Phone / Google), each backed by its own ViewModel. On any
 * successful authentication the SessionRepository emits a non-null session and we navigate via
 * [onAuthenticated].
 */
@Composable
fun LoginScreen(
    onAuthenticated: () -> Unit,
    onOpenPlayground: () -> Unit,
) {
    val emailVm: EmailPasswordViewModel = hiltViewModel()
    val phoneVm: PhoneOtpViewModel = hiltViewModel()
    val googleVm: GoogleSignInViewModel = hiltViewModel()
    val sessionVm: LoginSessionViewModel = hiltViewModel()

    val session by sessionVm.session.collectAsState()
    LaunchedEffect(session) {
        if (session != null) onAuthenticated()
    }

    val snackbarHostState = rememberErrorSnackbar()
    LaunchedEffect(emailVm) {
        emailVm.events.collect { event ->
            when (event) {
                is UiEvent.ShowError -> snackbarHostState.showSnackbar(event.message)
                is UiEvent.Info -> snackbarHostState.showSnackbar(event.message)
            }
        }
    }
    LaunchedEffect(phoneVm) {
        phoneVm.events.collect { event ->
            when (event) {
                is UiEvent.ShowError -> snackbarHostState.showSnackbar(event.message)
                is UiEvent.Info -> snackbarHostState.showSnackbar(event.message)
            }
        }
    }
    LaunchedEffect(googleVm) {
        googleVm.events.collect { event ->
            when (event) {
                is UiEvent.ShowError -> snackbarHostState.showSnackbar(event.message)
                is UiEvent.Info -> snackbarHostState.showSnackbar(event.message)
            }
        }
    }

    var activeTab by remember { mutableStateOf(LoginTab.Email) }
    val motion = useMotion()

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Auth Demo") },
                actions = { ThemeControls() },
            )
        },
        snackbarHost = { SnackbarHost(snackbarHostState) },
    ) { padding ->
        Box(
            modifier = Modifier
                .padding(padding)
                .fillMaxSize(),
            contentAlignment = Alignment.TopCenter,
        ) {
            Column(
                modifier = Modifier
                    .widthIn(max = 480.dp)
                    .padding(24.dp)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(16.dp),
            ) {
                SectionHeader(
                    label = "Auth Demo",
                    title = "Sign in",
                    description = "Choose how you want to authenticate.",
                )

                TabRow(selectedTabIndex = activeTab.ordinal) {
                    LoginTab.entries.forEachIndexed { _, tab ->
                        Tab(
                            selected = tab == activeTab,
                            onClick = { activeTab = tab },
                            text = { Text(tab.label) },
                            icon = { Icon(tab.icon, contentDescription = null) },
                        )
                    }
                }

                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                ) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        AnimatedContent(
                            targetState = activeTab,
                            transitionSpec = { motion.tabSwitch },
                            label = "login-tab",
                        ) { tab ->
                            when (tab) {
                                LoginTab.Email -> EmailPasswordForm(emailVm)
                                LoginTab.Phone -> PhoneOtpForm(phoneVm)
                                LoginTab.Google -> GoogleSignInButton(googleVm)
                            }
                        }
                    }
                }

                TextButton(onClick = onOpenPlayground, modifier = Modifier.fillMaxWidth()) {
                    Text("Open design system playground")
                }
            }
        }
    }
}

private enum class LoginTab(val label: String, val icon: androidx.compose.ui.graphics.vector.ImageVector) {
    Email("Email", Icons.Outlined.Email),
    Phone("Phone", Icons.Outlined.Phone),
    Google("Google", Icons.Outlined.AccountCircle),
}

@HiltViewModel
class LoginSessionViewModel @Inject constructor(
    sessionRepository: SessionRepository,
) : androidx.lifecycle.ViewModel() {
    val session = sessionRepository.session
}
