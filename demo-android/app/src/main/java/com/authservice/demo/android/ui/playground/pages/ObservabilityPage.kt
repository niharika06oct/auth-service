package com.authservice.demo.android.ui.playground.pages

import android.os.Bundle
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.authservice.demo.android.BuildConfig
import com.authservice.demo.android.observability.Analytics
import com.authservice.demo.android.observability.logExperimentConversion
import com.authservice.demo.android.observability.rememberExperiment
import com.authservice.demo.android.observability.rememberFlag
import com.authservice.demo.android.ui.components.SectionHeader
import com.authservice.demo.android.ui.playground.components.PlaygroundSection

@Composable
fun ObservabilityPage() {
    SectionHeader(
        label = "Observability",
        title = "Analytics + Remote Config + A/B",
        description = "Gated by BuildConfig.OBSERVABILITY_ENABLED — currently ${BuildConfig.OBSERVABILITY_ENABLED}.",
    )

    val context = LocalContext.current

    PlaygroundSection(title = "Analytics", description = "Manual events fire when observability is enabled.") {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = {
                Analytics.logEvent(context, "playground_event", Bundle().apply {
                    putString("source", "observability_page")
                })
            }) { Text("Log event") }
        }
    }

    PlaygroundSection(title = "Remote Config flag", description = "Demo flag: `playground_demo_enabled`.") {
        val enabled = rememberFlag(key = "playground_demo_enabled", default = true)
        AssistChip(onClick = {}, label = { Text("playground_demo_enabled = $enabled") })
    }

    PlaygroundSection(title = "A/B experiment", description = "Demo experiment: `login_layout_v2`.") {
        var lastConversion by remember { mutableStateOf<String?>(null) }
        val variant = rememberExperiment(
            id = "login_layout_v2",
            default = "control",
            variants = mapOf(
                "control" to {
                    Card(modifier = Modifier.fillMaxWidth()) {
                        Text(
                            "Control variant",
                            modifier = Modifier.padding(16.dp),
                            style = MaterialTheme.typography.titleMedium,
                        )
                    }
                },
                "v2" to {
                    Card(modifier = Modifier.fillMaxWidth()) {
                        Text(
                            "V2 variant — wider layout, bolder copy",
                            modifier = Modifier.padding(16.dp),
                            style = MaterialTheme.typography.titleMedium,
                        )
                    }
                },
            ),
        )
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text("Active variant: $variant", style = MaterialTheme.typography.bodyMedium)
            Button(onClick = {
                logExperimentConversion(context, "login_layout_v2", variant)
                lastConversion = variant
            }) { Text("Log conversion") }
            lastConversion?.let { Text("Logged conversion for: $it", style = MaterialTheme.typography.bodySmall) }
        }
    }
}
