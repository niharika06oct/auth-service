package com.authservice.demo.android.network

import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST

/**
 * Retrofit-typed view of the auth-service REST surface. Every call returns either an
 * [AuthEnvelope] (unwrap with [runAuthCall]) or a direct payload, matching better-auth's behavior
 * per endpoint. Request/response shapes live in [ApiModels.kt].
 */
interface AuthApi {

    /* ---------------- Email + password ---------------- */

    @POST("api/auth/sign-up/email")
    suspend fun signUpEmail(@Body body: EmailSignUpRequest): AuthEnvelope<SessionResponse>

    @POST("api/auth/sign-in/email")
    suspend fun signInEmail(@Body body: EmailSignInRequest): AuthEnvelope<SessionResponse>

    @POST("api/auth/forget-password")
    suspend fun forgetPassword(@Body body: ForgotPasswordRequest): AuthEnvelope<GenericOk>

    @POST("api/auth/send-verification-email")
    suspend fun sendVerificationEmail(): AuthEnvelope<GenericOk>

    @POST("api/auth/verify-email")
    suspend fun verifyEmail(@Body body: VerifyEmailRequest): AuthEnvelope<GenericOk>

    /* ---------------- Phone OTP ---------------- */

    @POST("api/auth/phone-number/send-otp")
    suspend fun phoneSendOtp(@Body body: PhoneSendOtpRequest): AuthEnvelope<GenericOk>

    @POST("api/auth/phone-number/verify")
    suspend fun phoneVerify(@Body body: PhoneVerifyRequest): AuthEnvelope<SessionResponse>

    /* ---------------- Google Sign-In (ID token exchange) ---------------- */

    /**
     * Posts a Google ID token obtained via Credential Manager. The endpoint is **not yet shipped
     * in `auth-service`**; on a 404, the client falls back to the Custom Tabs OAuth flow.
     */
    @POST("api/auth/sign-in/google/id-token")
    suspend fun googleIdToken(@Body body: GoogleIdTokenRequest): AuthEnvelope<SessionResponse>

    /* ---------------- Session ---------------- */

    @GET("api/auth/get-session")
    suspend fun getSession(): SessionResponse?

    @POST("api/auth/sign-out")
    suspend fun signOut(): AuthEnvelope<SignOutResponse>

    @POST("api/auth/update-user")
    suspend fun updateUser(@Body body: UpdateUserRequest): AuthEnvelope<GenericOk>

    /* ---------------- Organizations ---------------- */

    @POST("api/auth/organization/list")
    suspend fun listOrganizations(): AuthEnvelope<List<OrganizationDto>>

    @POST("api/auth/organization/set-active")
    suspend fun setActiveOrganization(@Body body: SetActiveOrgRequest): AuthEnvelope<GenericOk>

    @POST("api/auth/organization/revoke-other-sessions")
    suspend fun revokeOtherSessions(): AuthEnvelope<GenericOk>

    /* ---------------- Sessions list (for /security) ---------------- */

    @POST("api/auth/list-sessions")
    suspend fun listSessions(): AuthEnvelope<List<ActiveSessionDto>>
}
