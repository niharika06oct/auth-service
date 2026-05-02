# demo-android/ — Implementation Plan

## Context

The repo already has `demo-web/`, a TanStack Start + React app that doubles as (a) a design-system playground and (b) a showcase for every authentication flow against the `auth-service` backend. We want a sibling `demo-android/` folder that does the same thing for Android — a runnable Jetpack Compose + Material 3 app demonstrating the same auth flows and a parallel design-system playground, with parallel `AGENTS.md` / `README.md` / `docs/` so future contributors and agents can navigate both demos with the same mental model.

The intended outcome: a self-contained Android Studio project under `demo-android/` that builds with `./gradlew :app:installDevDebug`, talks to a locally running `auth-service`, and renders a playground catalog plus three working auth flows (Email+Password, Phone OTP +91, Google Sign-In).

## Decisions confirmed with user

- **Google Sign-In**: implement **both** Custom Tabs deep-link redirect AND Credential Manager (with ID-token POST). Custom Tabs works against the backend as-is; Credential Manager will be wired but documented as preferred when the backend exposes an ID-token-exchange endpoint. `docs/auth.md` covers both.
- **Observability**: full parity with demo-web — Firebase Analytics + Remote Config + A/B experiments + identity sync + a playground Observability page. Gated by `BuildConfig.OBSERVABILITY_ENABLED`.
- **Auth flows in v1**: Email+Password (sign-in / sign-up / forgot / verify), Phone OTP (+91), Google Sign-In. **TOTP 2FA is out of v1.** Profile screen keeps name-edit + sign-out; no 2FA setup UI. `docs/auth.md` notes 2FA as a v1.5 follow-up.
- **Scope**: full runnable scaffold, not just stubs.

## Scope explicit non-goals

- iOS, Kotlin Multiplatform, Compose Multiplatform.
- Wear OS, Auto, TV.
- Push notifications / FCM.
- Biometric auth.
- TOTP 2FA flows (deferred to v1.5).
- Multi-module Gradle (single `:app` module is sufficient at this size).
- Multi-theme registry (Android collapses to System / Light / Dark + dynamic color).

---

## Tech choices (one-line rationale each)

- **Jetpack Compose + Material 3** — Android-native equivalent of shadcn primitives.
- **Single Activity + Navigation Compose** with type-safe Kotlin Serialization routes.
- **Hilt** for DI — compile-time graph, first-class ViewModel + Navigation integration.
- **Retrofit + OkHttp + Kotlinx Serialization** — mature, interceptor-friendly REST client; better-auth has no Android SDK so we hit the REST endpoints directly.
- **Coroutines + StateFlow + sealed `UiState`** — Repository → ViewModel → Composable layering replaces TanStack Query.
- **Compose state holder `FormState<T>` + `Validator` combinators** — TanStack Form + Zod equivalent (small in-repo utility, no third-party dep).
- **DataStore Preferences** for non-secret prefs; **EncryptedSharedPreferences** for the bearer token (with a documented future migration path to DataStore + Tink AEAD).
- **Credential Manager API** + `play-services-auth` for Google Sign-In; **Custom Tabs** (`androidx.browser`) for the deep-link OAuth fallback.
- **ZXing core** for local QR rendering on the Observability page (no Play Services dep).
- **Coil** for image loading — Compose-native, coroutine-native.
- **Firebase BOM** (Analytics + Remote Config) — same SDKs/concepts as web, just Android bindings.
- **Detekt** for lint + custom rules; **Konsist** (test-time) for layering checks.
- **Gradle Kotlin DSL + version catalog** (`libs.versions.toml`).
- **minSdk 24, targetSdk/compileSdk 35**, AGP 8.7.x, Kotlin 2.1.x, Compose Compiler plugin.

---

## File tree (every file has a one-line purpose)

