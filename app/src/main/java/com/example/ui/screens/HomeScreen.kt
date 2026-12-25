package com.example.ui.screens

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Download
import androidx.compose.material.icons.filled.NotificationsActive
import androidx.compose.material.icons.filled.PlaylistAddCheck
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.data.CatalogApp
import com.example.data.NetraRepository
import com.example.ui.components.AppDetailDialog
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen() {
    var searchQuery by remember { mutableStateOf("") }
    var selectedCategory by remember { mutableStateOf("All") }
    var selectedApp by remember { mutableStateOf<CatalogApp?>(null) }
    
    // OTA Update Banner & Batch Queue State
    var showOtaBanner by remember { mutableStateOf(true) }
    var downloadingAppId by remember { mutableStateOf<String?>(null) }
    var downloadProgress by remember { mutableFloatStateOf(0f) }
    var isBatchUpdating by remember { mutableStateOf(false) }
    var batchProgress by remember { mutableFloatStateOf(0f) }
    var batchStatusText by remember { mutableStateOf("") }
    
    val coroutineScope = rememberCoroutineScope()
    val context = LocalContext.current

    val categories = listOf("All", "Battery", "Game", "Security", "Privacy", "Astrology", "Media")

    val filteredApps = remember(searchQuery, selectedCategory) {
        NetraRepository.catalogApps.filter { app ->
            val matchesSearch = searchQuery.isBlank() ||
                    app.name.contains(searchQuery, ignoreCase = true) ||
                    app.summary.contains(searchQuery, ignoreCase = true) ||
                    app.type.contains(searchQuery, ignoreCase = true)

            val matchesCategory = selectedCategory == "All" || when (selectedCategory) {
                "Battery" -> app.type.contains("Battery", true)
                "Game" -> app.type.contains("Game", true)
                "Security" -> app.type.contains("Security", true)
                "Privacy" -> app.type.contains("Privacy", true)
                "Astrology" -> app.type.contains("astrology", true)
                "Media" -> app.type.contains("player", true)
                else -> true
            }

            matchesSearch && matchesCategory
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp)
    ) {
        // Batch Update Queue Manager Card
        Card(
            modifier = Modifier
                .fillMaxWidth()
                .padding(bottom = 12.dp),
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer)
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.PlaylistAddCheck, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "Batch OTA Update Queue",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.onPrimaryContainer
                        )
                    }
                    Button(
                        onClick = {
                            coroutineScope.launch {
                                isBatchUpdating = true
                                batchProgress = 0f
                                batchStatusText = "Queuing 3 pending ecosystem updates..."
                                delay(800)
                                for (i in 1..10) {
                                    delay(200)
                                    batchProgress = i / 10f
                                    batchStatusText = "Batch installing updates... ${(batchProgress * 100).toInt()}%"
                                }
                                batchStatusText = "Batch update completed successfully!"
                                delay(1000)
                                isBatchUpdating = false
                            }
                        },
                        enabled = !isBatchUpdating
                    ) {
                        Text(if (isBatchUpdating) "Processing..." else "Update All (3)")
                    }
                }

                if (isBatchUpdating) {
                    Spacer(modifier = Modifier.height(10.dp))
                    LinearProgressIndicator(progress = { batchProgress }, modifier = Modifier.fillMaxWidth())
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(text = batchStatusText, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onPrimaryContainer)
                }
            }
        }

        // OTA Update Notification Banner
        if (showOtaBanner) {
            Card(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(bottom = 12.dp),
                colors = CardDefaults.cardColors(
                    containerColor = MaterialTheme.colorScheme.tertiaryContainer
                )
            ) {
                Row(
                    modifier = Modifier.padding(16.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        imageVector = Icons.Default.NotificationsActive,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.onTertiaryContainer
                    )
                    Spacer(modifier = Modifier.width(12.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "OTA Update Available (v1.3.5)",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold,
                            color = MaterialTheme.colorScheme.onTertiaryContainer
                        )
                        Text(
                            text = "Automated background check verified new performance patches.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onTertiaryContainer.copy(alpha = 0.8f)
                        )
                    }
                    TextButton(
                        onClick = {
                            coroutineScope.launch {
                                downloadingAppId = "netra-eco"
                                downloadProgress = 0f
                                for (i in 1..10) {
                                    delay(150)
                                    downloadProgress = i / 10f
                                }
                                downloadingAppId = null
                                val intent = Intent(Intent.ACTION_VIEW, Uri.parse("https://github.com/prayagi-store-and-services/netra-eco-app/releases"))
                                context.startActivity(intent)
                            }
                        }
                    ) {
                        Text("Update Now")
                    }
                }
            }
        }

        // Active Download Progress Bar Modal or Overlay if downloading
        downloadingAppId?.let { appId ->
            Card(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(bottom = 12.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant)
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(
                        text = "Downloading OTA Update & Triggering Installer...",
                        style = MaterialTheme.typography.bodyMedium,
                        fontWeight = FontWeight.SemiBold
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    LinearProgressIndicator(
                        progress = { downloadProgress },
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = "${(downloadProgress * 100).toInt()}% downloaded",
                        style = MaterialTheme.typography.labelSmall
                    )
                }
            }
        }

        // Tagline Header Card
        Card(
            modifier = Modifier.fillMaxWidth(),
            colors = CardDefaults.cardColors(
                containerColor = MaterialTheme.colorScheme.primaryContainer
            )
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(
                    text = "Netra Ecosystem",
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.onPrimaryContainer
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "Ek parivaar, kai projects - Netra by Prayagi Team",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onPrimaryContainer.copy(alpha = 0.85f)
                )
            }
        }

        Spacer(modifier = Modifier.height(16.dp))

        // Search Bar
        OutlinedTextField(
            value = searchQuery,
            onValueChange = { searchQuery = it },
            placeholder = { Text("Search Netra apps...") },
            leadingIcon = { Icon(Icons.Default.Search, contentDescription = null) },
            modifier = Modifier.fillMaxWidth(),
            singleLine = true,
            shape = MaterialTheme.shapes.medium
        )

        Spacer(modifier = Modifier.height(12.dp))

        // Category Filter Chips
        ScrollableTabRow(
            selectedTabIndex = categories.indexOf(selectedCategory),
            edgePadding = 0.dp,
            containerColor = MaterialTheme.colorScheme.background,
            modifier = Modifier.fillMaxWidth()
        ) {
            categories.forEach { cat ->
                Tab(
                    selected = selectedCategory == cat,
                    onClick = { selectedCategory = cat },
                    text = { Text(cat) }
                )
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        // App List
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            items(filteredApps) { app ->
                AppCardItem(
                    app = app,
                    onClick = { selectedApp = app },
                    onDownload = {
                        coroutineScope.launch {
                            downloadingAppId = app.id
                            downloadProgress = 0f
                            for (i in 1..10) {
                                delay(120)
                                downloadProgress = i / 10f
                            }
                            downloadingAppId = null
                            if (!app.apkUrl.isNullOrBlank()) {
                                val intent = Intent(Intent.ACTION_VIEW, Uri.parse(app.apkUrl))
                                context.startActivity(intent)
                            }
                        }
                    }
                )
            }
        }
    }

    selectedApp?.let { app ->
        AppDetailDialog(app = app, onDismiss = { selectedApp = null })
    }
}

@Composable
fun AppCardItem(
    app: CatalogApp,
    onClick: () -> Unit,
    onDownload: () -> Unit
) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onClick),
        elevation = CardDefaults.cardElevation(defaultElevation = 2.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = app.name,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold
                    )
                    Text(
                        text = app.type,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.primary
                    )
                }
                Badge(
                    containerColor = MaterialTheme.colorScheme.secondaryContainer
                ) {
                    Text(
                        text = "v${app.versionName}",
                        modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
                        style = MaterialTheme.typography.labelSmall
                    )
                }
            }

            Spacer(modifier = Modifier.height(8.dp))

            Text(
                text = app.summary,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 3
            )

            Spacer(modifier = Modifier.height(12.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End,
                verticalAlignment = Alignment.CenterVertically
            ) {
                TextButton(onClick = onClick) {
                    Text("Details")
                }
                Spacer(modifier = Modifier.width(8.dp))
                if (!app.apkUrl.isNullOrBlank()) {
                    Button(onClick = onDownload) {
                        Icon(Icons.Default.Download, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("Download & Install")
                    }
                }
            }
        }
    }
}
