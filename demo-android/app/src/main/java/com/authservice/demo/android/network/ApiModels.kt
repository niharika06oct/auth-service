package com.authservice.demo.android.network

import com.authservice.demo.android.domain.ActiveSession
import com.authservice.demo.android.domain.Organization
import com.authservice.demo.android.domain.Session
import com.authservice.demo.android.domain.User
import kotlinx.serialization.Serializable

/* ---------------- Requests ---------------- */

@Serializable
data class EmailSignInRequest(val email: String, val password: String)

@Serializable
data class EmailSignUpRequest(val email: String, val password: String, val name: String)

@Serializable
data class ForgotPasswordRequest(val email: String, val redirectTo: String? = null)

@Serializable
data class VerifyEmailRequest(val token: String)

@Serializable
data class PhoneSendOtpRequest(val phoneNumber: String)

@Serializable
data class PhoneVerifyRequest(val phoneNumber: String, val code: String)

@Serializable
data class GoogleIdTokenRequest(val idToken: String)

@Serializable
data class UpdateUserRequest(val name: String)

@Serializable
data class SetActiveOrgRequest(val organizationId: String)

/* ---------------- Responses ---------------- */

@Serializable
data class SessionResponse(
    val user: UserDto,
    val session: SessionDto,
    val token: String? = null,
) {
    fun toDomain(): Session = Session(
        user = user.toDomain(),
        token = token ?: session.token.orEmpty(),
        expiresAt = session.expiresAt,
        activeOrganizationId = session.activeOrganizationId,
    )
}

@Serializable
data class UserDto(
    val id: String,
    val email: String,
    val name: String? = null,
    val emailVerified: Boolean = false,
    val image: String? = null,
    val phoneNumber: String? = null,
) {
    fun toDomain(): User = User(
        id = id,
        email = email,
        name = name,
        emailVerified = emailVerified,
        image = image,
        phoneNumber = phoneNumber,
    )
}

@Serializable
data class SessionDto(
    val id: String,
    val token: String? = null,
    val expiresAt: String? = null,
    val activeOrganizationId: String? = null,
)

@Serializable
data class OrganizationDto(
    val id: String,
    val name: String,
    val slug: String? = null,
    val role: String? = null,
) {
    fun toDomain(): Organization = Organization(id, name, slug, role)
}

@Serializable
data class ActiveSessionDto(
    val id: String,
    val ipAddress: String? = null,
    val userAgent: String? = null,
    val createdAt: String? = null,
    val isCurrent: Boolean = false,
) {
    fun toDomain(): ActiveSession = ActiveSession(id, ipAddress, userAgent, createdAt, isCurrent)
}

@Serializable
data class SignOutResponse(val success: Boolean = true)

@Serializable
data class GenericOk(val ok: Boolean = true)
