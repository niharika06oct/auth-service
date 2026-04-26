# Architecture

`demo-android` is a single-Activity, single-module Jetpack Compose app. Every screen is a Composable inside a type-safe Navigation Compose graph, every dependency is provided by Hilt, and every external interaction (network, persistence, OAuth) is mediated through small, testable abstractions.

## Stack

| Concern | Library | Why |
|---|---|---|
| UI | Jetpack Compose + Material 3 | Android-native equivalent of shadcn/Radix |
| Navigation | Navigation Compose with type-safe `@Serializable` routes | First-class Compose integration; compile-time route safety |
| DI | Hilt + Hilt Navigation Compose | Compile-time graph; `hiltViewModel()` is one line |
| Async | Kotlin Coroutines + Flow + StateFlow | Idiomatic; cancellation-aware |
| HTTP | Retrofit + OkHttp + Kotlinx Serialization | Mature; interceptor-friendly; works with the better-auth REST surface as-is |
| Persistence | DataStore Preferences (non-secret) + EncryptedSharedPreferences (token) | DataStore for theme/motion prefs; ESP for the bearer token |
| Images | Coil (Compose) | Coroutine-native, small surface |
| OAuth | Credential Manager + AndroidX Browser (Custom Tabs) | Modern Google Sign-In path + deep-link fallback |
| QR | ZXing core | Local QR rendering, no Play Services dep |
| Analytics | Firebase BOM (Analytics, Remote Config) | Same SDKs/concepts as `demo-web/`, Android bindings |
| Static analysis | Detekt + Android Lint | Catches style + architectural issues |

Versions live in `gradle/libs.versions.toml`. Don't pin elsewhere.

## Package layout

```
com.authservice.demo.android
├── di/                   # Hilt modules (NetworkModule, DataStoreModule, AppModule)
├── network/              # Retrofit interface, DTOs, AuthCall, interceptors
├── data/                 # TokenStore, repositories
├── domain/               # UiState, Session, PasswordRules, PhoneNumber
├── theme/                # ColorScheme, Typography, ThemeMode, ThemeController
├── motion/               # MotionPresets, registry, ReducedMotion
├── ui/
│   ├── nav/              # AppNavHost, Destinations, AuthGuard
│   ├── components/       # OtpInputField, LabeledTextField, etc.
│   ├── auth/             # LoginScreen, *Form, *ViewModel
│   ├── dashboard/        # DashboardScreen, DashboardViewModel
│   ├── profile/          # ProfileScreen, ProfileViewModel
│   ├── security/         # SecurityScreen, SecurityViewModel
│   ├── playground/       # PlaygroundScaffold + pages
│   └── form/             # FormState, Validator, rememberFormState
└── observability/        # Firebase + RememberFlag + RememberExperiment + IdentitySync
```

## Single Activity

There is exactly one Activity: `MainActivity`. It:

1. Calls `enableEdgeToEdge()` for modern insets behavior.
2. Sets the content tree:

   ```
   DemoTheme {
       MotionProvider {
           AppNavHost(navController)
       }
   }
   ```

3. Handles inbound deep-link `Intent`s for OAuth callbacks (`authdemo://oauth-callback?...`) by forwarding them to `CustomTabsOAuthLauncher`'s pending continuation.

New screens never create new activities — they add a `Destination` and a `composable<...>` block to `AppNavHost`.

## Provider tree

The composition root of every visible pixel:

```
HiltAndroidApp                    -- DI graph
    └── MainActivity              -- single Activity, edge-to-edge
        └── DemoTheme             -- MaterialTheme(colorScheme, typography, shapes)
            └── MotionProvider    -- CompositionLocalProvider<MotionPresets>
                └── AppNavHost    -- NavController + animated composable destinations
                    └── Screen    -- collectAsStateWithLifecycle from a hiltViewModel()
```

## Navigation

`AppNavHost` is a single `NavHost` whose destinations are `@Serializable` data classes/objects in `Destinations.kt`. Type-safe routing means:

- `navController.navigate(Destination.Dashboard)` instead of string concatenation.
- Each `composable<Destination.X>` block is a Composable wired to a `hiltViewModel<XViewModel>()`.
- Animations come from `LocalMotion.current.pageEnter` (and friends), spread via `enterTransition`, `exitTransition`, etc.

Auth-required destinations are wrapped in `AuthGuard { ... }`, which collects `SessionRepository.session` and routes to `Login` if `null`. This is the Android equivalent of `demo-web`'s `beforeLoad` redirect.

## Build configuration

- **min/target/compile SDK**: 24 / 35 / 35
- **JVM target**: 17
- **Compose Compiler**: provided by the Kotlin 2.x Compose Compiler plugin
- **Build types**: `debug` (default), `release` (minifyEnabled, R8)
- **BuildConfig fields** (read from `local.properties`):
  - `AUTH_BASE_URL` — used by `NetworkModule`
  - `OBSERVABILITY_ENABLED` — gates Firebase
  - `GOOGLE_WEB_CLIENT_ID` — server client ID for Credential Manager
- **Pre-build** the `:app` module reads `local.properties` and surfaces those values into `BuildConfig`.

## What lives outside this folder

- The auth-service backend (`/src` at the repo root) is treated as an opaque HTTP API. We don't import its types.
- The `demo-web` project is not a dependency. The two demos share concepts but not code.
- The Gradle wrapper inside `demo-android/` is independent of any wrapper at the repo root.
