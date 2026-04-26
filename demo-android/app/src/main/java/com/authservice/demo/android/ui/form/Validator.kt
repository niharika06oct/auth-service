package com.authservice.demo.android.ui.form

import android.util.Patterns

/** A function that turns a value into the list of error messages it currently violates. */
typealias Validator<T> = (T) -> List<String>

/** Run every validator against [value] and concatenate their failures. */
fun <T> List<Validator<T>>.runAll(value: T): List<String> = flatMap { it(value) }

/**
 * Combinator factories. Equivalent to the small subset of Zod we use in `demo-web`.
 * See [docs/forms.md](../../../../../../../../docs/forms.md).
 */
object V {
    fun required(message: String = "Required"): Validator<String> = { value ->
        if (value.isBlank()) listOf(message) else emptyList()
    }

    fun email(message: String = "Invalid email"): Validator<String> = { value ->
        if (value.isNotBlank() && !Patterns.EMAIL_ADDRESS.matcher(value).matches())
            listOf(message) else emptyList()
    }

    fun min(length: Int, message: String = "Must be at least $length characters"): Validator<String> =
        { value -> if (value.length < length) listOf(message) else emptyList() }

    fun matches(regex: Regex, message: String): Validator<String> = { value ->
        if (value.isNotEmpty() && !regex.matches(value)) listOf(message) else emptyList()
    }

    fun refine(message: String, predicate: (String) -> Boolean): Validator<String> = { value ->
        if (!predicate(value)) listOf(message) else emptyList()
    }
}
