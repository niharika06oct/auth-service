package com.authservice.demo.android.ui.auth

import androidx.compose.animation.AnimatedContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Email
import androidx.compose.material.icons.outlined.Lock
import androidx.compose.material.icons.outlined.Person
import androidx.compose.material.icons.outlined.Visibility
import androidx.compose.material.icons.outlined.VisibilityOff
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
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
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.authservice.demo.android.domain.PasswordRules
import com.authservice.demo.android.motion.useMotion
import com.authservice.demo.android.ui.auth.vm.EmailPasswordViewModel
import com.authservice.demo.android.ui.auth.vm.EmailPasswordViewModel.Mode
import com.authservice.demo.android.ui.components.LabeledTextField
import com.authservice.demo.android.ui.components.PasswordStrengthBar
import com.authservice.demo.android.ui.form.V
import com.authservice.demo.android.ui.form.rememberFormState
import com.authservice.demo.android.ui.form.runAll
import kotlinx.coroutines.launch

/**
 * Email + password form with three modes: Sign in, Sign up, Forgot password. One [FormState] per
 * mode keeps state clean when switching tabs.
 *
 * See [docs/auth.md](../../../../../../../../docs/auth.md) and
 * [docs/forms.md](../../../../../../../../docs/forms.md).
 */
@Composable
fun EmailPasswordForm(
    viewModel: EmailPasswordViewModel,
    modifier: Modifier = Modifier,
) {
    val mode by viewModel.mode.collectAsStateWithLifecycle()
    val state by viewModel.state.collectAsStateWithLifecycle()
    val motion = useMotion()

    Column(
        modifier = modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
            Mode.entries.forEachIndexed { index, candidate ->
                SegmentedButton(
                    selected = candidate == mode,
                    onClick = { viewModel.setMode(candidate) },
                    shape = SegmentedButtonDefaults.itemShape(index, Mode.entries.size),
                ) {
                    Text(
                        when (candidate) {
                            Mode.SignIn -> "Sign in"
                            Mode.SignUp -> "Sign up"
                            Mode.Forgot -> "Forgot"
                        },
                    )
                }
            }
        }

        AnimatedContent(
            targetState = mode,
            transitionSpec = { motion.formSwitch },
            label = "email-mode",
        ) { active ->
            when (active) {
                Mode.SignIn -> SignInForm(viewModel)
                Mode.SignUp -> SignUpForm(viewModel)
                Mode.Forgot -> ForgotForm(viewModel)
            }
        }

        if (state is com.authservice.demo.android.domain.UiState.Success<*>) {
            val data = (state as com.authservice.demo.android.domain.UiState.Success<*>).data
            if (data is com.authservice.demo.android.ui.auth.vm.EmailPasswordSuccess.NeedsEmailVerification) {
                VerifyEmailPanel(onResend = { viewModel.resendVerification() })
            }
        }
    }
}

private data class SignInValues(val email: String = "", val password: String = "")

@Composable
private fun SignInForm(viewModel: EmailPasswordViewModel) {
    val scope = rememberCoroutineScope()
    val state by viewModel.state.collectAsStateWithLifecycle()
    var passwordVisible by remember { mutableStateOf(false) }

    val form = rememberFormState(
        initial = SignInValues(),
        schema = { v ->
            buildMap {
                listOf(V.required(), V.email()).runAll(v.email).takeIf { it.isNotEmpty() }
                    ?.let { put("email", it) }
                listOf(V.required(), V.min(PasswordRules.MIN_LENGTH))
                    .runAll(v.password).takeIf { it.isNotEmpty() }?.let { put("password", it) }
            }
        },
        onSubmit = { values -> viewModel.signIn(values.email, values.password) },
    )

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        LabeledTextField(
            value = form.value.email,
            onValueChange = { v -> form.update { it.copy(email = v) } },
            label = "Email",
            leadingIcon = Icons.Outlined.Email,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
            error = form.errors["email"]?.firstOrNull(),
        )
        LabeledTextField(
            value = form.value.password,
            onValueChange = { v -> form.update { it.copy(password = v) } },
            label = "Password",
            leadingIcon = Icons.Outlined.Lock,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
            visualTransformation = if (passwordVisible) VisualTransformation.None else PasswordVisualTransformation(),
            trailing = {
                IconButton(onClick = { passwordVisible = !passwordVisible }) {
                    Icon(
                        if (passwordVisible) Icons.Outlined.VisibilityOff else Icons.Outlined.Visibility,
                        contentDescription = null,
                    )
                }
            },
            error = form.errors["password"]?.firstOrNull(),
        )
        Button(
            onClick = { scope.launch { form.submit() } },
            enabled = form.canSubmit && state !is com.authservice.demo.android.domain.UiState.Loading,
            modifier = Modifier.fillMaxWidth(),
        ) {
            if (state is com.authservice.demo.android.domain.UiState.Loading) {
                CircularProgressIndicator(strokeWidth = 2.dp, modifier = Modifier.size(20.dp))
            } else {
                Text("Sign in")
            }
        }
        TextButton(onClick = { viewModel.setMode(Mode.Forgot) }) {
            Text("Forgot password?", color = MaterialTheme.colorScheme.primary)
        }
    }
}

