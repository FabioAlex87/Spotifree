package com.spotifree.app.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val SpotifreeDarkScheme = darkColorScheme(
    primary = SpotifreeGreen,
    onPrimary = Color(0xFF00390D),
    secondary = SpotifreeGreenDark,
    background = AlmostBlack,
    onBackground = Color.White,
    surface = SurfaceDark,
    onSurface = Color.White,
    surfaceVariant = SurfaceRaised,
    onSurfaceVariant = OnSurfaceMuted,
    error = ErrorRed,
)

private val SpotifreeLightScheme = lightColorScheme(
    primary = SpotifreeGreenDark,
    secondary = SpotifreeGreen,
    error = ErrorRed,
)

@Composable
fun SpotifreeTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit,
) {
    // Spotify's identity is a near-black dark UI; default to it even in light system theme,
    // matching the reference app, but still respect an explicit light preference if forced.
    val colorScheme = if (darkTheme) SpotifreeDarkScheme else SpotifreeLightScheme

    MaterialTheme(
        colorScheme = colorScheme,
        typography = SpotifreeTypography,
        content = content,
    )
}
