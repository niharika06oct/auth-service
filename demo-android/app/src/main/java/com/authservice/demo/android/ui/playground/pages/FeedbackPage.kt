package com.authservice.demo.android.ui.playground.pages

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Info
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Snackbar
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.authservice.demo.android.ui.components.SectionHeader
import com.authservice.demo.android.ui.components.rememberErrorSnackbar
import com.authservice.demo.android.ui.playground.components.PlaygroundSection
import kotlinx.coroutines.launch

@Composable
fun FeedbackPage() {
    SectionHeader(label = "Components", title = "Feedback", description = "Snackbars, banners, progress.")

    val snackbar = rememberErrorSnackbar()
    val scope = rememberCoroutineScope()

    PlaygroundSection(title = "Banner alerts") {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(MaterialTheme.colorScheme.errorContainer, RoundedCornerShape(12.dp))
                .padding(12.dp),
        ) {
            Icon(Icons.Outlined.Info, contentDescription = null, tint = MaterialTheme.colorScheme.onErrorContainer)
            Text(
                "  Heads up — something needs your attention.",
                color = MaterialTheme.colorScheme.onErrorContainer,
                style = MaterialTheme.typography.bodyMedium,
            )
        }
    }

    PlaygroundSection(title = "Progress") {
        CircularProgressIndicator()
        LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
    }

    PlaygroundSection(title = "Skeletons") {
        Column {
            repeat(3) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(16.dp)
                        .padding(vertical = 4.dp)
                        .background(MaterialTheme.colorScheme.surfaceVariant, RoundedCornerShape(8.dp)),
                )
            }
        }
    }

    PlaygroundSection(title = "Snackbar") {
        Button(onClick = { scope.launch { snackbar.showSnackbar("Hello from a Snackbar") } }) {
            Text("Show snackbar")
        }
        SnackbarHost(snackbar) { data -> Snackbar(snackbarData = data) }
    }
}
