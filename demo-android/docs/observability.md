# Observability

The Android demo wires the same Firebase trio that `demo-web` uses: **Analytics**, **Remote Config**, and **A/B experiments** built on top of Remote Config. The wiring is opt-in via `BuildConfig.OBSERVABILITY_ENABLED` so a fresh checkout works without a Firebase project.

## Toggle

Set `OBSERVABILITY_ENABLED=true` in `local.properties` and drop a `google-services.json` in `app/`. Without those, every observability call becomes a no-op — `FirebaseAnalytics` is never instantiated, `RememberFlag` returns the supplied default, `RememberExperiment` returns the default variant.

## Surface

```
observability/
├── FirebaseInit.kt           Lazy initializers gated by the BuildConfig flag
├── ObservabilityBootstrap.kt One-shot wiring called from MainActivity
├── Analytics.kt              logEvent, setUserId, setUserProperty wrappers
├── RememberFlag.kt           @Composable rememberFlag(key, default): T
├── RememberExperiment.kt     @Composable rememberExperiment(key, variants, default)
└── IdentitySync.kt           Observes SessionRepository -> Analytics user id/props
```

## Bootstrap

`MainActivity.onCreate()` calls `ObservabilityBootstrap.start(application, navController)` exactly once. That:

1. Initializes `FirebaseAnalytics` (lazy first call).
2. Subscribes a `NavController.OnDestinationChangedListener` that logs a `screen_view` event.
3. Kicks off `FirebaseRemoteConfig.fetchAndActivate()` with sane defaults.

When the toggle is off, `start()` returns immediately.

## Logging events

```kotlin
import com.authservice.demo.android.observability.Analytics

Analytics.logEvent("checkout_started", bundleOf("plan" to "pro"))
```

`Analytics.logEvent` no-ops when observability is disabled.

## Feature flags

```kotlin
val showBanner = rememberFlag(key = "promo_banner_enabled", default = false)
if (showBanner) BannerAlert(...)
```

`rememberFlag` reads `RemoteConfig.getInstance().getBoolean(key)` (or the typed equivalent) only after the initial `fetchAndActivate()` resolves; until then it returns `default`. Subsequent `fetchAndActivate()` calls invalidate the read and re-emit.

Supported types out of the box: `Boolean`, `Long`, `Double`, `String`. Add overloads for richer types as needed.

## A/B experiments

```kotlin
rememberExperiment(
    id = "login_layout_v2",
    default = "control",
    variants = mapOf(
        "control" to { ClassicLoginHero() },
        "v2"      to { CompactLoginHero() },
    ),
)
```

Semantics borrowed verbatim from `demo-web/docs/observability.md`:

- Experiment ID is a Remote Config parameter key.
- Variants are encoded as a `String` parameter value matching the keys in the `variants` map.
- The chosen variant fires `experiment_exposure` once per Composition.
- Use `Analytics.logEvent("experiment_conversion", bundleOf("experiment_id" to id, "variant" to variant))` at conversion points.

## Identity sync

`IdentitySync` collects `SessionRepository.session` and:

- On non-null session: `setUserId(user.id)`, `setUserProperty("is_authenticated", "true")`, `setUserProperty("has_phone", phone != null)`. Then `RemoteConfig.fetchAndActivate()` so flags can be targeted by the new identity.
- On null session: `setUserId(null)` and clear auth-related user properties. Anonymous `client_id` is preserved by Analytics for device stitching.

`IdentitySync` is started inside `MainActivity` next to the bootstrap call.

## Privacy & ad blockers

The Android Firebase SDKs talk to Google endpoints over HTTPS. They are not blocked by browser-style ad blockers, but corporate VPNs / firewalls may. Treat any analytics signal as "best-effort, not authoritative" — same caveat as the web demo.

We do not capture user-typed input. Only structured event names and parameters appear in Analytics.

## Extending

- New event names: just call `Analytics.logEvent("name", bundle)`. Keep names `snake_case`, ≤40 chars, parameter keys `snake_case`.
- New flags: add a Remote Config parameter in the Firebase Console with the `default` matching the code site.
- New experiments: add the Remote Config parameter, set up an A/B Testing experiment in the Firebase Console targeting that parameter, and call `rememberExperiment(...)` at the variant boundary.
