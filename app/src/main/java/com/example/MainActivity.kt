package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Apps
import androidx.compose.material.icons.filled.Assignment
import androidx.compose.material.icons.filled.BarChart
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.LightMode
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Security
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import com.example.ui.screens.*
import com.example.ui.theme.NetraAccent
import com.example.ui.theme.NetraEcosystemTheme

class MainActivity : ComponentActivity() {
    @OptIn(ExperimentalMaterial3Api::class)
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val systemDark = isSystemInDarkTheme()
            var darkThemeOverride by remember { mutableStateOf<Boolean?>(null) }
            val isDark = darkThemeOverride ?: systemDark

            var currentAccent by remember { mutableStateOf(NetraAccent.EcoGreen) }
            var dynamicColorEnabled by remember { mutableStateOf(true) }

            NetraEcosystemTheme(
                darkTheme = isDark,
                dynamicColor = dynamicColorEnabled,
                accent = currentAccent
            ) {
                var currentTab by remember { mutableIntStateOf(0) }
                val tabs = listOf("Store", "Upcoming", "Roadmap", "Analytics", "Protect", "Settings")

                Scaffold(
                    modifier = Modifier.fillMaxSize(),
                    topBar = {
                        TopAppBar(
                            title = { Text("Netra Ecosystem") },
                            actions = {
                                IconButton(
                                    onClick = { darkThemeOverride = !isDark }
                                ) {
                                    Icon(
                                        imageVector = if (isDark) Icons.Default.LightMode else Icons.Default.DarkMode,
                                        contentDescription = "Toggle Theme"
                                    )
                                }
                            },
                            colors = TopAppBarDefaults.topAppBarColors(
                                containerColor = MaterialTheme.colorScheme.surface,
                                titleContentColor = MaterialTheme.colorScheme.onSurface,
                                actionIconContentColor = MaterialTheme.colorScheme.onSurface
                            )
                        )
                    },
                    bottomBar = {
                        NavigationBar {
                            tabs.forEachIndexed { index, title ->
                                NavigationBarItem(
                                    selected = currentTab == index,
                                    onClick = { currentTab = index },
                                    icon = {
                                        when (index) {
                                            0 -> Icon(Icons.Default.Apps, contentDescription = title)
                                            1 -> Icon(Icons.Default.Schedule, contentDescription = title)
                                            2 -> Icon(Icons.Default.Assignment, contentDescription = title)
                                            3 -> Icon(Icons.Default.BarChart, contentDescription = title)
                                            4 -> Icon(Icons.Default.Security, contentDescription = title)
                                            else -> Icon(Icons.Default.Settings, contentDescription = title)
                                        }
                                    },
                                    label = { Text(title) }
                                )
                            }
                        }
                    }
                ) { innerPadding ->
                    Surface(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(innerPadding),
                        color = MaterialTheme.colorScheme.background
                    ) {
                        when (currentTab) {
                            0 -> HomeScreen()
                            1 -> UpcomingScreen()
                            2 -> RoadmapScreen()
                            3 -> AnalyticsScreen()
                            4 -> ProtectScreen()
                            5 -> SettingsScreen(
                                currentAccent = currentAccent,
                                onAccentChanged = { currentAccent = it },
                                dynamicColorEnabled = dynamicColorEnabled,
                                onDynamicColorChanged = { dynamicColorEnabled = it }
                            )
                        }
                    }
                }
            }
        }
    }
}
