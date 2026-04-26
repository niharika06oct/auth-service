package com.authservice.demo.android.ui.playground.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.authservice.demo.android.ui.components.LabeledTextField
import com.authservice.demo.android.ui.components.OtpInputField
import com.authservice.demo.android.ui.components.PasswordStrengthBar
import com.authservice.demo.android.ui.components.SectionHeader
import com.authservice.demo.android.ui.form.V
import com.authservice.demo.android.ui.form.rememberFormState
import com.authservice.demo.android.ui.form.runAll
import com.authservice.demo.android.ui.playground.components.PlaygroundSection
import kotlinx.coroutines.launch

private data class DemoValues(val email: String = "", val password: String = "")

@Composable
fun FormsPage() {
    SectionHeader(label = "Components", title = "Forms", description = "Inputs, controls, FormState in action.")

    PlaygroundSection(title = "Text fields") {
        var v by remember { mutableStateOf("") }
        LabeledTextField(value = v, onValueChange = { v = it }, label = "Default")
        LabeledTextField(
            value = v,
            onValueChange = { v = it },
            label = "With error",
            error = "Required",
        )
        LabeledTextField(
            value = v,
            onValueChange = {},
            label = "Disabled",
            enabled = false,
        )
    }

    PlaygroundSection(title = "Password strength") {
        var pw by remember { mutableStateOf("") }
        LabeledTextField(value = pw, onValueChange = { pw = it }, label = "Password")
        PasswordStrengthBar(password = pw)
    }

    PlaygroundSection(title = "OTP input") {
        var code by remember { mutableStateOf("") }
        OtpInputField(value = code, onValueChange = { code = it })
    }

    PlaygroundSection(title = "Toggles") {
        var checked by remember { mutableStateOf(false) }
        var radio by remember { mutableStateOf("a") }
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Checkbox(checked = checked, onCheckedChange = { checked = it })
            Switch(checked = checked, onCheckedChange = { checked = it })
            RadioButton(selected = radio == "a", onClick = { radio = "a" })
            RadioButton(selected = radio == "b", onClick = { radio = "b" })
        }
    }

    PlaygroundSection(title = "Composed FormState example") {
        val scope = rememberCoroutineScope()
        var lastSubmit by remember { mutableStateOf<String?>(null) }
        val form = rememberFormState(
            initial = DemoValues(),
            schema = { v ->
                buildMap {
                    listOf(V.required(), V.email()).runAll(v.email).takeIf { it.isNotEmpty() }
                        ?.let { put("email", it) }
                    listOf(V.required(), V.min(12)).runAll(v.password).takeIf { it.isNotEmpty() }
                        ?.let { put("password", it) }
                }
            },
            onSubmit = { values -> lastSubmit = "Submitted ${values.email}" },
        )
        LabeledTextField(
            value = form.value.email,
            onValueChange = { v -> form.update { it.copy(email = v) } },
            label = "Email",
            error = form.errors["email"]?.firstOrNull(),
        )
        LabeledTextField(
            value = form.value.password,
            onValueChange = { v -> form.update { it.copy(password = v) } },
            label = "Password",
            error = form.errors["password"]?.firstOrNull(),
        )
        Button(
            onClick = { scope.launch { form.submit() } },
            enabled = form.canSubmit,
            modifier = Modifier.fillMaxWidth(),
        ) { Text("Submit") }
        if (lastSubmit != null) {
            Text(lastSubmit!!, style = MaterialTheme.typography.bodySmall)
        }
    }
}
