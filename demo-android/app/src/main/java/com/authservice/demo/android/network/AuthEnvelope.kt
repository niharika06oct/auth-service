package com.authservice.demo.android.network

import kotlinx.serialization.Serializable

/**
 * better-auth wraps every response in `{ data?: T, error?: { code, message } }`. We accept that
 * shape on every call and unwrap it via [runAuthCall] in `AuthCall.kt`.
 *
 * Some better-auth endpoints return the payload directly (no envelope) — for those we use the
 * payload type on the Retrofit signature directly and don't go through `runAuthCall`.
 */
@Serializable
data class AuthEnvelope<T>(
    val data: T? = null,
    val error: AuthEnvelopeError? = null,
)

@Serializable
data class AuthEnvelopeError(
    val code: String? = null,
    val message: String? = null,
    val status: Int? = null,
)
