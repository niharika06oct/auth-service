package com.authservice.demo.android.ui.playground.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Button
import androidx.compose.material3.ElevatedButton
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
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
fun ComponentsPage() {
    SectionHeader(label = "Components", title = "Components", description = "Material 3 primitives, every variant.")

    PlaygroundSection(title = "Buttons") {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            Button(onClick = {}) { Text("Filled") }
            FilledTonalButton(onClick = {}) { Text("Tonal") }
            OutlinedButton(onClick = {}) { Text("Outlined") }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
            ElevatedButton(onClick = {}) { Text("Elevated") }
            TextButton(onClick = {}) { Text("Text") }
            Button(onClick = {}, enabled = false) { Text("Disabled") }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = {}) {
                Icon(Icons.Filled.Star, contentDescription = null)
                Text("  With icon")
            }
            IconButton(onClick = {}) { Icon(Icons.Filled.Star, contentDescription = null) }
        }
    }

    HorizontalDivider()

    PlaygroundSection(title = "Chips") {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            AssistChip(onClick = {}, label = { Text("Assist") })
            AssistChip(onClick = {}, label = { Text("With icon") }, leadingIcon = { Icon(Icons.Filled.Star, null) })
        }
    }

    PlaygroundSection(title = "Badges") {
        Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
            BadgedBox(badge = { Badge { Text("3") } }) {
                Icon(Icons.Filled.Star, contentDescription = null, modifier = Modifier.padding(8.dp))
            }
            BadgedBox(badge = { Badge() }) {
                Icon(Icons.Filled.Star, contentDescription = null, modifier = Modifier.padding(8.dp))
            }
        }
    }

    PlaygroundSection(title = "Switch") {
        var checked by remember { mutableStateOf(true) }
        Switch(checked = checked, onCheckedChange = { checked = it })
    }

    PlaygroundSection(title = "Divider") {
        Column {
            Text("Above the divider")
            HorizontalDivider(modifier = Modifier.padding(vertical = 8.dp))
            Text("Below the divider")
        }
    }
}