private data class SignUpValues(val name: String = "", val email: String = "", val password: String = "")

@Composable
private fun SignUpForm(viewModel: EmailPasswordViewModel) {
    val scope = rememberCoroutineScope()
    val state by viewModel.state.collectAsStateWithLifecycle()

    val form = rememberFormState(
        initial = SignUpValues(),
        schema = { v ->
            buildMap {
                listOf(V.required(), V.min(2)).runAll(v.name).takeIf { it.isNotEmpty() }?.let { put("name", it) }
                listOf(V.required(), V.email()).runAll(v.email).takeIf { it.isNotEmpty() }
                    ?.let { put("email", it) }
                val pwErrors = listOf(
                    V.required(),
                    V.min(PasswordRules.MIN_LENGTH),
                    V.refine("Must include upper, lower, digit, and special character") {
                        PasswordRules.isValid(it)
                    },
                ).runAll(v.password)
                if (pwErrors.isNotEmpty()) put("password", pwErrors)
            }
        },
        onSubmit = { values -> viewModel.signUp(values.email, values.password, values.name) },
    )

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        LabeledTextField(
            value = form.value.name,
            onValueChange = { v -> form.update { it.copy(name = v) } },
            label = "Name",
            leadingIcon = Icons.Outlined.Person,
            error = form.errors["name"]?.firstOrNull(),
        )
        LabeledTextField(
            value = form.value.email,
            onValueChange = { v -> form.update { it.copy(email = v) } },
            label = "Email",
            leadingIcon = Icons.Outlined.Email,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
            error = form.errors["email"]?.firstOrNull(),
        )
        LabeledTextField(
            value = form.value.password,
            onValueChange = { v -> form.update { it.copy(password = v) } },
            label = "Password",
            leadingIcon = Icons.Outlined.Lock,
            visualTransformation = PasswordVisualTransformation(),
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
            error = form.errors["password"]?.firstOrNull(),
        )
        PasswordStrengthBar(password = form.value.password)
        Button(
            onClick = { scope.launch { form.submit() } },
            enabled = form.canSubmit && state !is com.authservice.demo.android.domain.UiState.Loading,
            modifier = Modifier.fillMaxWidth(),
        ) {
            if (state is com.authservice.demo.android.domain.UiState.Loading) {
                CircularProgressIndicator(strokeWidth = 2.dp, modifier = Modifier.size(20.dp))
            } else {
                Text("Create account")
            }
        }
    }
}

private data class ForgotValues(val email: String = "")

@Composable
private fun ForgotForm(viewModel: EmailPasswordViewModel) {
    val scope = rememberCoroutineScope()
    val state by viewModel.state.collectAsStateWithLifecycle()

    val form = rememberFormState(
        initial = ForgotValues(),
        schema = { v ->
            buildMap {
                listOf(V.required(), V.email()).runAll(v.email).takeIf { it.isNotEmpty() }
                    ?.let { put("email", it) }
            }
        },
        onSubmit = { values -> viewModel.forgetPassword(values.email) },
    )

    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        LabeledTextField(
            value = form.value.email,
            onValueChange = { v -> form.update { it.copy(email = v) } },
            label = "Email",
            leadingIcon = Icons.Outlined.Email,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
            error = form.errors["email"]?.firstOrNull(),
        )
        Button(
            onClick = { scope.launch { form.submit() } },
            enabled = form.canSubmit && state !is com.authservice.demo.android.domain.UiState.Loading,
            modifier = Modifier.fillMaxWidth(),
        ) {
            if (state is com.authservice.demo.android.domain.UiState.Loading) {
                CircularProgressIndicator(strokeWidth = 2.dp, modifier = Modifier.size(20.dp))
            } else {
                Text("Send reset link")
            }
        }
    }
}

