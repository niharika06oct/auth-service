package com.authservice.demo.android.ui.auth

import androidx.compose.animation.AnimatedContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Phone
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.authservice.demo.android.domain.PhoneNumber
import com.authservice.demo.android.motion.useMotion
import com.authservice.demo.android.ui.auth.vm.PhoneOtpViewModel
import com.authservice.demo.android.ui.auth.vm.PhoneOtpViewModel.Step
import com.authservice.demo.android.ui.components.LabeledTextField
import com.authservice.demo.android.ui.components.OtpInputField
import com.authservice.demo.android.ui.components.rememberCountdown
import kotlinx.coroutines.launch

/**
 * Two-step phone OTP form. Step 1: enter phone, send OTP. Step 2: enter 6-digit code with a 60s
 * resend countdown. Mirrors `demo-web/src/components/auth/PhoneOtpForm.tsx`.
 */
@Composable
fun PhoneOtpForm(
    viewModel: PhoneOtpViewModel,
    modifier: Modifier = Modifier,
) {
    val step by viewModel.step.collectAsStateWithLifecycle()
    val state by viewModel.state.collectAsStateWithLifecycle()
    val motion = useMotion()

    AnimatedContent(
        targetState = step,
        transitionSpec = { motion.formSwitch },
        label = "phone-step",
        modifier = modifier.fillMaxWidth(),
    ) { active ->
        when (active) {
            Step.Phone -> PhoneStep(viewModel = viewModel, isLoading = state is com.authservice.demo.android.domain.UiState.Loading)
            Step.Code -> CodeStep(viewModel = viewModel, isLoading = state is com.authservice.demo.android.domain.UiState.Loading)
        }
    }
}

@Composable
private fun PhoneStep(viewModel: PhoneOtpViewModel, isLoading: Boolean) {
    val scope = rememberCoroutineScope()
    var raw by remember { mutableStateOf("") }
    val e164 = remember(raw) { PhoneNumber.toE164(raw) }
    val canSubmit = e164 != null && !isLoading
    val error = if (raw.isNotBlank() && e164 == null) "Enter a valid +91 mobile number" else null

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        LabeledTextField(
            value = raw,
            onValueChange = { raw = it.filter { ch -> ch.isDigit() || ch == '+' || ch == ' ' }.take(16) },
            label = "Phone (+91)",
            leadingIcon = Icons.Outlined.Phone,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone),
            error = error,
            placeholder = "+91 9XXXXXXXXX",
        )
        Button(
            onClick = { scope.launch { e164?.let(viewModel::sendOtp) } },
            enabled = canSubmit,
            modifier = Modifier.fillMaxWidth(),
        ) {
            if (isLoading) {
                CircularProgressIndicator(strokeWidth = 2.dp, modifier = Modifier.size(20.dp))
            } else {
                Text("Send code")
            }
        }
    }
}

@Composable
private fun CodeStep(viewModel: PhoneOtpViewModel, isLoading: Boolean) {
    val scope = rememberCoroutineScope()
    val phone by viewModel.phone.collectAsStateWithLifecycle()
    var code by remember { mutableStateOf("") }
    val (countdown, reset) = rememberCountdown(seconds = 60)

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text(
            text = "Enter the 6-digit code we sent to ${phone?.let(PhoneNumber::pretty) ?: ""}",
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        OtpInputField(
            value = code,
            onValueChange = { code = it },
            modifier = Modifier.fillMaxWidth(),
        )
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            OutlinedButton(onClick = { viewModel.goBack() }) { Text("Back") }
            TextButton(
                onClick = {
                    phone?.let {
                        viewModel.sendOtp(it)
                        reset()
                    }
                },
                enabled = countdown.value == 0,
            ) {
                Text(if (countdown.value == 0) "Resend code" else "Resend in ${countdown.value}s")
            }
        }
        Button(
            onClick = { scope.launch { viewModel.verifyOtp(code) } },
            enabled = code.length == 6 && !isLoading,
            modifier = Modifier.fillMaxWidth(),
        ) {
            if (isLoading) {
                CircularProgressIndicator(strokeWidth = 2.dp, modifier = Modifier.size(20.dp))
            } else {
                Text("Verify")
            }
        }
    }
}
