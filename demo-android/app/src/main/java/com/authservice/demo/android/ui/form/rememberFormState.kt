package com.authservice.demo.android.ui.form

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember

/**
 * Compose factory mirroring `useForm` from TanStack Form. Use one [FormState] per step in
 * multi-step flows.
 */
@Composable
fun <T> rememberFormState(
    initial: T,
    schema: (T) -> Map<String, List<String>>,
    onSubmit: suspend (T) -> Unit,
): FormState<T> = remember { FormState(initial, schema, onSubmit) }
