package com.prayagi.netraeco

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.background
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.ui.Alignment
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Switch
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.TextButton
import androidx.compose.material3.Text
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.delay
import androidx.compose.ui.unit.sp
import androidx.compose.foundation.layout.statusBarsPadding
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/** One row of the screen: the app, what is installed, and the newest release (null = could not be read). */
data class AppRow(
    val app: CatalogApp,
    val installed: Pair<Long, String>?,
    val latest: LatestRelease?,
    val deviceStateKnown: Boolean = true
)

/** A released app or a coming-soon app in one shared alphabetical list; a coming-soon card keeps its place when the app goes live. */
sealed interface EcoEntry {
    val displayName: String
    val itemKey: String
    data class Live(val row: AppRow) : EcoEntry {
        override val displayName: String get() = row.app.name
        override val itemKey: String get() = "l-" + row.app.id
    }
    data class Soon(val up: UpcomingApp) : EcoEntry {
        override val displayName: String get() = up.name
        override val itemKey: String get() = "up-" + up.id
    }
}

/** Released and coming-soon apps merged into one A-Z list (Netra prefix ignored, letter by letter). */
private fun mergedEcoEntries(rows: List<AppRow>, upcoming: List<UpcomingApp>, pendingRoadmap: List<RoadmapItem>? = null): List<EcoEntry> =
    AppSort.current(rows).map { EcoEntry.Live(it) } + Upcoming.sorted(upcoming, pendingRoadmap).map { EcoEntry.Soon(it) }

class MainActivity : ComponentActivity() {
    private val resumeCount = mutableIntStateOf(0)
    private val currentRequest = mutableIntStateOf(0)
    private val routeAppId = mutableStateOf<String?>(null)

    internal val requestedAppForTest: String? get() = routeAppId.value
    override fun onSaveInstanceState(outState: Bundle) {
        outState.putString("eco_requested_app", routeAppId.value)
        super.onSaveInstanceState(outState)
    }
    private fun closeAppPage() {
        routeAppId.value = null
        intent?.data = null
    }

    override fun onNewIntent(intent: android.content.Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        routeAppId.value = EcoAppRoute.appId(intent.dataString)
        if (intent.action == CatalogReleaseAlert.ACTION_CURRENT) currentRequest.intValue++
        if (intent.data == null) UpdateAlert.handle(this, intent)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (intent?.action == CatalogReleaseAlert.ACTION_CURRENT) currentRequest.intValue++
        routeAppId.value = if (savedInstanceState?.containsKey("eco_requested_app") == true) savedInstanceState.getString("eco_requested_app") else EcoAppRoute.appId(intent?.dataString)
        if (com.prayagi.netraeco.geo.GeoGuard.isBlocked(this)) {
            val pad = (24 * resources.displayMetrics.density).toInt()
            val box = android.widget.LinearLayout(this).apply {
                orientation = android.widget.LinearLayout.VERTICAL
                gravity = android.view.Gravity.CENTER
                setPadding(pad, pad, pad, pad)
            }
            box.addView(android.widget.TextView(this).apply {
                text = "This app is not available in your region."
                textSize = 20f
                gravity = android.view.Gravity.CENTER
            })
            box.addView(android.widget.Button(this).apply {
                text = "Close"
                setOnClickListener { finishAffinity() }
            })
            setContentView(box)
            return
        }
        com.prayagi.netraeco.festival.JayMataDi.greetIfDue(this)
        if (intent?.data != null) intent.removeExtra(UpdateAlert.EXTRA_AUTO_UPDATE)
        UpdateAlert.start(this)
        // Keep the half-hour time announcements scheduled across app updates and process restarts.
        TimeSpeakOut.scheduleNext(this)
        // Warm the voice engine while the app is open so a slot announcement starts the instant
        // the alarm fires instead of waiting for the engine to start first.
        if (TimeSpeakOut.isEnabled(this)) TimeSpeaker.get(this)
        CrashReporter.install(this)
        setContent {
            val themeContext = applicationContext
            var themeMode by remember { mutableStateOf(ThemeMode.load(themeContext)) }
            NetraTheme(themeMode) {
                EcoScreen(resumeCount.intValue, currentRequestKey = currentRequest.intValue, requestedAppId = routeAppId.value, onCloseApp = { closeAppPage() },
                    themeMode = themeMode,
                    onThemeModeChange = { picked -> themeMode = picked; ThemeMode.save(themeContext, picked) })
            }
        }
    }

