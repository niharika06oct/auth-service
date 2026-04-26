package com.authservice.demo.android.observability

import android.os.Bundle
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext

/**
 * Render a variant of [content] based on a Remote Config string parameter, log the exposure, and
 * give callers the active variant key for downstream `experiment_conversion` events.
 *
 * Mirror of `demo-web`'s `useExperiment` from `src/features/experiments/`.
 */
@Composable
fun rememberExperiment(
    id: String,
    default: String,
    variants: Map<String, @Composable () -> Unit>,
): String {
    val context = LocalContext.current
    var resolved by remember(id) { mutableStateOf(default) }

    LaunchedEffect(id) {
        val rc = FirebaseInit.remoteConfig(context) ?: return@LaunchedEffect
        runCatching { rc.fetchAndActivate() }
        val candidate = rc.getString(id)
        if (candidate.isNotEmpty() && variants.containsKey(candidate)) resolved = candidate
        Analytics.logEvent(
            context,
            "experiment_exposure",
            Bundle().apply {
                putString("experiment_id", id)
                putString("variant", resolved)
            },
        )
    }

    val rendered = variants[resolved] ?: variants[default] ?: variants.values.firstOrNull()
    rendered?.invoke()
    return resolved
}

/** Companion event for [rememberExperiment] consumers — call at conversion sites. */
fun logExperimentConversion(
    context: android.content.Context,
    experimentId: String,
    variant: String,
) {
    Analytics.logEvent(
        context,
        "experiment_conversion",
        Bundle().apply {
            putString("experiment_id", experimentId)
            putString("variant", variant)
        },
    )
}