```
demo-android/
├── AGENTS.md                          # Agent guardrails: playground first, semantic Material tokens, motion presets, FormState rule, runAuthCall rule, run gradle lint+test after changes
├── README.md                          # Setup, env vars, demoed flows, gradle commands, emulator tips, links to docs/
├── .gitignore                         # Standard Android + Gradle ignores
├── .editorconfig                      # 4-space Kotlin, 120-col, final newline
├── build.gradle.kts                   # Root project — plugins from version catalog only
├── settings.gradle.kts                # Includes :app, pluginManagement, dependencyResolutionManagement
├── gradle.properties                  # AndroidX, JVM args, non-transitive R, Compose compiler metrics flags
├── gradlew / gradlew.bat              # Wrapper scripts
├── gradle/
│   ├── libs.versions.toml             # Single source of truth for versions, libraries, plugins
│   └── wrapper/
│       ├── gradle-wrapper.jar
│       └── gradle-wrapper.properties
├── local.properties.example           # sdk.dir + DEV_/PROD_ auth settings + GOOGLE_WEB_CLIENT_ID + FIREBASE_* template
└── docs/
    ├── README.md                      # Index — mirrors demo-web/docs/README.md
    ├── architecture.md                # Stack, package layout, single-Activity, Navigation Compose, provider tree
    ├── auth.md                        # Endpoints, Bearer-token model, runAuthCall, error codes, both Google Sign-In paths, 2FA v1.5 note
    ├── networking.md                  # Repository + StateFlow + UiState pattern (TanStack Query equivalent)
    ├── forms.md                       # FormState<T> + Validator pattern, multi-step rule
    ├── theming.md                     # Material 3 ColorScheme, semantic roles, dynamic color, dark mode
    ├── motion.md                      # MotionPresets, named slots, never-inline rule
    ├── playground.md                  # Page map, conventions, how to add a primitive
    └── observability.md               # Firebase wiring, opt-in flag, identity sync, useFlag/useExperiment

demo-android/app/
├── build.gradle.kts                   # AGP app plugin, Kotlin 2.x, Compose Compiler plugin, Hilt, Serialization, KSP, Detekt, BuildConfig fields
├── proguard-rules.pro                 # Keep rules for Retrofit/Serialization/Hilt
└── src/
    ├── main/
    │   ├── AndroidManifest.xml        # Single launcher activity, INTERNET, Custom Tabs queries, deep-link host for OAuth callback
    │   ├── res/
    │   │   ├── values/strings.xml     # App name, content descriptions
    │   │   ├── values/themes.xml      # Material3.DayNight base; status bar wired to Compose insets
    │   │   ├── values/colors.xml      # Brand seed only
    │   │   ├── values-night/themes.xml# Dark base inheritance
    │   │   ├── drawable/ic_launcher_foreground.xml
    │   │   ├── mipmap-anydpi-v26/ic_launcher.xml + ic_launcher_round.xml  # Adaptive icon
    │   │   └── xml/
    │   │       ├── backup_rules.xml          # Exclude EncryptedSharedPreferences blob
    │   │       └── data_extraction_rules.xml # Android 12+ counterpart
    │   └── java/com/authservice/demo/android/
    │       │
    │       ├── DemoApplication.kt            # @HiltAndroidApp; calls ObservabilityBootstrap on create
    │       ├── MainActivity.kt               # Single Activity. setContent { DemoTheme { MotionProvider { AppNavHost() } } }. Edge-to-edge. Handles OAuth deep-link Intent.
    │       │
    │       ├── di/
    │       │   ├── NetworkModule.kt          # Provides OkHttpClient (interceptors), Retrofit, Json, AuthApi
    │       │   ├── DataStoreModule.kt        # Provides DataStore<Preferences> + EncryptedSharedPreferences-backed TokenStore
    │       │   └── AppModule.kt              # Provides Clock, dispatcher qualifiers, AuthErrorMapper
    │       │
    │       ├── network/
    │       │   ├── AuthApi.kt                # Retrofit interface for every endpoint we hit
    │       │   ├── ApiModels.kt              # @Serializable request/response DTOs
    │       │   ├── AuthEnvelope.kt           # Wrapper { data, error } matching better-auth's response
    │       │   ├── AuthError.kt              # sealed: Network, Http(code, body), Action(code, message)
    │       │   ├── AuthCall.kt               # suspend fun <T> runAuthCall(block): T — unwraps and throws AuthError
    │       │   ├── TenantHeadersInterceptor.kt # Injects X-Forwarded-Host + Origin per request
    │       │   ├── BearerTokenInterceptor.kt # Reads token from TokenStore; persists token from response body / Set-Cookie
    │       │   └── LoggingInterceptor.kt     # OkHttp HttpLoggingInterceptor in debug only
    │       │
    │       ├── data/
    │       │   ├── TokenStore.kt             # EncryptedSharedPreferences-backed token persistence
    │       │   ├── PreferencesStore.kt       # DataStore<Preferences> for themeMode + motionPreset
    │       │   ├── AuthRepository.kt         # Wraps AuthApi for email/password, phone OTP, Google ID-token exchange, sessions
    │       │   └── SessionRepository.kt      # StateFlow<Session?> derived from /get-session; refreshable
    │       │
    │       ├── domain/
    │       │   ├── UiState.kt                # sealed: Idle, Loading, Success(data), Error(throwable)
    │       │   ├── Session.kt                # Domain model (separate from API DTO)
    │       │   ├── PasswordRules.kt          # Constants + isPasswordValid + scoreStrength (port of demo-web constants.ts)
    │       │   └── PhoneNumber.kt            # +91 helpers, formatter, validator
    │       │
    │       ├── theme/
    │       │   ├── Theme.kt                  # @Composable DemoTheme: light/dark/dynamic
    │       │   ├── Color.kt                  # Brand seed + manual fallback ColorSchemes
    │       │   ├── Type.kt                   # Material 3 Typography
    │       │   ├── Shape.kt                  # Material 3 Shapes
    │       │   ├── ThemeMode.kt              # enum ThemeMode { System, Light, Dark } + DataStore persistence
    │       │   └── ThemeController.kt        # Holder for current ThemeMode, exposed via CompositionLocal
    │       │
    │       ├── motion/
    │       │   ├── Motion.kt                 # CompositionLocalProvider; useMotion() Compose hook
    │       │   ├── MotionPresets.kt          # data class with pageEnter, fadeInUp, fadeIn, scaleIn, tabSwitch, listItem(i), otpDigit(i), pressable, ...
    │       │   ├── MotionPresetRegistry.kt   # standard / subtle / playful / none — same names as demo-web
    │       │   └── ReducedMotion.kt          # Auto-selects `none` when system reduced-motion is on
    │       │
    │       ├── ui/
    │       │   ├── nav/
    │       │   │   ├── AppNavHost.kt         # Type-safe NavHost; AnimatedContent + LocalMotion for transitions; auth-required guard
    │       │   │   ├── Destinations.kt       # @Serializable Login, Dashboard, Profile, Security, Playground, Playground.Page(slug)
    │       │   │   └── AuthGuard.kt          # Composable redirecting unauthenticated users to Login (mirrors web `beforeLoad`)
    │       │   │
    │       │   ├── components/
    │       │   │   ├── OtpInputField.kt      # Single BasicTextField + visualTransformation rendering 6 cells; paste + backspace handled
    │       │   │   ├── PasswordStrengthBar.kt# LinearProgressIndicator + zone colors
    │       │   │   ├── LabeledTextField.kt   # OutlinedTextField + leading icon + supportingText + error plumbing
    │       │   │   ├── SectionHeader.kt      # Typography wrapper for playground sections
    │       │   │   ├── CountdownText.kt      # rememberCountdown(60) + display helper for OTP resend
    │       │   │   └── ErrorSnackbarHost.kt  # Centralized SnackbarHostState
    │       │   │
    │       │   ├── auth/
    │       │   │   ├── LoginScreen.kt        # Tabs (Email / Phone / Google) — TabRow + AnimatedContent w/ motion.tabSwitch
    │       │   │   ├── EmailPasswordForm.kt  # signin/signup/forgot mode-dependent schema (parallels EmailPasswordForm.tsx)
    │       │   │   ├── PhoneOtpForm.kt       # Two-step (phone → code) + 60s resend
    │       │   │   ├── GoogleSignInButton.kt # CredentialManager.getCredential() primary; Custom Tabs fallback toggle
    │       │   │   ├── CustomTabsOAuthLauncher.kt # Helper that opens /api/auth/sign-in/google in CustomTabsIntent + handles deep-link callback
    │       │   │   └── VerifyEmailPanel.kt   # Shown when EMAIL_NOT_VERIFIED is returned
    │       │   │
    │       │   ├── auth/vm/
    │       │   │   ├── EmailPasswordViewModel.kt # @HiltViewModel; wraps AuthRepository; UiState
    │       │   │   ├── PhoneOtpViewModel.kt
    │       │   │   ├── GoogleSignInViewModel.kt  # Owns CredentialManager flow + Custom Tabs fallback orchestration
    │       │   │   └── SessionActionsViewModel.kt# signOut + revokeOtherSessions
    │       │   │
    │       │   ├── dashboard/
    │       │   │   ├── DashboardScreen.kt    # Session info, org membership LazyColumn
    │       │   │   └── DashboardViewModel.kt
    │       │   │
    │       │   ├── profile/
    │       │   │   ├── ProfileScreen.kt      # Name edit, sign out (no 2FA in v1)
    │       │   │   └── ProfileViewModel.kt
    │       │   │
    │       │   ├── security/
    │       │   │   ├── SecurityScreen.kt     # Active sessions list + revoke other sessions
    │       │   │   └── SecurityViewModel.kt
    │       │   │
    │       │   ├── playground/
    │       │   │   ├── PlaygroundScaffold.kt # NavigationRail (≥600dp) / ModalNavigationDrawer (<600dp); inner NavHost
    │       │   │   ├── PlaygroundIndex.kt    # Hub w/ section cards
    │       │   │   ├── pages/
    │       │   │   │   ├── TypographyPage.kt # Material 3 type scale: Display / Headline / Title / Body / Label
    │       │   │   │   ├── ColorsPage.kt     # Every ColorScheme role swatch
    │       │   │   │   ├── ComponentsPage.kt # Button variants, IconButton, Chip, Badge, Avatar, Switch, Slider, Tabs, Divider
    │       │   │   │   ├── FormsPage.kt      # TextField variants, Dropdown, Checkbox, RadioButton, Switch, composed FormState example
    │       │   │   │   ├── FeedbackPage.kt   # Snackbar, BannerAlert, CircularProgressIndicator, LinearProgressIndicator, Skeleton shimmer
    │       │   │   │   ├── OverlaysPage.kt   # AlertDialog, BasicAlertDialog, ModalBottomSheet, DropdownMenu, Tooltip
    │       │   │   │   ├── DataPage.kt       # ListItem rows, ExpandableCard, DataTable-style LazyColumn
    │       │   │   │   ├── PatternsPage.kt   # Login-style hero, Dashboard KPI grid, Activity feed, FAQ accordions
    │       │   │   │   ├── MotionPage.kt     # Side-by-side demo of every named MotionPreset slot
    │       │   │   │   └── ObservabilityPage.kt # Analytics tester, Remote Config viewer, A/B experiment harness
    │       │   │   └── components/
    │       │   │       ├── PlaygroundSection.kt # Card + header + description for catalog entries
    │       │   │       └── SwatchTile.kt
    │       │   │
    │       │   └── form/
    │       │       ├── FormState.kt          # value, errors, canSubmit, isSubmitting; remember + rememberSaveable variants
    │       │       ├── Validator.kt          # required, email, min, refine — Zod stand-in
    │       │       └── rememberFormState.kt  # Compose factory mirroring useForm
    │       │
    │       └── observability/
    │           ├── FirebaseInit.kt           # Lazy init for Analytics + RemoteConfig (no-op when disabled)
    │           ├── ObservabilityBootstrap.kt # NavController screen_view subscription, Remote Config fetchAndActivate
    │           ├── Analytics.kt              # logEvent + setUserId + setUserProperty wrappers
    │           ├── RememberFlag.kt           # @Composable rememberFlag(key, default): Boolean
    │           ├── RememberExperiment.kt     # rememberExperiment(key, variants, default); logs experiment_exposure once
    │           └── IdentitySync.kt           # Observes SessionRepository → setUserId + properties + refetchRemoteConfig
    │
    ├── test/java/com/authservice/demo/android/
    │   ├── domain/PasswordRulesTest.kt
    │   ├── domain/PhoneNumberTest.kt
    │   ├── network/AuthCallTest.kt           # MockWebServer — verifies envelope unwrap + AuthError mapping
    │   └── ui/form/FormStateTest.kt
    │
    └── androidTest/java/com/authservice/demo/android/
        ├── ui/auth/EmailPasswordFormTest.kt  # Compose UI test against MockWebServer
        └── ui/playground/PlaygroundNavTest.kt# Smoke test of every playground sub-page
```