    // Refresh the list the moment an app is installed, updated or removed, even if Eco stays on screen.
    private val packageReceiver = object : android.content.BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            resumeCount.intValue = resumeCount.intValue + 1
        }
    }

    override fun onStart() {
        super.onStart()
        val f = android.content.IntentFilter().apply {
            addAction(Intent.ACTION_PACKAGE_ADDED)
            addAction(Intent.ACTION_PACKAGE_REPLACED)
            addAction(Intent.ACTION_PACKAGE_REMOVED)
            addDataScheme("package")
        }
        registerReceiver(packageReceiver, f)
    }

    override fun onStop() {
        super.onStop()
        try { unregisterReceiver(packageReceiver) } catch (e: IllegalArgumentException) { }
    }

    override fun onResume() {
        super.onResume()
        // Re-read installed versions when the user comes back from the system installer.
        // Delete installer files left from a finished or cancelled install (not while a download runs).
        Thread {
            Net.cleanLeftovers(applicationContext)
            UsagePing.pingIfDue(applicationContext)
        }.start()
        resumeCount.intValue = resumeCount.intValue + 1
    }
}

private suspend fun loadRows(context: Context): List<AppRow>? = withContext(Dispatchers.IO) {
    val catalogJson = Net.fetchText(Net.CATALOG_URL) ?: return@withContext null
    val apps = Net.parseCatalog(catalogJson)
    val self = Net.selfApp(context)
    val rows = coroutineScope {
        // The catalog may list Netra Ecosystem itself; this phone's own entry comes from selfApp only.
        (listOf(self) + apps.filter { it.id != self.id && it.packageName != self.packageName }).map { app ->
            async {
                val device = InstalledApps.read(context, app.packageName)
                AppRow(app, device.version, Net.fetchLatest(app, context = context), device.known)
            }
        }.awaitAll()
    }
    val sortedRows = AppSort.current(rows)
    CatalogReleaseAlert.observe(context, catalogJson, rows)
    try {
        val statuses = sortedRows.map { statusForRelease(it.installed?.first, it.installed?.second, it.latest) }
        val lines = sortedRows.mapIndexed { i, r -> EcoWidgetStore.lineFor(r.app.name, r.installed?.second, r.latest?.versionName, statuses[i]) }
        EcoWidgetStore.save(context, lines, statuses.count { it == Status.UpdateAvailable })
        EcoWidgetProvider.refresh(context)
    } catch (_: Exception) {}
    sortedRows
}

private val Teal = Color(0xFF00796B)
private val TealDark = Color(0xFF004D40)

@Composable
fun NetraTheme(mode: ThemeMode = ThemeMode.System, content: @Composable () -> Unit) {
    val dark = mode.isDark(isSystemInDarkTheme())
    val colors = if (RedesignGate.isOn()) {
        if (dark) darkColorScheme(
            primary = Color(0xFFFFB74D), onPrimary = Color(0xFF2B1700),
            primaryContainer = Color(0xFF4A2F0A), onPrimaryContainer = Color(0xFFFFDCB0),
            secondary = Color(0xFF9AA8FF), onSecondary = Color(0xFF10173A),
            secondaryContainer = Color(0xFF2A3260), onSecondaryContainer = Color(0xFFDDE1FF),
            tertiary = Color(0xFF7FD8C4), onTertiary = Color(0xFF00382E),
            background = Color(0xFF0E1224), surface = Color(0xFF171C33), onSurface = Color(0xFFE8EAF6),
            surfaceVariant = Color(0xFF232A47), onSurfaceVariant = Color(0xFFC3C8E8),
            outline = Color(0xFF6C7398)
        ) else lightColorScheme(
            primary = Color(0xFF283593), onPrimary = Color.White,
            primaryContainer = Color(0xFFDDE1FF), onPrimaryContainer = Color(0xFF10173A),
            secondary = Color(0xFF4F5B92), onSecondary = Color.White,
            secondaryContainer = Color(0xFFE3E6F5), onSecondaryContainer = Color(0xFF1A1C2E),
            tertiary = Color(0xFF00695C), onTertiary = Color.White,
            background = Color(0xFFF4F5FB), surface = Color.White, onSurface = Color(0xFF1A1C2E),
            surfaceVariant = Color(0xFFE3E6F5), onSurfaceVariant = Color(0xFF44485F),
            outline = Color(0xFF757A94)
        )
    } else if (dark) darkColorScheme(
        primary = Color(0xFF4DB6AC), onPrimary = Color(0xFF00201C),
        primaryContainer = Color(0xFF00453C), onPrimaryContainer = Color(0xFFA7F2E8),
        secondary = Color(0xFF8FD6CC), onSecondary = Color(0xFF00201C),
        secondaryContainer = Color(0xFF1E3A36), onSecondaryContainer = Color(0xFFCDEDE7),
        tertiary = Color(0xFFB4D2A8), onTertiary = Color(0xFF1B3320),
        background = Color(0xFF101414), surface = Color(0xFF182020), onSurface = Color(0xFFE0E6E4),
        surfaceVariant = Color(0xFF22302E), onSurfaceVariant = Color(0xFFBCCBC7),
        outline = Color(0xFF6F827D)
    ) else lightColorScheme(
        primary = Teal, onPrimary = Color.White,
        primaryContainer = Color(0xFFCBEDE7), onPrimaryContainer = Color(0xFF00201C),
        secondary = Color(0xFF41695F), onSecondary = Color.White,
        secondaryContainer = Color(0xFFE0EEEB), onSecondaryContainer = Color(0xFF16201E),
        tertiary = Color(0xFF7A5A00), onTertiary = Color.White,
        background = Color(0xFFF3F7F6), surface = Color.White, onSurface = Color(0xFF16201E),
        surfaceVariant = Color(0xFFE0EEEB), onSurfaceVariant = Color(0xFF3F4946),
        outline = Color(0xFF6F7977)
    )
    MaterialTheme(
        colorScheme = com.prayagi.netraeco.festival.festiveScheme(colors),
        // Softer, rounder surfaces than the Material 3 defaults, the same treatment as the newer look.
        shapes = Shapes(
            extraSmall = RoundedCornerShape(8.dp),
            small = RoundedCornerShape(12.dp),
            medium = RoundedCornerShape(16.dp),
            large = RoundedCornerShape(20.dp),
            extraLarge = RoundedCornerShape(28.dp)
        ),
        content = content
    )
}

