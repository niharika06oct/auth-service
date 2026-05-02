# demo-android

A Jetpack Compose + Material 3 demo app that mirrors `demo-web/` for Android. It showcases:

- A **design-system playground** at `Playground` covering typography, colors, components, forms, feedback, overlays, data, patterns, motion, and observability.
- Three **authentication flows** against the local `auth-service`:
  - Email + Password (sign-in / sign-up / forgot / verify)
  - Phone OTP (Indian +91, 6-digit code, 60s resend)
  - Google Sign-In via Credential Manager (with a Custom Tabs deep-link fallback)
- Authenticated screens: **Dashboard**, **Profile**, **Security**.
- Optional **Firebase observability** (Analytics, Remote Config, A/B experiments) gated by a `BuildConfig` flag.

This project is the Android counterpart to `demo-web/`. See [docs/README.md](docs/README.md) for the documentation index, and [AGENTS.md](AGENTS.md) for agent conventions.

## Requirements

- **JDK 17+** (Android Gradle Plugin 8.7+ requires it)
- **Android SDK** with `compileSdk = 35`, command-line tools installed
- **Android Studio Ladybug (2024.2)** or newer is recommended
- An **emulator or physical device** running Android API 24+ (dynamic color demo needs API 31+)
- `auth-service` running locally on `http://localhost:4000` (the emulator reaches this as `http://10.0.2.2:4000`)

## Setup

```bash
# From the repo root
cd demo-android
cp local.properties.example local.properties
```

Edit `local.properties`:

```properties
sdk.dir=/Users/<you>/Library/Android/sdk

# Where the dev flavor can reach the local auth-service.
DEV_AUTH_BASE_URL=http://10.0.2.2:4000

# Production API base URL, required for prod APK builds.
PROD_AUTH_BASE_URL=

# Google Sign-In (optional). Web client ID from your Google Cloud OAuth credentials.
GOOGLE_WEB_CLIENT_ID=

# Firebase observability (optional). Enables Analytics + Remote Config + A/B harness.
OBSERVABILITY_ENABLED=false
```

Make sure `auth-service` `trustedOrigins` env includes `http://10.0.2.2:4000` when testing from the emulator.

## Build & run

```bash
./gradlew :app:installDevDebug
adb shell am start -n com.authservice.demo.android/.MainActivity
```

Or from Android Studio: open the `demo-android/` folder as a project, sync Gradle, run the `app` configuration.

## Demoed flows

| Flow | Where | Notes |
|---|---|---|
| Email + Password | `Login` → Email tab | Sign-up / sign-in / forgot password / verify email |
| Phone OTP | `Login` → Phone tab | `+91 6-9 XXXXXXXXX` E.164, 6-digit OTP, 60s resend countdown |
| Google Sign-In | `Login` → Google tab | Credential Manager (primary) + Custom Tabs deep-link (fallback) |
| Session view | `Dashboard` | User info, org memberships, sign out |
| Profile | `Profile` | Edit display name, sign out |
| Sessions | `Security` | List active sessions, revoke other sessions |
| Playground | `Playground` | Design-system catalog, 10 sub-pages |

> 2FA / TOTP is intentionally out of v1. See [docs/auth.md](docs/auth.md#future-work).

## Project layout

```
demo-android/
├── app/                       # Single :app module
│   └── src/main/java/com/authservice/demo/android/
│       ├── di/                # Hilt modules
│       ├── network/           # Retrofit AuthApi + interceptors + AuthCall
│       ├── data/              # TokenStore, repositories
│       ├── domain/            # UiState, Session, validation rules
│       ├── theme/             # Material 3 ColorScheme, Typography, ThemeMode
│       ├── motion/            # MotionPresets, registry, ReducedMotion
│       ├── ui/
│       │   ├── nav/           # Type-safe Navigation Compose
│       │   ├── components/    # Cross-feature reusables
│       │   ├── auth/          # Login flows + ViewModels
│       │   ├── dashboard/     # Dashboard
│       │   ├── profile/       # Profile
│       │   ├── security/      # Sessions
│       │   ├── playground/    # Design-system catalog
│       │   └── form/          # FormState + Validator
│       └── observability/     # Firebase Analytics + Remote Config + A/B
└── docs/                      # Architecture, auth, networking, forms, theming, motion, playground, observability
```

## Useful commands

```bash
./gradlew :app:installDevDebug               # Build + install dev debug
./gradlew :app:testDevDebugUnitTest          # JVM unit tests (MockWebServer + FormState)
./gradlew :app:connectedDebugAndroidTest     # Compose UI tests (needs running device/emulator)
./gradlew :app:lint                          # Android Lint
./gradlew :app:detekt                        # Detekt static analysis
./gradlew :app:assembleProdRelease           # Production release APK (unsigned by default)
```

`AGENTS.md` mandates running `./gradlew :app:lint :app:detekt :app:testDevDebugUnitTest` after substantive changes — it is the Android counterpart of `demo-web`'s `npm run typecheck`.

## Documentation

- [docs/architecture.md](docs/architecture.md) — Stack, package layout, single-Activity, provider tree
- [docs/auth.md](docs/auth.md) — Endpoints, Bearer token model, runAuthCall, error codes, Google Sign-In paths
- [docs/networking.md](docs/networking.md) — Repository → ViewModel → UiState pattern
- [docs/forms.md](docs/forms.md) — FormState + Validator
- [docs/theming.md](docs/theming.md) — Material 3 + dynamic color
- [docs/motion.md](docs/motion.md) — MotionPresets and the never-inline rule
- [docs/playground.md](docs/playground.md) — Catalog conventions, page map
- [docs/observability.md](docs/observability.md) — Firebase wiring, identity sync, useFlag/useExperiment

## License

Same as the parent repository.