**Approx counts**: ~50 Kotlin source files, 9 docs, plus Gradle/manifest/resources.

---

## Per-area design notes

### Gradle setup

`gradle/libs.versions.toml` is the single version source. Pinned (illustrative):

- `agp = "8.7.x"`, `kotlin = "2.1.x"`, `compose-bom = "2025.x"`, `hilt = "2.55"`, `retrofit = "2.11"`, `okhttp = "4.12"`, `serialization = "1.7"`, `coil = "2.7"`, `datastore = "1.1"`, `security-crypto = "1.1.0-alpha07"`, `credentials = "1.3"`, `play-services-auth = "21.x"`, `nav-compose = "2.8.x"`, `lifecycle = "2.8.x"`, `zxing-core = "3.5.3"`, `firebase-bom = "33.x"`, `androidx-browser = "1.8"`.

Plugins in `app/build.gradle.kts`: `com.android.application`, `org.jetbrains.kotlin.android`, `org.jetbrains.kotlin.plugin.compose`, `org.jetbrains.kotlin.plugin.serialization`, `com.google.devtools.ksp`, `com.google.dagger.hilt.android`, `com.google.gms.google-services` (gated by Firebase enablement).

`BuildConfig` fields surfaced from `local.properties` / env: `AUTH_BASE_URL`, `OBSERVABILITY_ENABLED`, `GOOGLE_WEB_CLIENT_ID`. The `dev`/`prod` flavors can override them with `DEV_*` and `PROD_*` values.

