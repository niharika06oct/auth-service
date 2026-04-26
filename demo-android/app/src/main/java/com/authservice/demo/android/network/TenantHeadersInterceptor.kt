package com.authservice.demo.android.network

import okhttp3.HttpUrl
import okhttp3.Interceptor
import okhttp3.Response
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Mirrors the `X-Forwarded-Host` + `Origin` headers that `demo-web` injects via the Vite dev
 * proxy. The auth-service uses `X-Forwarded-Host` for tenant resolution and the `Origin` for the
 * better-auth CSRF check.
 *
 * The base URL determines the values at construction time — every request gets the same headers.
 */
@Singleton
class TenantHeadersInterceptor @Inject constructor(
    private val baseUrl: HttpUrl,
) : Interceptor {
    private val forwardedHost: String = "${baseUrl.host}:${baseUrl.port}"
    private val origin: String = "${baseUrl.scheme}://$forwardedHost"

    override fun intercept(chain: Interceptor.Chain): Response {
        val req = chain.request()
        if (!req.url.encodedPath.startsWith("/api/auth/")) return chain.proceed(req)

        val withHeaders = req.newBuilder()
            .header("X-Forwarded-Host", forwardedHost)
            .header("Origin", origin)
            .build()
        return chain.proceed(withHeaders)
    }
}
