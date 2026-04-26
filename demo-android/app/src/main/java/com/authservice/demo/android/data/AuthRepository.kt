package com.authservice.demo.android.data

import com.authservice.demo.android.domain.ActiveSession
import com.authservice.demo.android.domain.Organization
import com.authservice.demo.android.domain.Session
import com.authservice.demo.android.network.AuthApi
import com.authservice.demo.android.network.AuthError
import com.authservice.demo.android.network.EmailSignInRequest
import com.authservice.demo.android.network.EmailSignUpRequest
import com.authservice.demo.android.network.ForgotPasswordRequest
import com.authservice.demo.android.network.GoogleIdTokenRequest
import com.authservice.demo.android.network.PhoneSendOtpRequest
import com.authservice.demo.android.network.PhoneVerifyRequest
import com.authservice.demo.android.network.SetActiveOrgRequest
import com.authservice.demo.android.network.UpdateUserRequest
import com.authservice.demo.android.network.runAuthCall
import retrofit2.HttpException
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Thin facade over [AuthApi]. Each method either returns a domain type or throws an [AuthError].
 *
 * ViewModels call into this repository inside `viewModelScope` and convert exceptions into
 * `UiState.Error` via `runCatching { ... }.fold(...)`.
 */
@Singleton
class AuthRepository @Inject constructor(
    private val api: AuthApi,
    private val tokenStore: TokenStore,
) {
    /* ---------------- Email + password ---------------- */

    suspend fun signInEmail(email: String, password: String): Session =
        runAuthCall { api.signInEmail(EmailSignInRequest(email, password)) }.toDomain()

    suspend fun signUpEmail(email: String, password: String, name: String): Session =
        runAuthCall { api.signUpEmail(EmailSignUpRequest(email, password, name)) }.toDomain()

    suspend fun forgetPassword(email: String) {
        runAuthCall { api.forgetPassword(ForgotPasswordRequest(email)) }
    }

    suspend fun sendVerificationEmail() {
        runAuthCall { api.sendVerificationEmail() }
    }

    /* ---------------- Phone OTP ---------------- */

    suspend fun phoneSendOtp(e164: String) {
        runAuthCall { api.phoneSendOtp(PhoneSendOtpRequest(e164)) }
    }

    suspend fun phoneVerify(e164: String, code: String): Session =
        runAuthCall { api.phoneVerify(PhoneVerifyRequest(e164, code)) }.toDomain()

    /* ---------------- Google Sign-In ---------------- */

    /**
     * Exchange a Google ID token for an auth-service session. Returns `null` when the backend
     * returns 404 (endpoint not yet shipped); callers should fall back to the Custom Tabs path.
     */
    suspend fun signInWithGoogleIdToken(idToken: String): Session? = try {
        runAuthCall { api.googleIdToken(GoogleIdTokenRequest(idToken)) }.toDomain()
    } catch (http: AuthError.Http) {
        if (http.code == 404) null else throw http
    } catch (http: HttpException) {
        if (http.code() == 404) null else throw AuthError.Http(http.code(), http.message())
    }

    /* ---------------- Session ---------------- */

    suspend fun getSession(): Session? = api.getSession()?.toDomain()

    suspend fun signOut() {
        runCatching { runAuthCall { api.signOut() } }
        tokenStore.clear()
    }

    suspend fun updateUser(name: String) {
        runAuthCall { api.updateUser(UpdateUserRequest(name)) }
    }

    /* ---------------- Organizations + sessions ---------------- */

    suspend fun listOrganizations(): List<Organization> =
        runAuthCall { api.listOrganizations() }.map { it.toDomain() }

    suspend fun setActiveOrganization(organizationId: String) {
        runAuthCall { api.setActiveOrganization(SetActiveOrgRequest(organizationId)) }
    }

    suspend fun listSessions(): List<ActiveSession> =
        runAuthCall { api.listSessions() }.map { it.toDomain() }

    suspend fun revokeOtherSessions() {
        runAuthCall { api.revokeOtherSessions() }
    }
}
