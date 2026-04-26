# Authentication

The app talks to `auth-service` (a [better-auth](https://better-auth.com)-powered Bun server) via plain HTTP. There is no better-auth Android SDK; we hit the REST endpoints directly with Retrofit.

## Endpoints we hit

All paths are relative to `BuildConfig.AUTH_BASE_URL` (default `http://10.0.2.2:4000` for the emulator).

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/auth/sign-up/email` | POST | Email/password sign up. Body: `{ email, password, name }`. Returns `{ user, session, token }`. |
| `/api/auth/sign-in/email` | POST | Email/password sign in. Body: `{ email, password }`. |
| `/api/auth/forget-password` | POST | Send password-reset email. Body: `{ email }`. |
| `/api/auth/reset-password` | POST | Reset with token. Body: `{ token, password }`. |
| `/api/auth/send-verification-email` | POST | Resend verification email (Bearer-authed). |
| `/api/auth/verify-email` | POST | Body: `{ token }`. |
| `/api/auth/phone-number/send-otp` | POST | Body: `{ phoneNumber }` (E.164 +91). |
| `/api/auth/phone-number/verify` | POST | Body: `{ phoneNumber, code }`. Returns `{ user, session, token }` and auto-creates the account. |
| `/api/auth/sign-in/google` | GET | Start Google OAuth (used by Custom Tabs path). Query: `?callbackURL=authdemo://oauth-callback`. |
| `/api/auth/get-session` | GET | Bearer-authed; returns the current `{ user, session }` or `null`. |
| `/api/auth/sign-out` | POST | Bearer-authed. Invalidates the session. |
| `/api/auth/organization/list` | POST | Bearer-authed; returns memberships. |
| `/api/auth/organization/set-active` | POST | Body: `{ organizationId }`. |
| `/api/auth/organization/revoke-other-sessions` | POST | Bearer-authed; ends every session except the current. |

The complete and authoritative list lives at `<base>/api/auth/reference` (auto-generated OpenAPI from better-auth).

## Token model

- Sessions are returned in the JSON body as `{ ..., token }` and also as a `Set-Cookie` header.
- The Android client reads `token` out of the response body in `BearerTokenInterceptor` and persists it to `EncryptedSharedPreferences`.
- Subsequent requests include `Authorization: Bearer <token>`. We don't rely on cookies on Android.
- There is **no separate refresh token**. Sessions slide forward on each `/api/auth/get-session` call when older than `updateAge` (1 day default); they expire absolutely after `expiresIn` (7 days default).
- To "refresh", just call `SessionRepository.refresh()` — under the hood it's a `GET /api/auth/get-session`.

## Tenant headers

`TenantHeadersInterceptor` adds two headers to every `/api/auth/*` request:

- `X-Forwarded-Host: <host:port from AUTH_BASE_URL>` — better-auth uses this to resolve the tenant org.
- `Origin: <scheme://host:port>` — needed for the better-auth CSRF check.

When testing from an emulator with `AUTH_BASE_URL=http://10.0.2.2:4000`, add `http://10.0.2.2:4000` to `auth-service`'s `trustedOrigins` env var.

## `runAuthCall` — error envelope handling

better-auth wraps every response in `{ data?: T | null, error?: { message?, code? } }`. The Android equivalent of `demo-web`'s `auth-mutation.ts`:

```kotlin
suspend fun <T> runAuthCall(block: suspend () -> AuthEnvelope<T>): T {
    val envelope = try {
        block()
    } catch (io: IOException) {
        throw AuthError.Network(io)
    } catch (http: HttpException) {
        throw AuthError.Http(http.code(), http.message())
    }
    envelope.error?.let { err ->
        throw AuthError.Action(code = err.code.orEmpty(), message = err.message.orEmpty())
    }
    return envelope.data ?: error("Empty data on successful auth response")
}
```

Repository call sites look like:

```kotlin
suspend fun signInEmail(email: String, password: String): Session =
    runAuthCall { authApi.signInEmail(SignInRequest(email, password)) }
```

ViewModels never see the envelope — they catch `AuthError.Action` for known business errors and fall through to `AuthError.Network` / `AuthError.Http` for transport issues.

## Error codes we branch on

Mirroring `demo-web`:

| `code` | When | Handling |
|---|---|---|
| `EMAIL_NOT_VERIFIED` | Sign-in succeeded but the email isn't verified | Render `VerifyEmailPanel`; offer resend |
| `INVALID_EMAIL_OR_PASSWORD` | Bad credentials on sign-in | Optional auto-signup fallback (mirrors web) |
| `USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL` | Sign-up against an existing email | Surface as form error |

Unknown error codes flow through to a snackbar via the central `Channel<UiEvent>`.

## Google Sign-In — both paths

We ship two paths and let the user environment dictate which fires.

### Primary: Credential Manager (recommended)

`androidx.credentials.CredentialManager` + `com.google.android.libraries.identity.googleid.GetGoogleIdOption`:

```kotlin
val request = GetCredentialRequest.Builder()
    .addCredentialOption(
        GetGoogleIdOption.Builder()
            .setServerClientId(BuildConfig.GOOGLE_WEB_CLIENT_ID)
            .setFilterByAuthorizedAccounts(false)
            .build()
    ).build()

val response = credentialManager.getCredential(activity, request)
val idToken = (response.credential as GoogleIdTokenCredential).idToken
```

The `idToken` is then POSTed to a server-side exchange endpoint:

```
POST /api/auth/sign-in/google/id-token
{ "idToken": "<google-id-token>" }
```

> **Backend status**: this exchange endpoint is **not yet implemented in `auth-service`**. The Android client wires the flow today and falls back to Custom Tabs when the POST returns 404. Adding the endpoint is the recommended v1.5 backend task; once shipped, the fallback can be removed.

### Fallback: Custom Tabs deep-link

When `GOOGLE_WEB_CLIENT_ID` is empty or the ID-token exchange isn't available:

1. `CustomTabsOAuthLauncher.launch(activity, url)` opens
   `<AUTH_BASE_URL>/api/auth/sign-in/google?callbackURL=authdemo://oauth-callback`
   in a `CustomTabsIntent`.
2. The user signs in with Google in the browser tab.
3. `auth-service` redirects to `authdemo://oauth-callback?token=...&...`.
4. `MainActivity`'s `onNewIntent` parses the URI and resumes the suspended continuation in `CustomTabsOAuthLauncher`.

The `<intent-filter>` for the deep link is declared in `AndroidManifest.xml`:

```xml
<intent-filter android:autoVerify="false">
    <action android:name="android.intent.action.VIEW" />
    <category android:name="android.intent.category.DEFAULT" />
    <category android:name="android.intent.category.BROWSABLE" />
    <data android:scheme="authdemo" android:host="oauth-callback" />
</intent-filter>
```

## Future work

- **TOTP 2FA** is intentionally out of v1. The endpoints exist (`/api/auth/two-factor/*`) and the demo-web app exercises them. v1.5 plan: add `TwoFactorForm`, `TwoFactorViewModel`, a Profile sub-screen with QR setup using ZXing's `QRCodeWriter`.
- **Email magic link** — the better-auth plugin is available but not used by `auth-service` today.
- **Biometric session re-auth** — wrap sensitive actions in `BiometricPrompt` on Android.
