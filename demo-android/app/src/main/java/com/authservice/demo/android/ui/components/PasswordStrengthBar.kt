package com.authservice.demo.android.ui.components

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.authservice.demo.android.domain.PasswordRules
import com.authservice.demo.android.theme.DemoAccentColors

/**
 * Renders a Material 3 [LinearProgressIndicator] colored by the strength score returned from
 * [PasswordRules.strength]. The zone colors are an explicit non-semantic exception (see
 * [docs/theming.md](../../../../../../../../docs/theming.md)).
 */
@Composable
fun PasswordStrengthBar(
    password: String,
    modifier: Modifier = Modifier,
) {
    val score = PasswordRules.strength(password)
    val (color, label) = scoreToZone(score)

    Column(modifier = modifier.fillMaxWidth()) {
        LinearProgressIndicator(
            progress = { (score / 5f).coerceIn(0f, 1f) },
            modifier = Modifier
                .fillMaxWidth()
                .height(6.dp),
            color = color,
            trackColor = MaterialTheme.colorScheme.surfaceVariant,
        )
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(top = 4.dp),
        )
    }
}

private fun scoreToZone(score: Int): Pair<Color, String> = when (score) {
    0, 1 -> DemoAccentColors.StrengthWeak to "Too weak"
    2 -> DemoAccentColors.StrengthFair to "Fair"
    3 -> DemoAccentColors.StrengthOk to "Decent"
    4 -> DemoAccentColors.StrengthGood to "Strong"
    else -> DemoAccentColors.StrengthGreat to "Very strong"
}
