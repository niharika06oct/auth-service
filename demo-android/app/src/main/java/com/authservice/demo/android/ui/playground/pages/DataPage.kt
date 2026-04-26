package com.authservice.demo.android.ui.playground.pages

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.ExpandLess
import androidx.compose.material.icons.outlined.ExpandMore
import androidx.compose.material3.Card
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.authservice.demo.android.ui.components.SectionHeader
import com.authservice.demo.android.ui.playground.components.PlaygroundSection

@Composable
fun DataPage() {
    SectionHeader(label = "Components", title = "Data", description = "Lists, accordions, simple tables.")

    PlaygroundSection(title = "ListItem") {
        Column {
            repeat(3) { idx ->
                ListItem(
                    headlineContent = { Text("Headline ${idx + 1}") },
                    supportingContent = { Text("Supporting text") },
                    overlineContent = { Text("Overline") },
                )
                HorizontalDivider()
            }
        }
    }

    PlaygroundSection(title = "Expandable card (Accordion)") {
        var expanded by remember { mutableStateOf(false) }
        Card(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(12.dp)) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("How does motion work?", style = MaterialTheme.typography.titleSmall)
                    IconButton(onClick = { expanded = !expanded }) {
                        Icon(
                            if (expanded) Icons.Outlined.ExpandLess else Icons.Outlined.ExpandMore,
                            contentDescription = null,
                        )
                    }
                }
                AnimatedVisibility(visible = expanded) {
                    Text(
                        "Motion presets are exposed via useMotion(). See docs/motion.md.",
                        modifier = Modifier.padding(top = 8.dp),
                        style = MaterialTheme.typography.bodyMedium,
                    )
                }
            }
        }
    }

    PlaygroundSection(title = "Tabular list") {
        val rows = listOf(
            "User" to "Sessions",
            "alex@example.com" to "2",
            "rita@example.com" to "1",
            "ahmed@example.com" to "3",
        )
        Column {
            rows.forEachIndexed { i, (a, b) ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 8.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text(
                        a,
                        style = if (i == 0) MaterialTheme.typography.labelMedium else MaterialTheme.typography.bodyMedium,
                    )
                    Text(
                        b,
                        style = if (i == 0) MaterialTheme.typography.labelMedium else MaterialTheme.typography.bodyMedium,
                    )
                }
                if (i == 0) HorizontalDivider()
            }
        }
    }
}