@OptIn(androidx.compose.foundation.ExperimentalFoundationApi::class)
@Composable
fun EcoScreen(
    resumeKey: Int,
    catalogLoader: suspend (Context) -> List<AppRow>? = { loadRows(it) },
    textLoader: (String) -> String? = { Net.fetchText(it, fresh = it == SocialPosts.URL) },
    selfChecker: suspend (Context) -> Pair<String, LatestRelease?> = { checkSelfUpdate(it) },
    requestedAppId: String? = null,
    onCloseApp: () -> Unit = {},
    currentRequestKey: Int = 0,
    themeMode: ThemeMode = ThemeMode.System,
    onThemeModeChange: (ThemeMode) -> Unit = {}
) {
    val context = LocalContext.current
    val connectivity = remember { context.getSystemService(android.net.ConnectivityManager::class.java) }
    var socialOnline by remember { mutableStateOf(false) }
    DisposableEffect(connectivity) {
        fun refresh() { socialOnline = connectivity?.getNetworkCapabilities(connectivity.activeNetwork)?.hasCapability(android.net.NetworkCapabilities.NET_CAPABILITY_VALIDATED) == true }
        val callback = object : android.net.ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: android.net.Network) { refresh() }
            override fun onLost(network: android.net.Network) { socialOnline = false }
            override fun onCapabilitiesChanged(network: android.net.Network, caps: android.net.NetworkCapabilities) { refresh() }
        }
        refresh()
        runCatching { connectivity?.registerDefaultNetworkCallback(callback) }
        onDispose { runCatching { connectivity?.unregisterNetworkCallback(callback) } }
    }
    var socialCountsDay by remember { mutableStateOf(SocialPosts.day(java.time.Instant.now())) }
    var socialCounts by remember { mutableStateOf<Map<String, Int>>(emptyMap()) }
    LaunchedEffect(resumeKey, socialOnline) {
        socialCounts = emptyMap()
        val raw = withContext(Dispatchers.IO) {
            val cm = context.getSystemService(android.net.ConnectivityManager::class.java)
            val caps = cm?.getNetworkCapabilities(cm.activeNetwork)
            if (caps?.hasCapability(android.net.NetworkCapabilities.NET_CAPABILITY_VALIDATED) == true) textLoader(SocialPosts.URL) else null
        }
        socialCountsDay = SocialPosts.day(java.time.Instant.now())
        socialCounts = SocialPosts.parse(raw, java.time.Instant.now())
    }
    // Keeps an explicit update check or installer verification alive across section changes.
    val screenScope = rememberCoroutineScope()
    val installActions = remember { EcoInstallActions() }
    val updateCheck = remember { EcoUpdateCheck() }
    var rows by remember { mutableStateOf<List<AppRow>?>(null) }
    var failed by remember { mutableStateOf(false) }
    var loading by remember { mutableStateOf(true) }
    var reload by remember { mutableIntStateOf(0) }
    var roadmap by remember { mutableStateOf<List<RoadmapItem>?>(null) }
    var upcoming by remember { mutableStateOf<List<UpcomingApp>>(emptyList()) }
    var upcomingUnavailable by remember { mutableStateOf(false) }
    var futureSelected by rememberSaveable { mutableStateOf(false) }
    var gamesSelected by rememberSaveable { mutableStateOf(false) }
    var updatesSelected by rememberSaveable { mutableStateOf(false) }
    var selectedAppId by rememberSaveable { mutableStateOf<String?>(null) }
    val detailAppId = requestedAppId ?: selectedAppId
    val closeDetail = { selectedAppId = null; if (requestedAppId != null) onCloseApp() }
    LaunchedEffect(currentRequestKey) { if (currentRequestKey > 0) { futureSelected = false; gamesSelected = false; updatesSelected = false } }
    var currentQuery by rememberSaveable { mutableStateOf("") }
    var futureQuery by rememberSaveable { mutableStateOf("") }
    var currentCatName by rememberSaveable { mutableStateOf<String?>(null) }
    val currentCat = AppCategory.values().firstOrNull { it.name == currentCatName }
    var futureCatName by rememberSaveable { mutableStateOf<String?>(null) }
    val futureCat = AppCategory.values().firstOrNull { it.name == futureCatName }
    val query = if (futureSelected) futureQuery else currentQuery
    val cat = if (futureSelected) futureCat else currentCat
    val setQuery: (String) -> Unit = { if (futureSelected) futureQuery = it else currentQuery = it }
    val setCat: (AppCategory?) -> Unit = { if (futureSelected) futureCatName = it?.name else currentCatName = it?.name }
    val currentListState = androidx.compose.foundation.lazy.rememberLazyListState()
    val futureListState = androidx.compose.foundation.lazy.rememberLazyListState()

    LaunchedEffect(resumeKey, reload) {
        val futureJson = withContext(Dispatchers.IO) { textLoader(Net.CATALOG_URL) }
        upcomingUnavailable = futureJson == null
        upcoming = futureJson?.let { Upcoming.parse(it) } ?: emptyList()
        roadmap = withContext(Dispatchers.IO) { textLoader(Roadmap.URL)?.let { Roadmap.parse(it) } }
        loading = true
        val result = catalogLoader(context)
        if (result == null) failed = true else { rows = result; failed = false }
        loading = false
    }

    androidx.compose.runtime.CompositionLocalProvider(androidx.compose.material3.LocalContentColor provides MaterialTheme.colorScheme.onSurface) {
    Column(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
        // Standard name/version/date header, with the separately approved social row directly below.
        var clockNow by remember { mutableStateOf(java.util.Date()) }
        LaunchedEffect(Unit) { while (true) { clockNow = java.util.Date(); delay(30_000) } }
        var ecoName by remember { mutableStateOf(NameGate.displayName(context)) }
        LaunchedEffect(Unit) { withContext(Dispatchers.IO) { NameGate.refresh(context) }; ecoName = NameGate.displayName(context) }
        val ownVersion = remember { try { context.packageManager.getPackageInfo(context.packageName, 0).versionName } catch (e: Exception) { null } ?: "Unavailable" }
        val todayCounts = if (socialOnline && SocialPosts.day(clockNow.toInstant()) == socialCountsDay) socialCounts else emptyMap()
        val publishedVersions = (rows ?: emptyList()).mapNotNull { r -> r.latest?.let { r.app.id to it.versionName } }.toMap()
        val pendingRoadmap = roadmap?.let { Roadmap.pending(it, publishedVersions) }
        // Owner order (25 Dec): the header travels with the page instead of staying pinned, so the whole
        // screen scrolls as one. These rows are the first items of every section list, drawn edge to edge.
        val pageTop: LazyListScope.() -> Unit = {
            item(key = "app-header") { EcoHeader(ecoName, ownVersion, clockNow) }
            item(key = "social-header") { SocialLogoRow(counts = todayCounts, modifier = Modifier.testTag("social-header")) }
            item(key = "ticker") { TickerStrip(pendingRoadmap) }
            pageItem("page-status") {
                if (failed && rows == null) {
                    Text("Unavailable: could not load the app list. Check your internet connection and tap Check again.", color = MaterialTheme.colorScheme.error)
                }
                if (failed && rows != null) {
                    Text("Could not refresh. Showing the last list that loaded.", style = MaterialTheme.typography.bodySmall)
                }
                Spacer(Modifier.height(4.dp))
            }
            if (detailAppId == null) stickyHeader(key = "section-controls-block") {
                // The header scrolls away; the section tabs and the appearance control stay reachable.
                Column(Modifier.fillMaxWidth().background(MaterialTheme.colorScheme.background).padding(horizontal = 16.dp)) {
                    Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        if (!futureSelected && !gamesSelected && !updatesSelected) Button(onClick = { futureSelected = false; updatesSelected = false; gamesSelected = false }, modifier = Modifier) { Text("Current", maxLines = 1) }
                        else OutlinedButton(onClick = { futureSelected = false; updatesSelected = false; gamesSelected = false }, modifier = Modifier) { Text("Current", maxLines = 1) }
                        if (futureSelected && !gamesSelected) Button(onClick = { futureSelected = true; updatesSelected = false; gamesSelected = false }, modifier = Modifier) { Text("Future", maxLines = 1) }
                        else OutlinedButton(onClick = { futureSelected = true; updatesSelected = false; gamesSelected = false }, modifier = Modifier) { Text("Future", maxLines = 1) }
                        if (gamesSelected) Button(onClick = { gamesSelected = false }, modifier = Modifier.testTag("games-tab")) { Text("Games", maxLines = 1) }
                        else OutlinedButton(onClick = { gamesSelected = true; updatesSelected = false }, modifier = Modifier.testTag("games-tab")) { Text("Games", maxLines = 1) }
                    }
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        TextButton(onClick = { updatesSelected = !updatesSelected; futureSelected = false; gamesSelected = false }) { Text(if (updatesSelected) "Back to store" else "Updates") }
                        // Appearance choice: follow the device, or hold light or dark for this phone only.
                        OutlinedButton(onClick = { onThemeModeChange(themeMode.next()) }, modifier = Modifier.testTag("theme-toggle")) {
                            Text("Theme: " + themeMode.label, maxLines = 1)
                        }
                    }
                }
            }
        }
        Column(Modifier.weight(1f)) {
            val sectionRows = if (futureSelected) emptyList() else rows ?: emptyList()
            val sectionUpcoming = if (futureSelected) upcoming else emptyList()
            val searching = query.isNotBlank()
            val shownRows = sectionRows.filter { matchesQuery(query, it.app.name, it.app.type, it.app.summary) }
            val shownUpcoming = sectionUpcoming.filter { matchesQuery(query, it.name, it.type, it.summary) }
            val catRows = sectionRows.map { it to AppCategories.classify(it.app.name, it.app.type, it.app.summary, it.app.categories) }
            val catUp = sectionUpcoming.map { it to AppCategories.classify(it.name, it.type, it.summary) }
            val usedCats = AppCategory.values().filter { c -> catRows.any { c in it.second } || catUp.any { c in it.second } }
            val listState = if (futureSelected) futureListState else currentListState
            if (detailAppId != null) {
                androidx.activity.compose.BackHandler(onBack = closeDetail)
                LazyColumn(Modifier.weight(1f).testTag("handoff-app"), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    pageTop()
                    pageItem { OutlinedButton(onClick = closeDetail) { Text("Back to all apps") } }
                    pageItem { Text("App update page", style = MaterialTheme.typography.titleLarge) }
                    val requestedRow = rows?.firstOrNull { it.app.id == detailAppId }
                    when {
                        loading -> pageItem { Text("Loading app details...") }
                        failed -> pageItem { Text("Unavailable: could not refresh app details. No download started."); OutlinedButton(onClick = { reload++ }) { Text("Check again") } }
                        requestedRow == null -> pageItem { Text("Unavailable: this app is not in the current catalog. No download started.") }
                        else -> pageItem { AppCard(requestedRow, pendingRoadmap, actionScope = screenScope, installActions = installActions) { reload++ } }
                    }
                    item { SocialLogoRow(counts = todayCounts, modifier = Modifier.padding(horizontal = 16.dp).testTag("social-footer")) }
                }
            } else if (gamesSelected) {
                val gameRows = (rows ?: emptyList()).filter { GamesDirectory.isGame(it.app) }
                LazyColumn(Modifier.weight(1f).testTag("games-list"), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    pageTop()
                    pageItem(key = "games-heading") { Column {
                        Text("Games", style = MaterialTheme.typography.headlineSmall)
                        Text("Released games and plans are separate. Planned games have no download or install action.", style = MaterialTheme.typography.bodyMedium)
                    } }
                    pageItem(key = "games-current") { Text("In the current catalog", style = MaterialTheme.typography.titleMedium) }
                    if (loading) pageItem { Text("Checking game catalog...") }
                    else if (failed) pageItem { Text("Game catalog could not be refreshed. Availability is unverified.") }
                    else if (gameRows.isEmpty()) pageItem { Text("No released games could be found in the loaded catalog.") }
                    pageItems(gameRows, key = { "game-" + it.app.id }) { row -> StoreBrowseRow(row, screenScope, installActions) { selectedAppId = row.app.id } }
                    pageItem(key = "games-planned") { Text("Planned games · not released", style = MaterialTheme.typography.titleMedium) }
                    pageItems(GamesDirectory.plansNotInCatalog(rows ?: emptyList()), key = { "game-plan-" + it.id }) { plan -> UpcomingCard(plan, emptyList()) }
                    item(key = "games-social") { SocialLogoRow(counts = todayCounts, modifier = Modifier.padding(horizontal = 16.dp).testTag("social-footer")) }
                }
            } else if (updatesSelected) {
                LazyColumn(Modifier.weight(1f)) { pageTop(); item { StoreUpdatesPanel(rows ?: emptyList(), screenScope, installActions) }; item { SocialLogoRow(counts = todayCounts, modifier = Modifier.padding(horizontal = 16.dp).testTag("social-footer")) } }
            } else {
            LazyColumn(modifier = Modifier.weight(1f).testTag(if (futureSelected) "future-list" else "current-list"), state = listState, verticalArrangement = Arrangement.spacedBy(14.dp)) {
                pageTop()
                pageItem(key = "request-entry") { RequestAppEntry() }
                pageItem(key = "section-controls") {
                    Column {
            Text(if (futureSelected) "Planned apps. Not released; no download or install. Dates are estimates, not promises." else "Released apps. Download availability is checked for each app.", style = MaterialTheme.typography.bodySmall)
            Spacer(Modifier.height(8.dp))
            if (rows != null) {
                OutlinedTextField(
                    value = query,
                    onValueChange = { setQuery(it.take(60)) },
                    modifier = Modifier.fillMaxWidth(),
                    singleLine = true,
                    label = { Text("Search apps") },
                    trailingIcon = { if (searching) TextButton(onClick = { setQuery("") }) { Text("Clear") } }
                )
                Spacer(Modifier.height(8.dp))
            }
                    }
                }
                pageItem(key = "category-controls") {
            if (rows != null && !searching && usedCats.size > 1) {
                Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (cat == null) Button(onClick = { setCat(null) }) { Text("All", maxLines = 1) } else OutlinedButton(onClick = { setCat(null) }) { Text("All", maxLines = 1) }
                    usedCats.forEach { c ->
                        if (cat == c) Button(onClick = { setCat(null) }) { Text(c.label, maxLines = 1) } else OutlinedButton(onClick = { setCat(c) }) { Text(c.label, maxLines = 1) }
                    }
                }
                Spacer(Modifier.height(8.dp))
            }
                }
                if (searching) {
                    if (shownRows.isEmpty() && shownUpcoming.isEmpty()) {
                        pageItem(key = "nomatch") { Text("No app matches \"" + query.trim() + "\".", style = MaterialTheme.typography.bodyMedium) }
                    }
                    pageItems(mergedEcoEntries(shownRows, shownUpcoming, pendingRoadmap), key = { it.itemKey }) { e ->
                        when (e) {
                            is EcoEntry.Live -> StoreBrowseRow(e.row, screenScope, installActions) { selectedAppId = e.row.app.id }
                            is EcoEntry.Soon -> UpcomingCard(e.up, pendingRoadmap)
                        }
                    }
                    item(key = "social-footer") { SocialLogoRow(counts = todayCounts, modifier = Modifier.padding(horizontal = 16.dp).testTag("social-footer")) }
                    return@LazyColumn
                }
                val picked = cat
                if (picked != null) {
                    val inRows = catRows.filter { picked in it.second }.map { it.first }
                    val inUp = catUp.filter { picked in it.second }.map { it.first }
                    pageItem(key = "cat-head") { Text(picked.label + ": " + (inRows.size + inUp.size) + (if (inRows.size + inUp.size == 1) " app" else " apps") + ". An app can be in more than one group, based on what it does.", style = MaterialTheme.typography.bodyMedium) }
                    pageItems(mergedEcoEntries(inRows, inUp, pendingRoadmap), key = { it.itemKey }) { e ->
                        when (e) {
                            is EcoEntry.Live -> StoreBrowseRow(e.row, screenScope, installActions) { selectedAppId = e.row.app.id }
                            is EcoEntry.Soon -> UpcomingCard(e.up, pendingRoadmap)
                        }
                    }
                    item(key = "social-footer") { SocialLogoRow(counts = todayCounts, modifier = Modifier.padding(horizontal = 16.dp).testTag("social-footer")) }
                    return@LazyColumn
                }
                if (!futureSelected) {
                pageItem(key = "intro") {
                    Column {
                        Text("All Netra apps in one place. Netra by Prayagi Team.", style = MaterialTheme.typography.bodyMedium)
                        Spacer(Modifier.height(8.dp))
                        Text("Updates are checked automatically when the app list loads.", style = MaterialTheme.typography.bodySmall)
                    }
                }
                pageItem(key = "downloads") { DownloadManagerCard(rows ?: emptyList(), actionScope = screenScope, installActions = installActions) }
                pageItem(key = "community") { Card(Modifier.fillMaxWidth()) { Column(Modifier.padding(16.dp)) { AppCommunityLinks("netra-eco") } } }
                pageItem(key = "festival") { FestivalBannerCard(modifier = Modifier.fillMaxWidth()) }
                }
                if (futureSelected && sectionUpcoming.isEmpty()) pageItem(key = "future-empty") { Text(if (upcomingUnavailable) "Planned apps could not be loaded. Check your connection and retry." else "No planned apps are listed right now.") }
                pageItems(mergedEcoEntries(sectionRows, sectionUpcoming, pendingRoadmap), key = { it.itemKey }) { e ->
                    when (e) {
                        is EcoEntry.Live -> StoreBrowseRow(e.row, screenScope, installActions) { selectedAppId = e.row.app.id }
                        is EcoEntry.Soon -> UpcomingCard(e.up, pendingRoadmap)
                    }
                }
                if (!futureSelected) {
                pageItem(key = "timespeak") { TimeSpeakCard() }
                pageItem(key = "usage") { UsageCard() }
                pageItem(key = "crash") { CrashReportCard() }
                pageItem(key = "perms") { PermissionsCard(ecoPermissions()) }
                }
                item(key = "social-footer") { SocialLogoRow(counts = todayCounts, modifier = Modifier.padding(horizontal = 16.dp).testTag("social-footer")) }
            }
            }
        }
    }
}
}