### Networking pattern (the TanStack Query equivalent)

No Query-clone library. Document the layering in `docs/networking.md`:

1. **Retrofit `AuthApi`** — `suspend` functions returning `AuthEnvelope<T>`.
2. **`runAuthCall`** — unwraps `{ data, error }`; throws `AuthError.Action(code, message)` for envelope errors, maps IO/HTTP failures to `AuthError.Network` / `AuthError.Http`. Same name + semantics as demo-web.
3. **Repositories** — coroutine functions returning `T` (throwing on failure) plus `Flow<T>` for reactive bits like `SessionRepository.session: StateFlow<Session?>`.
4. **ViewModels** — own `MutableStateFlow<UiState<T>>`. `viewModelScope.launch { _state.value = Loading; runCatching { repo.x() }.fold(...) }`. Mirrors `useMutation`'s `isPending` / `isError` / `isSuccess`.
5. **Composables** — `collectAsStateWithLifecycle()` + branch on `UiState`.

"Query invalidation" → ViewModel calls `sessionRepo.refresh()`. Document this mapping explicitly.

Error toasting: a `SnackbarHostState` lives at the scaffold root; ViewModels emit `Channel<UiEvent>`; Composables consume in a `LaunchedEffect`. Never catch-and-toast in click handlers.

### Forms (TanStack Form + Zod equivalent)

