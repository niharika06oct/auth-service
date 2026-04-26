package com.authservice.demo.android.observability

import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext

/**
 * Read a Boolean Remote Config flag. Returns [default] until the SDK reports a fetched value.
 * Equivalent of `useFlag(key, 'boolean', default)` in `demo-web`.
 */
@Composable
fun rememberFlag(key: String, default: Boolean): Boolean {
    val context = LocalContext.current
    var value by remember(key) { mutableStateOf(default) }
    LaunchedEffect(key) {
        val rc = FirebaseInit.remoteConfig(context) ?: return@LaunchedEffect
        runCatching { rc.fetchAndActivate() }
        value = rc.getBoolean(key)
    }
    return value
}

/** [String] variant. */
@Composable
fun rememberFlag(key: String, default: String): String {
    val context = LocalContext.current
    var value by remember(key) { mutableStateOf(default) }
    LaunchedEffect(key) {
        val rc = FirebaseInit.remoteConfig(context) ?: return@LaunchedEffect
        runCatching { rc.fetchAndActivate() }
        val resolved = rc.getString(key)
        if (resolved.isNotEmpty()) value = resolved
    }
    return value
}
