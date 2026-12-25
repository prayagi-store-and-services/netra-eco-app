package com.example.data

data class AppAnalytics(
    val appId: String,
    val appName: String,
    val downloads: Int,
    val activeUsers: Int,
    val crashRatePercent: Double,
    val status: String
)

object AnalyticsRepository {
    val stats = listOf(
        AppAnalytics("battery-sentinel", "Netra Battery Sentinel Pro", 45200, 18400, 0.02, "Stable"),
        AppAnalytics("kbc", "Netra KBC", 89100, 34200, 0.05, "Stable"),
        AppAnalytics("netra-hub", "Netra Human Safety", 28300, 12100, 0.01, "Optimal"),
        AppAnalytics("prayagi-privacy", "Netra Privacy Guard", 31400, 14900, 0.03, "Stable"),
        AppAnalytics("netra-trikaal", "Netra Trikaal", 19200, 8500, 0.04, "Stable"),
        AppAnalytics("netra-player", "Netra Player", 62000, 29800, 0.02, "Stable"),
        AppAnalytics("netra-eco", "Netra Ecosystem", 75000, 41000, 0.01, "Optimal"),
        AppAnalytics("netra-charge", "Netra Charge", 14500, 6200, 0.00, "Optimal")
    )

    val totalDownloads: Int get() = stats.sumOf { it.downloads }
    val totalActiveUsers: Int get() = stats.sumOf { it.activeUsers }
    val averageCrashRate: Double get() = if (stats.isNotEmpty()) stats.map { it.crashRatePercent }.average() else 0.0
}
