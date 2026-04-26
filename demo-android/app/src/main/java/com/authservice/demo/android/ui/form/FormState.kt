package com.authservice.demo.android.ui.form

import androidx.compose.runtime.Stable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue

/**
 * The Android equivalent of TanStack Form. Owns:
 *
 * - `value`: the form data (`T`)
 * - `errors`: per-field error messages, recomputed automatically from [schema]
 * - `canSubmit`: `true` iff `errors.isEmpty()` and not currently submitting
 * - `isSubmitting`: set during a [submit] call
 *
 * See [docs/forms.md](../../../../../../../../docs/forms.md). Use [rememberFormState] to create
 * one inside a Composable.
 */
@Stable
class FormState<T>(
    initial: T,
    private val schema: (T) -> Map<String, List<String>>,
    private val onSubmit: suspend (T) -> Unit,
) {
    var value: T by mutableStateOf(initial)
        private set

    val errors: Map<String, List<String>> by derivedStateOf { schema(value) }

    var isSubmitting: Boolean by mutableStateOf(false)
        private set

    val canSubmit: Boolean by derivedStateOf { errors.isEmpty() && !isSubmitting }

    fun update(transform: (T) -> T) {
        value = transform(value)
    }

    fun reset(next: T) {
        value = next
    }

    suspend fun submit() {
        if (!canSubmit) return
        isSubmitting = true
        try {
            onSubmit(value)
        } finally {
            isSubmitting = false
        }
    }
}
