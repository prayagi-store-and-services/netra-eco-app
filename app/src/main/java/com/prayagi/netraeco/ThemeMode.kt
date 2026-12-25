package com.prayagi.netraeco

import android.content.Context

/**
 * Appearance choice for the store: follow the phone, or hold light or dark.
 * Kept on this device only. No account, no network call, no new permission.
 */
enum class ThemeMode(val label: String) {
    System("System"),
    Light("Light"),
    Dark("Dark");

    /** True when this choice shows the dark colours for the given device setting. */
    fun isDark(deviceIsDark: Boolean): Boolean = when (this) {
        System -> deviceIsDark
        Light -> false
        Dark -> true
    }

    /** The next choice when the control is tapped: System, then Light, then Dark, then back. */
    fun next(): ThemeMode = values()[(ordinal + 1) % values().size]

    companion object {
        private const val PREFS = "netra_appearance"
        private const val KEY_MODE = "theme_mode"

        fun load(context: Context): ThemeMode {
            val stored = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_MODE, null)
            return values().firstOrNull { it.name == stored } ?: System
        }

        fun save(context: Context, mode: ThemeMode) {
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY_MODE, mode.name).apply()
        }
    }
}
