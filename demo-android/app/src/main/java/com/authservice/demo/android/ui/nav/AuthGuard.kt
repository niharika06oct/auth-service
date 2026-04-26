package com.authservice.demo.android.ui.nav

import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.ViewModel
import androidx.navigation.NavController
import com.authservice.demo.android.data.SessionRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject

/**
 * Wraps a Composable that requires an authenticated session. While the session check is in
 * flight, renders a centered spinner; once resolved, either renders [content] or redirects to
 * [Destination.Login] via [navController].
 */
@Composable
fun AuthGuard(
    navController: NavController,
    content: @Composable () -> Unit,
) {
    val vm: AuthGuardViewModel = hiltViewModel()
    val isReady by vm.isReady.collectAsState()
    val session by vm.session.collectAsState()

    LaunchedEffect(isReady, session) {
        if (isReady && session == null) {
            navController.navigate(Destination.Login) {
                popUpTo(0) { inclusive = true }
            }
        }
    }

    when {
        !isReady -> Surface(modifier = Modifier.fillMaxSize()) {
            Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator()
            }
        }
        session != null -> content()
    }
}

@HiltViewModel
class AuthGuardViewModel @Inject constructor(
    sessionRepository: SessionRepository,
) : ViewModel() {
    val session = sessionRepository.session
    val isReady = sessionRepository.isReady
}
