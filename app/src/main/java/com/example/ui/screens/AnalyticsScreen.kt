package com.example.ui.screens

import android.content.Intent
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.FilterList
import androidx.compose.material.icons.filled.Group
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Terminal
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.AnalyticsRepository
import com.example.data.CrashLog
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AnalyticsScreen() {
    val context = LocalContext.current
    var searchQuery by remember { mutableStateOf("") }
    var selectedSeverity by remember { mutableStateOf("All") }

    val severities = listOf("All", "Critical", "High", "Medium", "Low")

    // Live Logcat Stream State
    var isLogcatStreaming by remember { mutableStateOf(true) }
    val logcatLines = remember { mutableStateListOf(
        "I/NetraEco: Application started successfully (v1.3.4)",
        "D/BatterySentinel: Battery temperature 32.5 C, normal range",
        "I/HumanSafety: USGS earthquake poll completed: 0 alerts within 200km",
        "D/PrivacyGuard: Screen state ON, monitoring camera/mic usage"
    ) }

    LaunchedEffect(isLogcatStreaming) {
        while (isLogcatStreaming && isActive) {
            delay(2500)
            val sampleLogs = listOf(
                "I/NetraEco: Periodic catalog sync check executed",
                "D/BatterySentinel: Charging state: USB connected, voltage 4120mV",
                "W/PrivacyGuard: App requested camera access in background",
                "I/KBC: Adaptive difficulty score calibrated successfully",
                "D/Player: Media session active, audio focus acquired"
            )
            logcatLines.add(0, sampleLogs.random())
            if (logcatLines.size > 25) logcatLines.removeAt(logcatLines.size - 1)
        }
    }

    val filteredLogs = remember(searchQuery, selectedSeverity) {
        AnalyticsRepository.crashLogs.filter { log ->
            val matchesSearch = searchQuery.isBlank() ||
                    log.appName.contains(searchQuery, ignoreCase = true) ||
                    log.message.contains(searchQuery, ignoreCase = true)

            val matchesSeverity = selectedSeverity == "All" || log.severity.equals(selectedSeverity, ignoreCase = true)

            matchesSearch && matchesSeverity
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text(
                    text = "Ecosystem Analytics & Telemetry",
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    text = "Downloads, active users, and crash telemetry logs.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }

            Button(
                onClick = {
                    val csvData = AnalyticsRepository.exportCsvReport()
                    val intent = Intent(Intent.ACTION_SEND).apply {
                        type = "text/csv"
                        putExtra(Intent.EXTRA_SUBJECT, "Netra Analytics Report")
                        putExtra(Intent.EXTRA_TEXT, csvData)
                    }
                    val chooser = Intent.createChooser(intent, "Export Analytics Report")
                    context.startActivity(chooser)
                }
            ) {
                Icon(Icons.Default.Share, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(modifier = Modifier.width(6.dp))
                Text("Export CSV")
            }
        }

        Spacer(modifier = Modifier.height(16.dp))

        // Summary Cards Row
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            SummaryMetricCard(
                title = "Downloads",
                value = "%.1fk".format(AnalyticsRepository.totalDownloads / 1000.0),
                icon = Icons.Default.Download,
                modifier = Modifier.weight(1f)
            )
            SummaryMetricCard(
                title = "Active Users",
                value = "%.1fk".format(AnalyticsRepository.totalActiveUsers / 1000.0),
                icon = Icons.Default.Group,
                modifier = Modifier.weight(1f)
            )
            SummaryMetricCard(
                title = "Crash Rate",
                value = "%.2f%%".format(AnalyticsRepository.averageCrashRate),
                icon = Icons.Default.Warning,
                modifier = Modifier.weight(1f)
            )
        }

        Spacer(modifier = Modifier.height(20.dp))

        // Live Logcat Stream Viewer Card
        Card(
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.Terminal, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "Live Device Logcat Stream",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold
                        )
                    }
                    Row {
                        IconButton(onClick = { isLogcatStreaming = !isLogcatStreaming }) {
                            Icon(
                                imageVector = if (isLogcatStreaming) Icons.Default.Pause else Icons.Default.PlayArrow,
                                contentDescription = if (isLogcatStreaming) "Pause Stream" else "Resume Stream"
                            )
                        }
                        IconButton(onClick = { logcatLines.clear() }) {
                            Icon(Icons.Default.Refresh, contentDescription = "Clear Logs")
                        }
                    }
                }

                Spacer(modifier = Modifier.height(8.dp))

                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(160.dp)
                        .background(Color(0xFF0F172A))
                        .padding(10.dp)
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxSize()
                            .verticalScroll(rememberScrollState()),
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        logcatLines.forEach { line ->
                            Text(
                                text = line,
                                fontFamily = FontFamily.Monospace,
                                fontSize = 11.sp,
                                color = when {
                                    line.startsWith("E/") -> Color(0xFFF87171)
                                    line.startsWith("W/") -> Color(0xFFFBBF24)
                                    line.startsWith("D/") -> Color(0xFF38BDF8)
                                    else -> Color(0xFF34D399)
                                }
                            )
                        }
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(20.dp))

        // Interactive Crash Rate Trend Chart Card
        Card(
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(
                    text = "Crash Rate Trend (Past 7 Days)",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "Daily average telemetry crash rate percentage",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(16.dp))

                val primaryColor = MaterialTheme.colorScheme.primary

                Canvas(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(140.dp)
                ) {
                    val points = listOf(0.04f, 0.03f, 0.05f, 0.02f, 0.03f, 0.01f, 0.02f)
                    val widthStep = size.width / (points.size - 1)
                    val maxVal = 0.06f

                    val path = Path()
                    points.forEachIndexed { index, value ->
                        val x = index * widthStep
                        val y = size.height - (value / maxVal) * size.height
                        if (index == 0) path.moveTo(x, y) else path.lineTo(x, y)
                    }

                    drawPath(
                        path = path,
                        color = primaryColor,
                        style = Stroke(width = 4.dp.toPx())
                    )

                    points.forEachIndexed { index, value ->
                        val x = index * widthStep
                        val y = size.height - (value / maxVal) * size.height
                        drawCircle(
                            color = primaryColor,
                            radius = 6.dp.toPx(),
                            center = Offset(x, y)
                        )
                    }
                }
            }
        }

        Spacer(modifier = Modifier.height(20.dp))

        Text(
            text = "Crash Telemetry Logs & Filtering",
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.Bold
        )
        Spacer(modifier = Modifier.height(8.dp))

        // Search Bar for Telemetry
        OutlinedTextField(
            value = searchQuery,
            onValueChange = { searchQuery = it },
            placeholder = { Text("Search crash logs...") },
            leadingIcon = { Icon(Icons.Default.Search, contentDescription = null) },
            modifier = Modifier.fillMaxWidth(),
            singleLine = true,
            shape = MaterialTheme.shapes.medium
        )

        Spacer(modifier = Modifier.height(8.dp))

        // Severity Filter Chips
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(Icons.Default.FilterList, contentDescription = null, modifier = Modifier.size(18.dp), tint = MaterialTheme.colorScheme.primary)
            Text(text = "Severity:", style = MaterialTheme.typography.labelMedium)
        }
        Spacer(modifier = Modifier.height(4.dp))
        ScrollableTabRow(
            selectedTabIndex = severities.indexOf(selectedSeverity),
            edgePadding = 0.dp,
            containerColor = MaterialTheme.colorScheme.background,
            modifier = Modifier.fillMaxWidth()
        ) {
            severities.forEach { sev ->
                Tab(
                    selected = selectedSeverity == sev,
                    onClick = { selectedSeverity = sev },
                    text = { Text(sev) }
                )
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        // Telemetry Logs List
        Column(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            filteredLogs.forEach { log ->
                CrashLogCard(log = log)
            }
        }
    }
}

@Composable
fun SummaryMetricCard(
    title: String,
    value: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    modifier: Modifier = Modifier
) {
    Card(
        modifier = modifier,
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer)
    ) {
        Column(
            modifier = Modifier.padding(12.dp),
            horizontalAlignment = Alignment.Start
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(24.dp)
            )
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = value,
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.onPrimaryContainer
            )
            Text(
                text = title,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onPrimaryContainer.copy(alpha = 0.8f)
            )
        }
    }
}

@Composable
fun CrashLogCard(log: CrashLog) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        elevation = CardDefaults.cardElevation(defaultElevation = 1.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(12.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = log.appName,
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold
                )
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    AssistChip(
                        onClick = {},
                        label = { Text(log.appVersion) }
                    )
                    Badge(
                        containerColor = when (log.severity.lowercase()) {
                            "critical" -> MaterialTheme.colorScheme.errorContainer
                            "high" -> MaterialTheme.colorScheme.tertiaryContainer
                            else -> MaterialTheme.colorScheme.secondaryContainer
                        }
                    ) {
                        Text(
                            text = log.severity,
                            style = MaterialTheme.typography.labelSmall,
                            modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp)
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = log.message,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurface
            )
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = log.timestamp,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
    }
}
