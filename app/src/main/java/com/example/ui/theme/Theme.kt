package com.example.ui.theme

import android.app.Activity
import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.dynamicDarkColorScheme
import androidx.compose.material3.dynamicLightColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat

val NetraPrimary = Color(0xFF01875F)
val NetraOnPrimary = Color(0xFFFFFFFF)
val NetraPrimaryContainer = Color(0xFFB2DFDB)
val NetraBackgroundLight = Color(0xFFF6F8F7)
val NetraSurfaceLight = Color(0xFFFFFFFF)
val NetraOnSurfaceLight = Color(0xFF1F2421)

val NetraPrimaryDark = Color(0xFF4FD1A5)
val NetraOnPrimaryDark = Color(0xFF042B1D)
val NetraPrimaryContainerDark = Color(0xFF005037)
val NetraBackgroundDark = Color(0xFF111614)
val NetraSurfaceDark = Color(0xFF1A211E)
val NetraOnSurfaceDark = Color(0xFFECF2EF)

private val LightColorScheme = lightColorScheme(
    primary = NetraPrimary,
    onPrimary = NetraOnPrimary,
    primaryContainer = NetraPrimaryContainer,
    background = NetraBackgroundLight,
    surface = NetraSurfaceLight,
    onSurface = NetraOnSurfaceLight
)

private val DarkColorScheme = darkColorScheme(
    primary = NetraPrimaryDark,
    onPrimary = NetraOnPrimaryDark,
    primaryContainer = NetraPrimaryContainerDark,
    background = NetraBackgroundDark,
    surface = NetraSurfaceDark,
    onSurface = NetraOnSurfaceDark
)

@Composable
fun NetraEcosystemTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    dynamicColor: Boolean = true,
    content: @Composable () -> Unit
) {
    val colorScheme = when {
        dynamicColor && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S -> {
            val context = LocalContext.current
            if (darkTheme) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
        }
        darkTheme -> DarkColorScheme
        else -> LightColorScheme
    }

    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as Activity).window
            WindowCompat.getInsetsController(window, view).isAppearanceLightStatusBars = !darkTheme
        }
    }

    MaterialTheme(
        colorScheme = colorScheme,
        content = content
    )
}