Smallest thing that preserves demo-web's rules:

```kotlin
class FormState<T>(initial: T, private val schema: (T) -> Map<String, List<String>>) {
    var value by mutableStateOf(initial); private set
    val errors: Map<String, List<String>> by derivedStateOf { schema(value) }
    val canSubmit by derivedStateOf { errors.isEmpty() }
    var isSubmitting by mutableStateOf(false); private set
    fun update(transform: (T) -> T) { value = transform(value) }
    suspend fun submit(action: suspend (T) -> Unit) { /* gate, set flags, run */ }
}
```

`Validator` is a small combinator file (`required`, `email`, `min`, `refine`) returning `Map<String, List<String>>`. `rememberFormState()` is the entry point (parallels `useForm`). One `FormState` per step — multi-step rule preserved.

### Theming

`DemoTheme` resolves `ThemeMode` from DataStore:

- `Build.VERSION.SDK_INT >= S` → `dynamicLightColorScheme` / `dynamicDarkColorScheme`.
- Else → manual brand-seed-derived fallbacks in `Color.kt`.
- `system` mode honors `isSystemInDarkTheme()`.

Semantic-token discipline mirrors demo-web. Components consume `MaterialTheme.colorScheme.primary`, `onPrimary`, `surface`, `surfaceVariant`, `onSurfaceVariant`, etc. Never raw `Color(0xFF...)` in themeable UI. Documented exceptions: brand illustrations, password-strength bar zones.

