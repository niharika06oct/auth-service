package com.authservice.demo.android.ui.auth

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AccountCircle
import androidx.compose.material.icons.outlined.OpenInBrowser
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.authservice.demo.android.ui.auth.vm.GoogleSignInViewModel

/**
 * Two-button Google Sign-In affordance: a primary Credential Manager button and a fallback
 * "Use browser" outlined button (Custom Tabs deep-link path). See [docs/auth.md] for the
 * decision matrix.
 */
@Composable
fun GoogleSignInButton(
    viewModel: GoogleSignInViewModel,
    modifier: Modifier = Modifier,
) {
    val state by viewModel.state.collectAsStateWithLifecycle()
    val context = LocalContext.current
    val activity = context.findActivity()

    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Button(
            onClick = { activity?.let(viewModel::signInWithCredentialManager) },
            modifier = Modifier.fillMaxWidth(),
            enabled = activity != null && state !is com.authservice.demo.android.domain.UiState.Loading,
        ) {
            if (state is com.authservice.demo.android.domain.UiState.Loading) {
                CircularProgressIndicator(strokeWidth = 2.dp, modifier = Modifier.size(20.dp))
            } else {
                Icon(Icons.Outlined.AccountCircle, contentDescription = null)
                Text("  Continue with Google")
            }
        }
        OutlinedButton(
            onClick = { viewModel.signInWithCustomTabs(context) },
            modifier = Modifier.fillMaxWidth(),
        ) {
            Icon(Icons.Outlined.OpenInBrowser, contentDescription = null)
            Text("  Use browser instead")
        }
        Text(
            text = "We'll try the Google account picker first, and fall back to opening a secure browser tab if needed.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

private fun android.content.Context.findActivity(): android.app.Activity? {
    var ctx = this
    while (ctx is android.content.ContextWrapper) {
        if (ctx is android.app.Activity) return ctx
        ctx = ctx.baseContext
    }
    return null
}
