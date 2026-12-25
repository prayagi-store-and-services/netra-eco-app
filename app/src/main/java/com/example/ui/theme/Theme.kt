package com.example.ui.theme

import android.app.Activity
import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat

enum class NetraAccent(val title: String, val lightPrimary: Color, val darkPrimary: Color) {
    EcoGreen("Eco Green", Color(0xFF01875F), Color(0xFF4FD1A5)),
    CrimsonRed("Crimson Red", Color(0xFFB71C1C), Color(0xFFFF5252)),
    RoyalIndigo("Royal Indigo", Color(0xFF3F51B5), Color(0xFF7986CB)),
    AmberGold("Amber Gold", Color(0xFFF57F17), Color(0xFFFFD54F))
}

private val LightColorScheme = lightColorScheme(
    primary = Color(0xFF01875F),
    onPrimary = Color(0xFFFFFFFF),
    primaryContainer = Color(0xFFB2DFDB),
    background = Color(0xFFF6F8F7),
    surface = Color(0xFFFFFFFF),
    onSurface = Color(0xFF1F2421)
)

private val DarkColorScheme = darkColorScheme(
    primary = Color(0xFF4FD1A5),
    onPrimary = Color(0xFF042B1D),
    primaryContainer = Color(0xFF005037),
    background = Color(0xFF111614),
    surface = Color(0xFF1A211E),
    onSurface = Color(0xFFECF2EF)
)

@Composable
fun NetraEcosystemTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    dynamicColor: Boolean = true,
    accent: NetraAccent = NetraAccent.EcoGreen,
    content: @Composable () -> Unit
) {
    val colorScheme = when {
        dynamicColor && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S -> {
            val context = LocalContext.current
            if (darkTheme) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
        }
        darkTheme -> darkColorScheme(
            primary = accent.darkPrimary,
            onPrimary = Color.Black,
            primaryContainer = accent.darkPrimary.copy(alpha = 0.25f),
            background = Color(0xFF111614),
            surface = Color(0xFF1A211E),
            onSurface = Color(0xFFECF2EF)
        )
        else -> lightColorScheme(
            primary = accent.lightPrimary,
            onPrimary = Color.White,
            primaryContainer = accent.lightPrimary.copy(alpha = 0.15f),
            background = Color(0xFFF6F8F7),
            surface = Color(0xFFFFFFFF),
            onSurface = Color(0xFF1F2421)
        )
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
