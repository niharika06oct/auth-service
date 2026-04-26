package com.authservice.demo.android.ui.nav

import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import com.authservice.demo.android.data.SessionRepository
import com.authservice.demo.android.motion.useMotion
import com.authservice.demo.android.ui.auth.LoginScreen
import com.authservice.demo.android.ui.dashboard.DashboardScreen
import com.authservice.demo.android.ui.playground.PlaygroundScaffold
import com.authservice.demo.android.ui.profile.ProfileScreen
import com.authservice.demo.android.ui.security.SecurityScreen
import dagger.hilt.android.lifecycle.HiltViewModel
import javax.inject.Inject

/**
 * Type-safe Navigation Compose graph. Each `composable<Destination.X>` block wires a screen.
 * Animations come from `useMotion()` — never inline `tween/spring` in transition specs (see
 * [docs/motion.md](../../../../../../../../docs/motion.md)).
 */
@Composable
fun AppNavHost(navController: NavHostController) {
    val motion = useMotion()
    val startVm: AppNavStartViewModel = hiltViewModel()
    val session by startVm.session.collectAsState()
    val isReady by startVm.isReady.collectAsState()

    val startDestination: Any = when {
        !isReady -> Destination.Login
        session == null -> Destination.Login
        else -> Destination.Dashboard
    }

    NavHost(
        navController = navController,
        startDestination = startDestination,
        enterTransition = { motion.pageEnter.enter },
        exitTransition = { motion.pageEnter.exit },
        popEnterTransition = { motion.pageEnter.enter },
        popExitTransition = { motion.pageEnter.exit },
    ) {
        composable<Destination.Login> {
            LoginScreen(
                onAuthenticated = {
                    navController.navigate(Destination.Dashboard) {
                        popUpTo(0) { inclusive = true }
                    }
                },
                onOpenPlayground = { navController.navigate(Destination.Playground) },
            )
        }

        composable<Destination.Dashboard> {
            AuthGuard(navController) {
                DashboardScreen(
                    onOpenProfile = { navController.navigate(Destination.Profile) },
                    onOpenSecurity = { navController.navigate(Destination.Security) },
                    onOpenPlayground = { navController.navigate(Destination.Playground) },
                    onSignedOut = {
                        navController.navigate(Destination.Login) { popUpTo(0) { inclusive = true } }
                    },
                )
            }
        }

        composable<Destination.Profile> {
            AuthGuard(navController) {
                ProfileScreen(
                    onBack = { navController.popBackStack() },
                    onSignedOut = {
                        navController.navigate(Destination.Login) { popUpTo(0) { inclusive = true } }
                    },
                )
            }
        }

        composable<Destination.Security> {
            AuthGuard(navController) {
                SecurityScreen(onBack = { navController.popBackStack() })
            }
        }

        composable<Destination.Playground> {
            PlaygroundScaffold(onBack = { navController.popBackStack() })
        }
    }
}

@HiltViewModel
class AppNavStartViewModel @Inject constructor(
    sessionRepository: SessionRepository,
) : androidx.lifecycle.ViewModel() {
    val session = sessionRepository.session
    val isReady = sessionRepository.isReady
}
