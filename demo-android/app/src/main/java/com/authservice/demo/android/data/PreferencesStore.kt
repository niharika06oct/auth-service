package com.authservice.demo.android.data

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.authservice.demo.android.theme.DesignPreset
import com.authservice.demo.android.theme.ThemeMode
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import javax.inject.Inject
import javax.inject.Singleton

private val Context.prefsDataStore: DataStore<Preferences> by preferencesDataStore("auth_demo_prefs")

/**
 * Non-secret app preferences (theme mode, motion preset). Tokens belong in [TokenStore].
 */
@Singleton
class PreferencesStore @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    private val store: DataStore<Preferences> get() = context.prefsDataStore

    val themeMode: Flow<ThemeMode> = store.data.map { prefs ->
        prefs[KEY_THEME_MODE]?.let { value ->
            ThemeMode.entries.firstOrNull { it.name.equals(value, ignoreCase = true) }
        } ?: ThemeMode.System
    }

    val motionPreset: Flow<String> = store.data.map { prefs ->
        prefs[KEY_MOTION_PRESET] ?: "standard"
    }

    val designPreset: Flow<DesignPreset> = store.data.map { prefs ->
        prefs[KEY_DESIGN_PRESET]?.let { value ->
            DesignPreset.entries.firstOrNull { it.name.equals(value, ignoreCase = true) }
        } ?: DesignPreset.GooglePay
    }

    suspend fun setThemeMode(mode: ThemeMode) {
        store.edit { prefs -> prefs[KEY_THEME_MODE] = mode.name }
    }

    suspend fun setMotionPreset(preset: String) {
        store.edit { prefs -> prefs[KEY_MOTION_PRESET] = preset }
    }

    suspend fun setDesignPreset(preset: DesignPreset) {
        store.edit { prefs -> prefs[KEY_DESIGN_PRESET] = preset.name }
    }

    private companion object {
        val KEY_THEME_MODE = stringPreferencesKey("theme_mode")
        val KEY_MOTION_PRESET = stringPreferencesKey("motion_preset")
        val KEY_DESIGN_PRESET = stringPreferencesKey("design_preset")
    }
}
