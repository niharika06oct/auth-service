package com.authservice.demo.android.ui.playground.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.PlainTooltip
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TooltipBox
import androidx.compose.material3.TooltipDefaults
import androidx.compose.material3.rememberTooltipState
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
fun OverlaysPage() {
    SectionHeader(label = "Components", title = "Overlays", description = "Dialogs, sheets, menus, tooltips.")

    var showDialog by remember { mutableStateOf(false) }
    var showSheet by remember { mutableStateOf(false) }
    var menuOpen by remember { mutableStateOf(false) }
    val tooltip = rememberTooltipState()

    PlaygroundSection(title = "AlertDialog") {
        Button(onClick = { showDialog = true }) { Text("Open dialog") }
        if (showDialog) {
            AlertDialog(
                onDismissRequest = { showDialog = false },
                title = { Text("Confirm action") },
                text = { Text("This is a Material 3 alert dialog used for confirmations.") },
                confirmButton = { TextButton(onClick = { showDialog = false }) { Text("OK") } },
                dismissButton = { TextButton(onClick = { showDialog = false }) { Text("Cancel") } },
            )
        }
    }

    PlaygroundSection(title = "ModalBottomSheet") {
        Button(onClick = { showSheet = true }) { Text("Open sheet") }
        if (showSheet) {
            ModalBottomSheet(onDismissRequest = { showSheet = false }) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Text("Sheet content", style = MaterialTheme.typography.titleMedium)
                    Text(
                        "Used for transient detail surfaces; usually anchored to the bottom edge.",
                        style = MaterialTheme.typography.bodyMedium,
                    )
                }
            }
        }
    }

    PlaygroundSection(title = "DropdownMenu") {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Button(onClick = { menuOpen = true }) { Text("Show menu") }
            DropdownMenu(expanded = menuOpen, onDismissRequest = { menuOpen = false }) {
                DropdownMenuItem(text = { Text("Edit") }, onClick = { menuOpen = false })
                DropdownMenuItem(text = { Text("Duplicate") }, onClick = { menuOpen = false })
                DropdownMenuItem(text = { Text("Delete") }, onClick = { menuOpen = false })
            }
        }
    }

    PlaygroundSection(title = "Tooltip") {
        TooltipBox(
            positionProvider = TooltipDefaults.rememberPlainTooltipPositionProvider(),
            tooltip = { PlainTooltip { Text("Hi from a tooltip") } },
            state = tooltip,
        ) {
            Button(onClick = { /* tooltip auto-shows on long-press */ }) { Text("Long press for tooltip") }
        }
    }
}
