package com.authservice.demo.android.theme

import androidx.compose.runtime.compositionLocalOf
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.authservice.demo.android.data.PreferencesStore
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import javax.inject.Inject

/**
 * Owns the [ThemeMode] selection and persists it through [PreferencesStore]. Surfaced to
 * Composables via [LocalThemeController] (set in `MainActivity`), or directly via `hiltViewModel()`
 * where appropriate.
 */
@HiltViewModel
class ThemeController @Inject constructor(
    private val prefs: PreferencesStore,
) : ViewModel() {
    val mode: StateFlow<ThemeMode> = prefs.themeMode.stateIn(
        scope = viewModelScope,
        started = SharingStarted.Eagerly,
        initialValue = ThemeMode.System,
    )

    val preset: StateFlow<DesignPreset> = prefs.designPreset.stateIn(
        scope = viewModelScope,
        started = SharingStarted.Eagerly,
        initialValue = DesignPreset.GooglePay,
    )

    fun setMode(mode: ThemeMode) {
        viewModelScope.launch { prefs.setThemeMode(mode) }
    }

    fun setPreset(preset: DesignPreset) {
        viewModelScope.launch { prefs.setDesignPreset(preset) }
    }
}

/**
 * CompositionLocal so screens (like Profile / playground theme switcher) can mutate the mode
 * without taking a ViewModel dependency.
 */
val LocalThemeController = compositionLocalOf<ThemeController?> { null }
