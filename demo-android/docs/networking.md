# Networking

`demo-web` uses TanStack Query — `useQuery`, `useMutation`, query keys, `invalidateQueries`. Android has no equivalent library and doesn't need one. The same lifecycle states (`isPending`, `isError`, `isSuccess`, `data`) emerge naturally from a Repository → ViewModel → `UiState` layering.

## The pattern

```
Composable               -- collectAsStateWithLifecycle()
   ↑ StateFlow<UiState<T>>
ViewModel                -- viewModelScope.launch { runCatching { repo.x() } }
   ↑ suspend fun
Repository               -- runAuthCall { api.x(...) }
   ↑ suspend fun returning AuthEnvelope<T>
Retrofit AuthApi         -- the wire
```

### `UiState`

```kotlin
sealed interface UiState<out T> {
    data object Idle : UiState<Nothing>
    data object Loading : UiState<Nothing>
    data class Success<T>(val data: T) : UiState<T>
    data class Error(val cause: Throwable) : UiState<Nothing>
}
```

`Idle | Loading | Success | Error` covers what TanStack Query's `status` does. Use `Idle` for "nothing requested yet" and `Loading` only while a request is in flight.

### Repositories

Repositories are thin facades over the Retrofit interface, with two responsibilities:

1. Convert `AuthEnvelope<T>` to `T` (or throw `AuthError`) via `runAuthCall`.
2. Hold any small in-memory state needed across screens (e.g. `SessionRepository.session: StateFlow<Session?>`).

Repositories return `T` and throw on failure. They never return `Result<T>` — that just shifts the burden up.

### ViewModels

```kotlin
@HiltViewModel
class EmailPasswordViewModel @Inject constructor(
    private val auth: AuthRepository,
) : ViewModel() {
    private val _state = MutableStateFlow<UiState<Session>>(UiState.Idle)
    val state: StateFlow<UiState<Session>> = _state.asStateFlow()

    fun signIn(email: String, password: String) {
        if (_state.value is UiState.Loading) return
        viewModelScope.launch {
            _state.value = UiState.Loading
            runCatching { auth.signInEmail(email, password) }
                .onSuccess { _state.value = UiState.Success(it) }
                .onFailure { _state.value = UiState.Error(it) }
        }
    }
}
```

Notes:

- The early-return on `Loading` avoids parallel duplicates the way TanStack Query's `mutationKey` would.
- We don't model `isFetching`. The `Loading` state covers it.

### Composables

```kotlin
val state by viewModel.state.collectAsStateWithLifecycle()
when (val s = state) {
    UiState.Idle -> { /* form input */ }
    UiState.Loading -> { CircularProgressIndicator() }
    is UiState.Success -> { /* navigate or render */ }
    is UiState.Error -> { /* surface via Snackbar from a LaunchedEffect, retry button */ }
}
```

## Reads vs writes

| TanStack Query concept | Android analogue |
|---|---|
| `useQuery(['auth', 'session'])` | `SessionRepository.session: StateFlow<Session?>` collected in a screen |
| `useMutation(...)` | A function on a `*ViewModel` mutating a `StateFlow<UiState<T>>` |
| `queryClient.invalidateQueries({ queryKey: ['auth', 'sessions'] })` | `sessionRepo.refresh()` re-fetches and re-emits |
| `staleTime / gcTime` | Whatever the `StateFlow` keeps in memory (none on Android by design) |
| `refetchOnWindowFocus` | Compose `LifecycleEventEffect(ON_RESUME) { repo.refresh() }` if you want it |

## Error handling rule

Wrap every auth-service call in `runAuthCall`. Don't `try/catch` at the click site. Surface failures via a central `Channel<UiEvent>` that the screen consumes in a `LaunchedEffect`:

```kotlin
LaunchedEffect(Unit) {
    viewModel.events.collect { event ->
        if (event is UiEvent.ShowError) snackbarHostState.showSnackbar(event.message)
    }
}
```

This is the `toastAuthError(err, title)` rule from `demo-web`.

## Cancellation

Use `viewModelScope` for view-scoped work. Repositories don't own scopes; they accept the caller's `CoroutineScope` implicitly via the `suspend` boundary. If a Composable navigates away mid-request, the structured concurrency cancellation propagates through the suspend chain into OkHttp, which cancels the in-flight call.

## Testing

- Unit-test repositories with [MockWebServer](https://github.com/square/okhttp/tree/master/mockwebserver) (`network/AuthCallTest.kt`).
- Unit-test ViewModels with `kotlinx-coroutines-test` and a fake Repository.
- Compose UI tests stub the ViewModel via Hilt's test utilities (or simply pass a real ViewModel backed by a fake repo).
