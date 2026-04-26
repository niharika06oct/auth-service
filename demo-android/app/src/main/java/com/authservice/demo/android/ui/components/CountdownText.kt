package com.authservice.demo.android.ui.components

import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.State
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import kotlinx.coroutines.delay

/**
 * Returns a countdown counter that ticks once per second from [seconds] down to 0. Reset by
 * calling the returned `reset` lambda.
 *
 * Used by the OTP "Resend in N s" UI.
 */
@Composable
fun rememberCountdown(seconds: Int): Pair<State<Int>, () -> Unit> {
    val state = remember { mutableIntStateOf(seconds) }
    val reset = {
        state.intValue = seconds
    }

    LaunchedEffect(state.intValue) {
        if (state.intValue > 0) {
            delay(1_000)
            state.intValue -= 1
        }
    }

    return state to reset
}
