package com.authservice.demo.android

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.lifecycle.lifecycleScope
import androidx.navigation.compose.rememberNavController
import com.authservice.demo.android.data.PreferencesStore
import com.authservice.demo.android.data.SessionRepository
import com.authservice.demo.android.motion.MotionProvider
import com.authservice.demo.android.observability.IdentitySync
import com.authservice.demo.android.observability.ObservabilityBootstrap
import com.authservice.demo.android.theme.DemoTheme
import com.authservice.demo.android.theme.LocalThemeController
import com.authservice.demo.android.theme.ThemeController
import com.authservice.demo.android.ui.auth.CustomTabsOAuthLauncher
import com.authservice.demo.android.ui.nav.AppNavHost
import dagger.hilt.android.AndroidEntryPoint
import javax.inject.Inject

/**
 * Single Activity. Renders the entire app via Compose; new screens add a destination to
 * [AppNavHost], not a new Activity.
 *
 * `onNewIntent` forwards OAuth callback URIs (`authdemo://oauth-callback?...`) to the
 * [CustomTabsOAuthLauncher] so the suspended sign-in flow can complete.
 */
@AndroidEntryPoint
class MainActivity : ComponentActivity() {

    @Inject lateinit var preferencesStore: PreferencesStore
    @Inject lateinit var sessionRepository: SessionRepository

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()

        // Wire identity-sync once the application lifecycle starts.
        IdentitySync(applicationContext, sessionRepository).start(lifecycleScope)

        setContent {
            val themeController: ThemeController = androidx.hilt.navigation.compose.hiltViewModel()
            val themeMode by themeController.mode.collectAsState()
            val designPreset by themeController.preset.collectAsState()
            val navController = rememberNavController()

            // Bootstrap observability once the NavController exists.
            androidx.compose.runtime.LaunchedEffect(navController) {
                ObservabilityBootstrap.start(applicationContext, navController)
            }

            androidx.compose.runtime.CompositionLocalProvider(
                LocalThemeController provides themeController,
            ) {
                DemoTheme(
                    themeMode = themeMode,
                    designPreset = designPreset,
                    themeController = themeController,
                ) {
                    MotionProvider(preferencesStore = preferencesStore) {
                        AppNavHost(navController = navController)
                    }
                }
            }
        }

        intent?.let(::handleIncomingIntent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handleIncomingIntent(intent)
    }

    private fun handleIncomingIntent(intent: Intent) {
        val data: Uri = intent.data ?: return
        if (data.scheme == OAUTH_SCHEME && data.host == OAUTH_HOST) {
            data.getQueryParameter("token")?.takeIf { it.isNotBlank() }?.let { token ->
                CustomTabsOAuthLauncher.persistTokenFromCallback(applicationContext, token)
            }
            CustomTabsOAuthLauncher.handleCallback(data)
        }
    }

    private companion object {
        const val OAUTH_SCHEME = "authdemo"
        const val OAUTH_HOST = "oauth-callback"
    }
}
