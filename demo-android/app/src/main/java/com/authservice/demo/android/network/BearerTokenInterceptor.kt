package com.authservice.demo.android.network

import com.authservice.demo.android.data.TokenStore
import okhttp3.Interceptor
import okhttp3.Response
import org.json.JSONObject
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Attaches `Authorization: Bearer <token>` to every outbound `/api/auth/\*` request when a token
 * is available, and watches responses for new tokens (in the body or `set-auth-token` header) to
 * persist back into the [TokenStore].
 *
 * better-auth sets the session via `Set-Cookie` AND surfaces the bearer token at `response.token`
 * for mobile clients. We rely on the latter and ignore cookies.
*/
@Singleton
class BearerTokenInterceptor @Inject constructor(
    private val tokenStore: TokenStore,
) : Interceptor {

    override fun intercept(chain: Interceptor.Chain): Response {
        val original = chain.request()
        val authedRequest = if (original.url.encodedPath.startsWith("/api/auth/")) {
            tokenStore.getToken()?.let { token ->
                original.newBuilder()
                    .header("Authorization", "Bearer $token")
                    .build()
            } ?: original
        } else {
            original
        }

        val response = chain.proceed(authedRequest)

        // Some better-auth endpoints surface tokens in a custom response header.
        response.header("set-auth-token")?.takeIf { it.isNotBlank() }?.let { tokenStore.saveToken(it) }

        // Sniff the JSON body for `token` field without consuming it.
        val contentType = response.body?.contentType()?.toString().orEmpty()
        if (contentType.contains("application/json", ignoreCase = true)) {
            response.peekBody(MAX_PEEK_BYTES).string().takeIf { it.isNotBlank() }?.let { body ->
                runCatching {
                    val json = JSONObject(body)
                    val token = json.optString("token").takeIf { it.isNotBlank() }
                        ?: json.optJSONObject("data")?.optString("token")?.takeIf { it.isNotBlank() }
                    if (token != null) tokenStore.saveToken(token)
                }
            }
        }

        return response
    }

    companion object {
        private const val MAX_PEEK_BYTES: Long = 1L shl 14
    }
}
