package com.authservice.demo.android.network

import retrofit2.HttpException
import java.io.IOException

/**
 * Unwrap an [AuthEnvelope] response from the auth-service. Raises typed [AuthError]:
 *
 * - [AuthError.Network] on IO failures
 * - [AuthError.Http] on non-2xx HTTP responses without a parsed envelope
 * - [AuthError.Action] when the envelope's `error` field is populated
 * - [AuthError.Empty] on the rare case where both `data` and `error` are null
 *
 * This is the Android equivalent of `demo-web/src/features/auth/auth-mutation.ts:runAuthCall`.
 */
suspend fun <T> runAuthCall(block: suspend () -> AuthEnvelope<T>): T {
    val envelope = try {
        block()
    } catch (io: IOException) {
        throw AuthError.Network(io)
    } catch (http: HttpException) {
        throw AuthError.Http(http.code(), http.message())
    }
    envelope.error?.let { err ->
        throw AuthError.Action(
            code = err.code.orEmpty(),
            message = err.message ?: "Authentication error",
        )
    }
    return envelope.data ?: throw AuthError.Empty()
}