/** A page row that keeps the 16 dp side margin now that the list runs edge to edge. */
private fun LazyListScope.pageItem(key: Any? = null, content: @Composable () -> Unit) {
    item(key = key) { Column(Modifier.fillMaxWidth().padding(horizontal = 16.dp)) { content() } }
}

private fun <T> LazyListScope.pageItems(list: List<T>, key: ((T) -> Any)? = null, content: @Composable (T) -> Unit) {
    items(list, key = key) { entry -> Column(Modifier.fillMaxWidth().padding(horizontal = 16.dp)) { content(entry) } }
}

@Composable
private fun StatusPill(status: Status) {
    val good = status == Status.UpToDate
    val warn = status == Status.UpdateAvailable
    val darkSurface = MaterialTheme.colorScheme.background.luminance() < 0.5f
    val bg = when {
        good && darkSurface -> Color(0xFF1B4D2E)
        good -> Color(0xFFD7F0DD)
        warn && darkSurface -> Color(0xFF4A3A10)
        warn -> Color(0xFFFFE9B8)
        else -> MaterialTheme.colorScheme.surfaceVariant
    }
    val fg = when {
        good && darkSurface -> Color(0xFFB6E8C3)
        good -> Color(0xFF1B5E20)
        warn && darkSurface -> Color(0xFFFFD98A)
        warn -> Color(0xFF6D4C00)
        else -> MaterialTheme.colorScheme.onSurface
    }
    Box(Modifier.clip(RoundedCornerShape(50)).background(bg).padding(horizontal = 10.dp, vertical = 4.dp)) {
        Text(statusLabel(status), color = fg, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold)
    }
}

