# Forms

`demo-web` uses TanStack Form + Zod. Android has no exact equivalent in the ecosystem, so we ship a small in-repo utility — `FormState<T>` + `Validator` combinators — that preserves the same rules without a third-party dep.

## The rule

> Never write `var email by remember { mutableStateOf("") }` for a real form.

Real forms use `rememberFormState`. It owns:

- `value: T` — the entire form data class.
- `errors: Map<String, List<String>>` — per-field error messages, derived from a schema.
- `canSubmit: Boolean` — `true` iff `errors.isEmpty()` and not currently submitting.
- `isSubmitting: Boolean` — set during `submit { ... }`.

This is exactly what TanStack Form gives you with `form.state.canSubmit`, `field.state.meta.errors`, etc.

## `FormState<T>`

```kotlin
class FormState<T>(
    initial: T,
    private val schema: (T) -> Map<String, List<String>>,
    private val onSubmit: suspend (T) -> Unit,
) {
    var value: T by mutableStateOf(initial); private set
    val errors: Map<String, List<String>> by derivedStateOf { schema(value) }
    val canSubmit: Boolean by derivedStateOf { errors.isEmpty() && !isSubmitting }
    var isSubmitting: Boolean by mutableStateOf(false); private set

    fun update(transform: (T) -> T) { value = transform(value) }

    suspend fun submit() {
        if (!canSubmit) return
        isSubmitting = true
        try { onSubmit(value) } finally { isSubmitting = false }
    }
}
```

`rememberFormState` is the entry point:

```kotlin
val form = rememberFormState(
    initial = SignInValues(),
    schema = ::signInSchema,
    onSubmit = { values -> viewModel.signIn(values.email, values.password) },
)
```

## `Validator` combinators (the Zod stand-in)

```kotlin
typealias Validator<T> = (T) -> List<String>

object V {
    fun required(message: String = "Required"): Validator<String> =
        { if (it.isBlank()) listOf(message) else emptyList() }

    fun email(message: String = "Invalid email"): Validator<String> = { value ->
        if (value.isNotBlank() && !Patterns.EMAIL_ADDRESS.matcher(value).matches())
            listOf(message) else emptyList()
    }

    fun min(length: Int, message: String = "Must be at least $length characters"): Validator<String> =
        { if (it.length < length) listOf(message) else emptyList() }

    fun refine(predicate: (String) -> Boolean, message: String): Validator<String> =
        { if (!predicate(it)) listOf(message) else emptyList() }
}

fun <T> List<Validator<T>>.runAll(value: T): List<String> = flatMap { it(value) }
```

Schemas combine validators per field:

```kotlin
fun signInSchema(values: SignInValues): Map<String, List<String>> = buildMap {
    val emailErrors = listOf(V.required(), V.email()).runAll(values.email)
    if (emailErrors.isNotEmpty()) put("email", emailErrors)

    val pwErrors = listOf(V.required(), V.min(12)).runAll(values.password)
    if (pwErrors.isNotEmpty()) put("password", pwErrors)
}
```

## Multi-step rule

In multi-step flows (phone OTP → code, sign-up → verify), use **one `FormState` per step**. Don't build a mega-state holding all fields with conditional schemas. Smaller pieces compose better and reset cleanly.

```kotlin
val phoneForm = rememberFormState(...)   // step 1
val codeForm = rememberFormState(...)    // step 2

when (step) {
    Step.Phone -> PhoneStep(phoneForm)
    Step.Code  -> CodeStep(codeForm)
}
```

## Wiring fields

```kotlin
LabeledTextField(
    label = "Email",
    value = form.value.email,
    onValueChange = { v -> form.update { it.copy(email = v) } },
    error = form.errors["email"]?.firstOrNull(),
    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
)
```

## Submit gating

```kotlin
val scope = rememberCoroutineScope()
Button(
    onClick = { scope.launch { form.submit() } },
    enabled = form.canSubmit,
) {
    if (form.isSubmitting) CircularProgressIndicator() else Text("Sign in")
}
```

## What we don't ship

- A field-level state holder (`Field<T>`). Compose's `derivedStateOf` covers per-field error reads cheaply enough.
- Async validators. If you need server-side uniqueness checks, do them at submit time and surface as `AuthError.Action`.
- Cross-field "warnings" vs "errors". Errors block submit; that's it.

## Reference implementation

See `Playground` → Forms for a composed example mixing `FormState`, every Material 3 field type, and a submit handler.
