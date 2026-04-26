package com.authservice.demo.android.ui.playground.pages

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.authservice.demo.android.motion.MotionPresetId
import com.authservice.demo.android.motion.MotionPresetRegistry
import com.authservice.demo.android.motion.useMotion
import com.authservice.demo.android.ui.components.SectionHeader
import com.authservice.demo.android.ui.playground.components.PlaygroundSection

/**
 * Demoes every named MotionPresets slot side-by-side. Toggle the visibility flag to replay
 * each transition.
 */
@Composable
fun MotionPage() {
    SectionHeader(
        label = "Foundations",
        title = "Motion",
        description = "Named motion presets — never inline tween/spring at call sites.",
    )

    var visible by remember { mutableStateOf(true) }
    val active = useMotion()

    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        Button(onClick = { visible = !visible }) { Text(if (visible) "Hide" else "Show") }
    }

    PlaygroundSection(title = "Active preset", description = "Set in Profile → Animation preset.") {
        MotionPresetId.entries.forEach { id ->
            val isActive = MotionPresetRegistry.get(id) === active
            Text(
                "${id.displayName}${if (isActive) " (active)" else ""}",
                style = MaterialTheme.typography.bodyMedium,
                color = if (isActive) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface,
            )
        }
    }

    PlaygroundSection(title = "fadeInUp", description = "Cards, hero sections.") {
        AnimatedVisibility(visible = visible, enter = active.fadeInUp.enter, exit = active.fadeInUp.exit) {
            DemoBlock("fadeInUp")
        }
    }
    PlaygroundSection(title = "scaleIn", description = "Verification panels, modals.") {
        AnimatedVisibility(visible = visible, enter = active.scaleIn.enter, exit = active.scaleIn.exit) {
            DemoBlock("scaleIn")
        }
    }
    PlaygroundSection(title = "fadeIn", description = "Opacity-only.") {
        AnimatedVisibility(visible = visible, enter = active.fadeIn.enter, exit = active.fadeIn.exit) {
            DemoBlock("fadeIn")
        }
    }
    PlaygroundSection(title = "qrReveal", description = "QR codes, panel reveals.") {
        AnimatedVisibility(visible = visible, enter = active.qrReveal.enter, exit = active.qrReveal.exit) {
            DemoBlock("qrReveal")
        }
    }
    PlaygroundSection(title = "listItem(index)", description = "Staggered list rows.") {
        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
            repeat(4) { idx ->
                AnimatedVisibility(
                    visible = visible,
                    enter = active.listItem(idx).enter,
                    exit = active.listItem(idx).exit,
                ) {
                    DemoBlock("Row #$idx")
                }
            }
        }
    }
    PlaygroundSection(title = "otpDigit(index)", description = "OTP digit entrance.") {
        Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            repeat(6) { idx ->
                AnimatedVisibility(
                    visible = visible,
                    enter = active.otpDigit(idx).enter,
                    exit = active.otpDigit(idx).exit,
                ) {
                    DemoBlock("$idx")
                }
            }
        }
    }
}

@Composable
private fun DemoBlock(label: String) {
    androidx.compose.material3.Card(modifier = Modifier.fillMaxWidth()) {
        Text(
            label,
            modifier = Modifier.padding(12.dp),
            style = MaterialTheme.typography.bodyMedium,
        )
    }
}