@Composable
fun AppCard(row: AppRow, pendingRoadmap: List<RoadmapItem>?, actionScope: kotlinx.coroutines.CoroutineScope? = null, installActions: EcoInstallActions? = null, onChanged: () -> Unit) {
    // Owner rule (3 Nov): an app whose release cannot be verified is hidden from the list, never shown as Unavailable.
    if (HumanSafetyHold.matches(row.app.repo, row.app.packageName) && !HumanSafetyHold.allowed(row.latest)) return
    val context = LocalContext.current
    val localScope = rememberCoroutineScope()
    val scope = actionScope ?: localScope
    var busy by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf<String?>(null) }
    var progress by remember { mutableStateOf<String?>(null) }
    val status = storeStatus(row)
    val latestMinSdk = row.latest?.minSdk
    val latestIncompatible = latestMinSdk != null && android.os.Build.VERSION.SDK_INT < latestMinSdk

    Card(
        Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        elevation = CardDefaults.cardElevation(defaultElevation = 3.dp)
    ) {
        Column(Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                AppIcon(row.app, 48.dp)
                Spacer(Modifier.padding(start = 12.dp))
                Column(Modifier.weight(1f)) {
                    Text(row.app.name, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                    if (row.app.type.isNotBlank()) Text(row.app.type, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
                    Text(AppCategories.classify(row.app.name, row.app.type, row.app.summary, row.app.categories).joinToString(" · ") { it.label }, style = MaterialTheme.typography.labelSmall, maxLines = 1)
                }
                StatusPill(status)
            }
            if (row.installed != null && latestIncompatible) {
                Spacer(Modifier.height(6.dp))
                Text("No security updates or any further updates possible due to Android limit.",
                    style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.error)
            }
            Spacer(Modifier.height(16.dp))
            StoreReleaseFacts(row)
            Spacer(Modifier.height(12.dp))
            if (!row.deviceStateKnown) Text("Device status Unknown. Check again before installing.", color = MaterialTheme.colorScheme.error)
            else if (status == Status.NotInstalled || status == Status.UpdateAvailable) {
                if (latestIncompatible) Text("Requires Android " + latestMinSdk + " or newer - this device cannot install or update to it.")
                else AppDownloadButton(row, status, actionScope = scope, installActions = installActions)
            }
            if (row.installed != null) StoreInstalledActions(row)
            Spacer(Modifier.height(18.dp))
            Text("About this app", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            Spacer(Modifier.height(8.dp))
            Text(row.app.summary, style = MaterialTheme.typography.bodyMedium)
            val notes = usefulNotes(row.latest?.notes.orEmpty())
            if (notes.isNotBlank()) {
                Spacer(Modifier.height(8.dp))
                Column(
                    Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(MaterialTheme.colorScheme.primary.copy(alpha = 0.10f)).padding(10.dp)
                ) {
                    Text("What's new in " + (row.latest?.versionName ?: ""), style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(4.dp))
                    Text(notes.take(600), style = MaterialTheme.typography.bodySmall)
                }
            }
            Spacer(Modifier.height(18.dp))
            Text("Data safety", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            Text("Read this app's privacy policy and permission disclosures. No blanket data-collection claim is made.", style = MaterialTheme.typography.bodySmall)
            val privacyUrl = row.app.privacyUrl.takeIf { it.isNotBlank() }
            if (privacyUrl != null) TextButton(onClick = { context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(privacyUrl))) }) { Text("Privacy policy") }
            Spacer(Modifier.height(18.dp))
            Text("Ratings & reviews", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            Text("No verified ratings available. Reviews are not collected here yet.", style = MaterialTheme.typography.bodySmall)
            // Next planned release for this app, from the roadmap. Live countdown, approximate, may come earlier or later.
            val nextPlan = pendingRoadmap?.let { Roadmap.nextFor(it, row.app.id) }
            Spacer(Modifier.height(8.dp))
            Column(Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).background(MaterialTheme.colorScheme.surfaceVariant).padding(10.dp)) {
                Text("Next planned release", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
                val planEta = nextPlan?.etaMillis
                if (nextPlan != null && planEta != null) {
                    Text(nextPlan.title, style = MaterialTheme.typography.bodySmall)
                    LiveCountdown(planEta, true)
                    Text("Approximate, it may arrive a little earlier or later.", style = MaterialTheme.typography.labelSmall)
                } else {
                    Text("Unavailable", fontWeight = FontWeight.Medium)
                    Text(if (pendingRoadmap == null) "The roadmap could not be read." else "No planned release with an ETA is set for this app.", style = MaterialTheme.typography.labelSmall)
                }
            }
            AppCommunityLinks(row.app.id)
            PreviewBlock(row.app.id)
            message?.let { Spacer(Modifier.height(4.dp)); Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.error) }
            progress?.let { Spacer(Modifier.height(4.dp)); Text(it, style = MaterialTheme.typography.bodySmall) }
        }
    }
}