Themes registry collapses to `ThemeMode { System, Light, Dark }`. `theming.md` explains why Android doesn't replicate demo-web's multi-theme registry.

### Motion

`MotionPresets` data class holds every named slot. Names match demo-web 1:1 to minimize cross-doc cognitive load: `pageEnter`, `fadeInUp`, `fadeInDown`, `fadeIn`, `scaleIn`, `tabSwitch`, `tabTitle`, `formSwitch`, `cardContainer`/`cardItem`, `listItem(index)`, `heroItem(delay)`, `otpDigit(index)`, `pressable`, `qrReveal`, `scaleReveal`. Each slot returns whichever Compose shape fits — `EnterTransition`, `ExitTransition`, `ContentTransform`, or `AnimationSpec<Float>`.

Four registry entries — `standard`, `subtle`, `playful`, `none` — same as web. `ReducedMotion` auto-selects `none` when system reduced-motion is on; user override persisted in DataStore.

The "never inline `tween`/`spring`" rule is the load-bearing convention. Documented in `motion.md`.

### Authentication flows — Android specifics

- **Email/password** — straightforward Retrofit calls. `EMAIL_NOT_VERIFIED` branches to `VerifyEmailPanel`. `INVALID_EMAIL_OR_PASSWORD` → optional auto-signup fallback (matches web).
- **Phone OTP** — `OtpInputField` is a single `BasicTextField` + `VisualTransformation` rendering 6 cells. Per-digit `TextField`s have known IME bugs; the visual-transformation approach handles soft keyboard + paste correctly in ~80 lines. Resend countdown via `rememberCountdown(60)`.
- **Google Sign-In — both paths**:
  - **Primary: Credential Manager** — `CredentialManager.getCredential()` with `GetGoogleIdOption.Builder().setServerClientId(BuildConfig.GOOGLE_WEB_CLIENT_ID).build()`. The returned `GoogleIdTokenCredential.idToken` is POSTed to a backend ID-token-exchange endpoint. `auth.md` documents the contract the backend should expose: `POST /api/auth/sign-in/google/id-token { idToken }`.
  - **Fallback: Custom Tabs deep-link** — launches `<AUTH_BASE_URL>/api/auth/sign-in/google?callbackURL=authdemo://oauth-callback` in a `CustomTabsIntent`. The activity registers an intent filter for `authdemo://oauth-callback` and parses the redirected URL for the session token. Works against the existing backend untouched.
  - `GoogleSignInViewModel` orchestrates: tries Credential Manager first; on `NoCredentialException` or backend rejection, surfaces a "Sign in with browser" option that triggers the Custom Tabs path.

### Token storage

`EncryptedSharedPreferences` for the bearer token. `data.md` flags Android 14 deprecation noise and notes the migration path: DataStore + Tink AEAD. `BearerTokenInterceptor` reads on every outbound request and persists any new token from response body / Set-Cookie.

### Playground

`PlaygroundScaffold.kt` adapts to window size class:

