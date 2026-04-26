package com.authservice.demo.android.ui.playground.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.authservice.demo.android.ui.components.SectionHeader
import com.authservice.demo.android.ui.playground.components.PlaygroundSection
import com.authservice.demo.android.ui.playground.components.SwatchTile

@Composable
fun ColorsPage() {
    SectionHeader(label = "Foundations", title = "Colors", description = "Every Material 3 ColorScheme role")

    val cs = MaterialTheme.colorScheme
    val swatches: List<Triple<String, Color, Color>> = listOf(
        Triple("primary", cs.primary, cs.onPrimary),
        Triple("primaryContainer", cs.primaryContainer, cs.onPrimaryContainer),
        Triple("secondary", cs.secondary, cs.onSecondary),
        Triple("secondaryContainer", cs.secondaryContainer, cs.onSecondaryContainer),
        Triple("tertiary", cs.tertiary, cs.onTertiary),
        Triple("tertiaryContainer", cs.tertiaryContainer, cs.onTertiaryContainer),
        Triple("error", cs.error, cs.onError),
        Triple("errorContainer", cs.errorContainer, cs.onErrorContainer),
        Triple("background", cs.background, cs.onBackground),
        Triple("surface", cs.surface, cs.onSurface),
        Triple("surfaceVariant", cs.surfaceVariant, cs.onSurfaceVariant),
        Triple("outline", cs.outline, cs.onSurfaceVariant),
        Triple("outlineVariant", cs.outlineVariant, cs.onSurfaceVariant),
        Triple("inverseSurface", cs.inverseSurface, cs.inverseOnSurface),
        Triple("inversePrimary", cs.inversePrimary, cs.onPrimary),
    )

    PlaygroundSection(
        title = "Semantic roles",
        description = "Read these via MaterialTheme.colorScheme.* — never hard-code Color(0xFF...).",
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            swatches.chunked(2).forEach { row ->
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    row.forEach { (label, bg, fg) ->
                        SwatchTile(
                            label = label,
                            background = bg,
                            foreground = fg,
                            modifier = Modifier.weight(1f),
                        )
                    }
                    if (row.size == 1) androidx.compose.foundation.layout.Spacer(modifier = Modifier.weight(1f))
                }
            }
        }
    }
}
