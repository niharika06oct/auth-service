package com.authservice.demo.android.ui.playground.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import com.authservice.demo.android.ui.components.SectionHeader
import com.authservice.demo.android.ui.playground.components.PlaygroundSection

@Composable
fun TypographyPage() {
    SectionHeader(label = "Foundations", title = "Typography", description = "Material 3 type scale")

    val rows = listOf(
        "Display Large" to MaterialTheme.typography.displayLarge,
        "Display Medium" to MaterialTheme.typography.displayMedium,
        "Display Small" to MaterialTheme.typography.displaySmall,
        "Headline Large" to MaterialTheme.typography.headlineLarge,
        "Headline Medium" to MaterialTheme.typography.headlineMedium,
        "Headline Small" to MaterialTheme.typography.headlineSmall,
        "Title Large" to MaterialTheme.typography.titleLarge,
        "Title Medium" to MaterialTheme.typography.titleMedium,
        "Title Small" to MaterialTheme.typography.titleSmall,
        "Body Large" to MaterialTheme.typography.bodyLarge,
        "Body Medium" to MaterialTheme.typography.bodyMedium,
        "Body Small" to MaterialTheme.typography.bodySmall,
        "Label Large" to MaterialTheme.typography.labelLarge,
        "Label Medium" to MaterialTheme.typography.labelMedium,
        "Label Small" to MaterialTheme.typography.labelSmall,
    )

    PlaygroundSection(title = "Type scale", description = "Used everywhere via MaterialTheme.typography.*") {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier) {
            rows.forEach { (name, style) ->
                Row(name, style)
            }
        }
    }
}

@Composable
private fun Row(name: String, style: TextStyle) {
    Column {
        Text(
            text = name,
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Text(text = "The quick brown fox jumps over the lazy dog 0123", style = style)
    }
}