- `WindowWidthSizeClass.Medium+` → permanent `NavigationRail`.
- Below Medium → `ModalNavigationDrawer` opened from a top-bar icon.

Inner `NavHost` for sub-pages enables deep linking: `authdemo://playground/components`. Each sub-page is a self-contained scrollable `Column` of `PlaygroundSection` cards.

`MotionPage.kt` is one new page Android needs that web doesn't — animations matter more in a native shell. Side-by-side demo of every preset slot earns its keep.

### Observability

Gated by `BuildConfig.OBSERVABILITY_ENABLED`. When enabled:

- `FirebaseAnalytics.getInstance(context)` lazy-initialized on first use.
- `ObservabilityBootstrap` adds a `NavController.OnDestinationChangedListener` logging `screen_view`.
- `RememberFlag` reads `FirebaseRemoteConfig.getInstance().getBoolean(key)` after `fetchAndActivate()`.
- `RememberExperiment` mirrors `useExperiment` 1:1 — exposes variant; logs `experiment_exposure` once per composition.
- `IdentitySync` collects `SessionRepository.session` → `setUserId` / `setUserProperty(is_authenticated, has_phone)`.

Convention "experiment ID = Remote Config key, variants encoded as a string param" preserved verbatim from web.

---

## Critical files to write first (cascade order)

1. [demo-android/gradle/libs.versions.toml](demo-android/gradle/libs.versions.toml) — version catalog drives everything else.
2. [demo-android/app/build.gradle.kts](demo-android/app/build.gradle.kts) — module config + BuildConfig fields.
3. [demo-android/app/src/main/java/com/authservice/demo/android/network/AuthApi.kt](demo-android/app/src/main/java/com/authservice/demo/android/network/AuthApi.kt) — REST contract.
4. [demo-android/app/src/main/java/com/authservice/demo/android/network/AuthCall.kt](demo-android/app/src/main/java/com/authservice/demo/android/network/AuthCall.kt) — error envelope handling.
5. [demo-android/app/src/main/java/com/authservice/demo/android/ui/nav/AppNavHost.kt](demo-android/app/src/main/java/com/authservice/demo/android/ui/nav/AppNavHost.kt) — navigation skeleton everything else hangs off.

---

## Verification

Bootstrap and run:

```bash
cd demo-android
cp local.properties.example local.properties
# Set sdk.dir, DEV_AUTH_BASE_URL=http://10.0.2.2:4000, GOOGLE_WEB_CLIENT_ID
./gradlew :app:installDevDebug
adb shell am start -n com.authservice.demo.android/.MainActivity
```

Backend connectivity: with `auth-service` running on host port 4000, the emulator reaches it via `10.0.2.2:4000`. `TenantHeadersInterceptor` injects `X-Forwarded-Host: 10.0.2.2:4000` + `Origin: http://10.0.2.2:4000`. Add `10.0.2.2:4000` to the auth-service's `trustedOrigins` env when testing.

Tests + checks:

```bash
./gradlew :app:testDevDebugUnitTest          # unit tests (MockWebServer, FormState, validators)
./gradlew :app:connectedDebugAndroidTest     # instrumented Compose UI tests (needs emulator)
./gradlew :app:lint :app:detekt              # static analysis
```

End-to-end smoke (manual):
1. Start `auth-service` locally on port 4000.
2. Launch app. Land on Login.
3. Email tab: sign up with a fresh email → land on Dashboard. Sign out.
4. Phone tab: enter `+919999999999`, hit send, copy the dev-mode OTP from `auth-service` logs, verify → land on Dashboard.
5. Google tab: tap → Credential Manager picker (if a Google account is on the emulator) OR Custom Tabs fallback → land on Dashboard.
6. Open Profile → edit name → save. Open Security → revoke other sessions.
7. Open Playground → walk every sub-page. Confirm theme toggle works (System/Light/Dark) and dynamic color is applied on Android 12+.

`AGENTS.md` mandates running `./gradlew :app:lint :app:detekt :app:testDevDebugUnitTest` after substantive changes (Android equivalent of demo-web's `npm run typecheck`).