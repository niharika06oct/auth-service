package com.authservice.demo.android.domain

/**
 * Authenticated user + the active session token. Domain model — DTOs in `network/ApiModels.kt`
 * map into this so screens never see wire shapes.
 *
 * Timestamps stay as ISO-8601 [String]s here to avoid pulling in extra desugaring for
 * `java.time.Instant` on API 24. Format pretty-printers wherever they're displayed.
 */
data class Session(
    val user: User,
    val token: String,
    val expiresAt: String?,
    val activeOrganizationId: String?,
)

data class User(
    val id: String,
    val email: String,
    val name: String?,
    val emailVerified: Boolean,
    val image: String?,
    val phoneNumber: String?,
)

data class Organization(
    val id: String,
    val name: String,
    val slug: String?,
    val role: String?,
)

data class ActiveSession(
    val id: String,
    val ipAddress: String?,
    val userAgent: String?,
    val createdAt: String?,
    val isCurrent: Boolean,
)
