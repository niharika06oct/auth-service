package com.authservice.demo.android.ui.auth

import android.content.Context
import android.net.Uri
import androidx.browser.customtabs.CustomTabsIntent
import com.authservice.demo.android.BuildConfig
import com.authservice.demo.android.data.TokenStore
import dagger.hilt.EntryPoint
import dagger.hilt.InstallIn
import dagger.hilt.android.EntryPointAccessors
import dagger.hilt.components.SingletonComponent
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlin.coroutines.Continuation
import kotlin.coroutines.resume

/**
 * Launches the Google OAuth flow via Custom Tabs and resumes when the
 * `authdemo://oauth-callback?token=...` deep link arrives at
 * [com.authservice.demo.android.MainActivity].
 *
 * Concurrency: only one outstanding launch at a time. New calls cancel any pending continuation.
 */
object CustomTabsOAuthLauncher {

    @Volatile private var pending: Continuation<String?>? = null

    suspend fun launch(context: Context): String? = suspendCancellableCoroutine { cont ->
        pending?.resume(null)
        pending = cont

        val authUrl = Uri.parse(BuildConfig.AUTH_BASE_URL.trimEnd('/') + "/api/auth/sign-in/google")
            .buildUpon()
            .appendQueryParameter("callbackURL", CALLBACK_URL)
            .build()

        runCatching {
            CustomTabsIntent.Builder().build().launchUrl(context, authUrl)
        }.onFailure {
            pending = null
            cont.resume(null)
        }

        cont.invokeOnCancellation { pending = null }
    }

    /** Invoked by `MainActivity.onNewIntent` when the OAuth deep link fires. */
    fun handleCallback(uri: Uri) {
        val token = uri.getQueryParameter("token")?.takeIf { it.isNotBlank() }
        pending?.resume(token)
        pending = null
    }

    /**
     * Persist [token] when the Activity receives a Custom Tabs callback. Call this from the
     * Activity (which has Hilt injection) before invoking [handleCallback].
     */
    fun persistTokenFromCallback(context: Context, token: String) {
        val tokenStore = EntryPointAccessors
            .fromApplication(context.applicationContext, TokenStoreEntryPoint::class.java)
            .tokenStore()
        tokenStore.saveToken(token)
    }

    @EntryPoint
    @InstallIn(SingletonComponent::class)
    interface TokenStoreEntryPoint {
        fun tokenStore(): TokenStore
    }

    private const val CALLBACK_URL: String = "authdemo://oauth-callback"
}
