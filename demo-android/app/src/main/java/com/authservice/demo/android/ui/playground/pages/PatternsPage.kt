package com.authservice.demo.android.ui.playground.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.authservice.demo.android.ui.components.SectionHeader
import com.authservice.demo.android.ui.playground.components.PlaygroundSection

@Composable
fun PatternsPage() {
    SectionHeader(label = "Patterns", title = "Patterns", description = "Composed examples ready to lift.")

    PlaygroundSection(title = "Hero", description = "Big headline + supporting text + CTA.") {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(
                "Sign up. Sign in. Stay signed in.",
                style = MaterialTheme.typography.headlineSmall,
            )
            Text(
                "A demo of every flow our auth service exposes — built for the mobile shape.",
                style = MaterialTheme.typography.bodyLarge,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }

    PlaygroundSection(title = "KPI grid") {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Kpi("Active sessions", "12", Modifier.weight(1f))
            Kpi("Sign-ups today", "47", Modifier.weight(1f))
            Kpi("OTP success", "98%", Modifier.weight(1f))
        }
    }

    PlaygroundSection(title = "Activity feed") {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            listOf(
                "Sign-in" to "alex@example.com · 2m ago",
                "OTP verified" to "+91 90000 12345 · 5m ago",
                "Org switch" to "Acme → Globex · 12m ago",
                "Sign-out" to "rita@example.com · 1h ago",
            ).forEach { (title, body) ->
                Card(modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Text(title, style = MaterialTheme.typography.titleSmall)
                        Text(
                            body,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun Kpi(label: String, value: String, modifier: Modifier = Modifier) {
    Card(
        modifier = modifier,
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
    ) {
        Column(modifier = Modifier.padding(12.dp)) {
            Text(
                label.uppercase(),
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Text(value, style = MaterialTheme.typography.headlineMedium)
        }
    }
}
