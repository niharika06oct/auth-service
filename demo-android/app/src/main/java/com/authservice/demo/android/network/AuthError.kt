package com.authservice.demo.android.network

/**
 * Typed errors raised by [runAuthCall]. Equivalent of `demo-web/src/features/auth/auth-mutation.ts`'s
 * `AuthActionError`. ViewModels catch [Action] for known business errors (`EMAIL_NOT_VERIFIED`,
 * `INVALID_EMAIL_OR_PASSWORD`, …) and let [Network] / [Http] flow through to the central snackbar.
 */
sealed class AuthError(message: String?, cause: Throwable? = null) : RuntimeException(message, cause) {
    /** Transport failure: timeout, no connection, TLS handshake, etc. */
    class Network(cause: Throwable) : AuthError("Network error", cause)

    /** Non-2xx HTTP response that didn't carry an [AuthEnvelopeError]. */
    class Http(val code: Int, val body: String?) : AuthError("HTTP $code")

    /** Backend returned `error: { code, message }` inside the envelope. */
    class Action(val code: String, override val message: String) : AuthError(message) {
        companion object {
            const val EMAIL_NOT_VERIFIED = "EMAIL_NOT_VERIFIED"
            const val INVALID_EMAIL_OR_PASSWORD = "INVALID_EMAIL_OR_PASSWORD"
            const val USER_ALREADY_EXISTS = "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL"
        }
    }

    /** Returned envelope had `data == null` and no error — defensive only; backend shouldn't do this. */
    class Empty : AuthError("Empty response")
}
