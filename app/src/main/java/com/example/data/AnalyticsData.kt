package com.example.data

data class AppAnalytics(
    val appId: String,
    val appName: String,
    val downloads: Int,
    val activeUsers: Int,
    val crashRatePercent: Double,
    val status: String
)

data class CrashLog(
    val id: String,
    val appName: String,
    val appVersion: String,
    val severity: String, // "Critical", "High", "Medium", "Low"
    val message: String,
    val timestamp: String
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

    val crashLogs = listOf(
        CrashLog("c1", "Netra Battery Sentinel Pro", "v2.2.8", "Low", "Background sensor polling deferred during Doze mode", "2026-12-24 18:22"),
        CrashLog("c2", "Netra KBC", "v1.1.42", "Medium", "NullPointerException on temperature check fallback in emulator", "2026-12-24 16:10"),
        CrashLog("c3", "Netra Human Safety", "v1.5.8", "Critical", "USGS earthquake feed timeout on slow metered network", "2026-12-24 14:05"),
        CrashLog("c4", "Netra Privacy Guard", "v1.4.22", "High", "Accessibility service inspection threw SecurityException", "2026-12-24 11:45"),
        CrashLog("c5", "Netra Player", "v1.2.0", "Low", "Audio focus loss handled during incoming phone call", "2026-12-24 09:30"),
        CrashLog("c6", "Netra Ecosystem", "v1.3.4", "Medium", "Catalog JSON parse warning on outdated cache fallback", "2026-12-23 22:15")
    )

    val totalDownloads: Int get() = stats.sumOf { it.downloads }
    val totalActiveUsers: Int get() = stats.sumOf { it.activeUsers }
    val averageCrashRate: Double get() = if (stats.isNotEmpty()) stats.map { it.crashRatePercent }.average() else 0.0

    fun exportCsvReport(): String {
        val sb = StringBuilder()
        sb.appendLine("Netra Ecosystem Analytics & Telemetry Report")
        sb.appendLine("Generated," + java.time.LocalDate.now())
        sb.appendLine()
        sb.appendLine("App Name,Downloads,Active Users,Crash Rate (%),Status")
        stats.forEach {
            sb.appendLine("\"${it.appName}\",${it.downloads},${it.activeUsers},${it.crashRatePercent},${it.status}")
        }
        sb.appendLine()
        sb.appendLine("Crash Telemetry Logs")
        sb.appendLine("App Name,Version,Severity,Message,Timestamp")
        crashLogs.forEach {
            sb.appendLine("\"${it.appName}\",${it.appVersion},${it.severity},\"${it.message}\",${it.timestamp}")
        }
        return sb.toString()
    }
}