private suspend fun checkSelfUpdate(context: Context): Pair<String, LatestRelease?> = withContext(Dispatchers.IO) {
    val self = Net.selfApp(context)
    val installed = Net.installed(context, self.packageName)
    val latest = Net.fetchLatest(self)
    val status = statusForRelease(installed?.first, installed?.second, latest)
    selfUpdateMessage(installed?.second.orEmpty().ifBlank { "Unavailable" }, status, latest?.versionName) to
        latest.takeIf { status == Status.UpdateAvailable }
}

@Composable
private fun UsageCard() {
    val context = LocalContext.current
    var on by remember { mutableStateOf(UsagePing.isEnabled(context)) }
    Card(Modifier.fillMaxWidth(), shape = RoundedCornerShape(18.dp)) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
            Column(Modifier.weight(1f)) {
                Text("Share anonymous usage count", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold)
                Text("Once a day the app adds 1 to a public counter so the Netra site can show roughly how many people use it. No ID, no location, no files. Off by default: nothing is sent unless you turn it on.", style = MaterialTheme.typography.bodySmall)
            }
            Switch(checked = on, onCheckedChange = { on = it; UsagePing.setEnabled(context, it) })
        }
    }
}

/** Shared production header, rendered by the brand regression test at a narrow phone width. */
@Composable
fun EcoHeader(ecoName: String, ownVersion: String, clockNow: java.util.Date) {
    Box(
            Modifier.fillMaxWidth()
                .background(Brush.verticalGradient(listOf(Teal, TealDark)))
                .statusBarsPadding()
                .heightIn(min = 56.dp)
                .padding(horizontal = 16.dp, vertical = 6.dp),
            contentAlignment = Alignment.CenterStart
        ) {
            BoxWithConstraints(Modifier.fillMaxWidth()) {
                val stacked = maxWidth < 340.dp || androidx.compose.ui.platform.LocalDensity.current.fontScale > 1.1f
                val date = java.text.SimpleDateFormat("EEE d MMM, HH:mm", java.util.Locale.getDefault()).format(clockNow)
                if (stacked) {
                    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(ecoName, fontSize = 18.sp, color = Color.White, fontWeight = FontWeight.Bold)
                        Text("v$ownVersion | Netra Ecosystem", fontSize = 12.sp, color = Color(0xFFD0ECE8))
                        Text(date, fontSize = 12.sp, color = Color(0xFFD0ECE8))
                    }
                } else {
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
                        Column(Modifier.weight(1f).padding(end = 8.dp)) {
                            Text(ecoName, fontSize = 18.sp, color = Color.White, fontWeight = FontWeight.Bold, maxLines = 1)
                            Text("v$ownVersion | Netra Ecosystem", fontSize = 12.sp, color = Color(0xFFD0ECE8), maxLines = 1)
                        }
                        Text(date, fontSize = 12.sp, color = Color(0xFFD0ECE8), maxLines = 1)
                    }
                }
            }
        }
}
