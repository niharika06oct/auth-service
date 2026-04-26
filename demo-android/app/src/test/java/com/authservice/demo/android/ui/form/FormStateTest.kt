package com.authservice.demo.android.ui.form

import com.google.common.truth.Truth.assertThat
import kotlinx.coroutines.test.runTest
import org.junit.Test

class FormStateTest {

    private data class Values(val name: String = "", val age: Int = 0)

    private fun schema(values: Values): Map<String, List<String>> = buildMap {
        if (values.name.isBlank()) put("name", listOf("Required"))
        if (values.age < 18) put("age", listOf("Must be 18+"))
    }

    @Test fun `errors update derive from schema`() {
        val state = FormState(initial = Values(), schema = ::schema, onSubmit = {})
        assertThat(state.errors).containsKey("name")
        assertThat(state.errors).containsKey("age")
        state.update { it.copy(name = "Alex", age = 21) }
        assertThat(state.errors).isEmpty()
    }

    @Test fun `canSubmit reflects errors`() {
        val state = FormState(initial = Values(), schema = ::schema, onSubmit = {})
        assertThat(state.canSubmit).isFalse()
        state.update { it.copy(name = "Alex", age = 30) }
        assertThat(state.canSubmit).isTrue()
    }

    @Test fun `submit invokes action only when canSubmit`() = runTest {
        var submitted = false
        val state = FormState(
            initial = Values(),
            schema = ::schema,
            onSubmit = { submitted = true },
        )
        state.submit()
        assertThat(submitted).isFalse()
        state.update { it.copy(name = "Alex", age = 21) }
        state.submit()
        assertThat(submitted).isTrue()
    }
}
