package com.example.data

data class CatalogApp(
    val id: String,
    val name: String,
    val type: String,
    val summary: String,
    val packageName: String,
    val repo: String,
    val siteUrl: String,
    val privacyUrl: String,
    val minAndroid: String = "7.0",
    val latestJsonUrl: String? = null,
    val apkUrl: String? = null,
    val versionCode: Int = 1,
    val versionName: String = "1.0.0",
    val sizeBytes: Long = 5242880
)

data class UpcomingApp(
    val id: String,
    val name: String,
    val type: String,
    val summary: String,
    val eta: String,
    val features: List<String>
)

data class RoadmapItem(
    val title: String,
    val status: String,
    val eta: String,
    val apps: List<String>,
    val text: String? = null
)

object NetraRepository {
    val catalogApps = listOf(
        CatalogApp(
            id = "battery-sentinel",
            name = "Netra Battery Sentinel Pro",
            type = "Battery and device health app",
            summary = "Android battery and charging readings, heat and charge-target alerts, consent-based power-saving tools, and last observed full-charge session history.",
            packageName = "com.aistudio.batterysentinel.ntra",
            repo = "prayagi-store-and-services/-Battery-Sentinel-Pro-Netra",
            siteUrl = "https://prayagi-store-and-services.github.io/-Battery-Sentinel-Pro-Netra/",
            privacyUrl = "https://prayagi-store-and-services.github.io/-Battery-Sentinel-Pro-Netra/privacy.html",
            versionName = "2.2.8",
            versionCode = 228,
            apkUrl = "https://github.com/prayagi-store-and-services/-Battery-Sentinel-Pro-Netra/releases/download/v2.2.8/app-release.apk",
            sizeBytes = 4850000
        ),
        CatalogApp(
            id = "kbc",
            name = "Netra KBC",
            type = "Game",
            summary = "An adaptive 17-question reasoning quiz game for Android with anti-cheat temperature checks.",
            packageName = "com.aistudio.reasoningquiz.tark",
            repo = "prayagi-store-and-services/KBC",
            siteUrl = "https://prayagi-store-and-services.github.io/KBC/",
            privacyUrl = "https://prayagi-store-and-services.github.io/KBC/privacy.html",
            versionName = "1.1.42",
            versionCode = 142,
            apkUrl = "https://github.com/prayagi-store-and-services/KBC/releases/download/v1.1.42/app-release.apk",
            sizeBytes = 6200000
        ),
        CatalogApp(
            id = "netra-hub",
            name = "Netra Human Safety",
            type = "Security application",
            summary = "Android safety dashboard with sensor tools, SOS, earthquake information and official IMD subdivision / NDMA CAP reports matched on phone.",
            packageName = "com.aistudio.netrasensorhub.kxmpzq",
            repo = "prayagi-store-and-services/netra-hub",
            siteUrl = "https://prayagi-store-and-services.github.io/netra-hub/",
            privacyUrl = "https://prayagi-store-and-services.github.io/netra-hub/privacy.html",
            versionName = "1.5.8",
            versionCode = 84,
            apkUrl = "https://github.com/prayagi-store-and-services/netra-hub/releases/download/v1.5.8/app-release.apk",
            sizeBytes = 4455670
        ),
        CatalogApp(
            id = "prayagi-privacy",
            name = "Netra Privacy Guard",
            type = "Privacy application",
            summary = "A dedicated privacy app for microphone and camera transparency, overlay alerts, and accessibility service checks.",
            packageName = "com.aistudio.sensorguard.prvsec",
            repo = "prayagi-store-and-services/prayagi-Privacy-",
            siteUrl = "https://prayagi-store-and-services.github.io/prayagi-Privacy-/",
            privacyUrl = "https://prayagi-store-and-services.github.io/prayagi-Privacy-/privacy.html",
            versionName = "1.4.22",
            versionCode = 142,
            apkUrl = "https://github.com/prayagi-store-and-services/prayagi-Privacy-/releases/download/v1.4.22/app-release.apk",
            sizeBytes = 3900000
        ),
        CatalogApp(
            id = "netra-trikaal",
            name = "Netra Trikaal",
            type = "Vedic astrology app",
            summary = "On-device kundli, dasha, transits, a daily panchang card and rashifal from your saved birth profile. Hindi and English.",
            packageName = "com.prayagi.netratrikaal",
            repo = "prayagi-store-and-services/netra-trikaal",
            siteUrl = "https://prayagi-store-and-services.github.io/netra-trikaal/",
            privacyUrl = "https://prayagi-store-and-services.github.io/netra-trikaal/privacy.html",
            versionName = "1.2.0",
            versionCode = 120,
            apkUrl = "https://github.com/prayagi-store-and-services/netra-trikaal/releases/download/v1.2.0/app-release.apk",
            sizeBytes = 5500000
        ),
        CatalogApp(
            id = "netra-player",
            name = "Netra Player",
            type = "Video and MP3 player",
            summary = "A simple video and MP3 player for Android. Plays video and music files stored on your phone with background audio.",
            packageName = "com.prayagi.netraplayer",
            repo = "prayagi-store-and-services/netra-player",
            siteUrl = "https://prayagi-store-and-services.github.io/netra-player/",
            privacyUrl = "https://prayagi-store-and-services.github.io/netra-player/privacy.html",
            versionName = "1.2.0",
            versionCode = 120,
            apkUrl = "https://github.com/prayagi-store-and-services/netra-player/releases/download/v1.2.0/app-release.apk",
            sizeBytes = 7100000
        ),
        CatalogApp(
            id = "netra-eco",
            name = "Netra Ecosystem",
            type = "All Netra apps in one place",
            summary = "Browse released and planned Netra apps, read descriptions and release notes, and download verified updates.",
            packageName = "com.prayagi.netraeco",
            repo = "prayagi-store-and-services/netra-eco-app",
            siteUrl = "https://prayagi-store-and-services.github.io/netra-eco/",
            privacyUrl = "https://prayagi-store-and-services.github.io/netra-eco/privacy.html",
            versionName = "1.3.4",
            versionCode = 134,
            apkUrl = "https://github.com/prayagi-store-and-services/netra-eco-app/releases/download/v1.3.4/app-release.apk",
            sizeBytes = 4100000
        ),
        CatalogApp(
            id = "netra-charge",
            name = "Netra Charge",
            type = "Battery and charger voice announcements",
            summary = "A very small free app that speaks four things: Connected, Disconnected, Full charge and Low battery.",
            packageName = "com.netracharge.app",
            repo = "prayagi-store-and-services/netra-charge",
            siteUrl = "https://prayagi-store-and-services.github.io/netra-eco/",
            privacyUrl = "https://prayagi-store-and-services.github.io/netra-eco/privacy.html",
            versionName = "0.1.0",
            versionCode = 10,
            apkUrl = "https://prayagi-store-and-services.github.io/netra-eco/downloads/netra-charge/app-release.apk",
            sizeBytes = 2500000
        )
    )

    val upcomingApps = listOf(
        UpcomingApp(
            id = "netra-one",
            name = "Netra One",
            type = "Android voice command layer (beta)",
            summary = "Voice command layer for the Netra apps, working on-device and understanding Hindi and Hinglish.",
            eta = "Private testing",
            features = listOf(
                "Voice commands for Netra apps on-device",
                "Understands Hindi and Hinglish",
                "First beta v0.4.0 in private testing"
            )
        ),
        UpcomingApp(
            id = "netra-intruder",
            name = "Netra Intruder",
            type = "Anti-theft Android app",
            summary = "Takes a photo after a wrong unlock attempt and warns you if SIM card is changed. On-device privacy.",
            eta = "2026-10-25",
            features = listOf(
                "Photo after wrong unlock attempt",
                "Optional photo at every unlock (Android 14+)",
                "Optional app activity log (on-device only)"
            )
        ),
        UpcomingApp(
            id = "netra-travel-rider",
            name = "Netra Travel Rider",
            type = "Offline Bluetooth intercom for riders",
            summary = "Push-to-talk voice intercom for motorbike riders over Bluetooth and Wi-Fi Direct. No internet required.",
            eta = "2026-11-22",
            features = listOf(
                "Push-to-talk intercom over Bluetooth & Wi-Fi Direct",
                "Join by scanning creator QR or channel code",
                "Offline map with GPS position and SOS alert"
            )
        ),
        UpcomingApp(
            id = "netra-neg",
            name = "Netra Neg",
            type = "Private gift ledger",
            summary = "Local gift ledger with optional encrypted own-Google-Drive backup and restore.",
            eta = "2026-11-07",
            features = listOf(
                "Private gift and occasion ledger",
                "Optional encrypted backup in your own Google Drive"
            )
        ),
        UpcomingApp(
            id = "netra-dialer",
            name = "Netra Dialer",
            type = "Android dialer & verified business calling",
            summary = "Privacy-first personal and business calling, spam protection, call recording, and verified-business Voice AI.",
            eta = "Planned",
            features = listOf(
                "Personal & business calling, T9 search, dual-SIM support",
                "Offline spam protection and call recording",
                "Verified-business Voice AI assistant"
            )
        )
    )

    val roadmapItems = listOf(
        RoadmapItem(
            title = "Standard header and scrolling across all Netra apps",
            status = "Released",
            eta = "2026-10-04",
            apps = listOf("netra-hub", "bspn", "prayagi-privacy", "kbc", "netra-player"),
            text = "Header shows only name, version and date/time, everything else scrolls cleanly."
        ),
        RoadmapItem(
            title = "Battery Sentinel 2.2.8: Card spacing and saver restore fixes",
            status = "Released in v2.2.8",
            eta = "2026-10-23",
            apps = listOf("bspn"),
            text = "Devices and Logs screens now use the same card spacing as other Netra apps."
        ),
        RoadmapItem(
            title = "Human Safety: Earthquake monitoring (within 200 km)",
            status = "Released in v1.4.19",
            eta = "2026-10-18",
            apps = listOf("netra-hub"),
            text = "Reads USGS feed for quakes magnitude 2.5 and above within 200 km."
        ),
        RoadmapItem(
            title = "Privacy Guard: Overlay permission check & accessibility warnings",
            status = "Released in v1.4.22",
            eta = "2026-10-22",
            apps = listOf("prayagi-privacy"),
            text = "Travel checking and site blocking in one tools card with test alert button."
        ),
        RoadmapItem(
            title = "KBC: Adaptive sizing and no repeated questions",
            status = "Released in v1.1.42",
            eta = "2026-11-01",
            apps = listOf("kbc"),
            text = "Phone/tablet adaptive sizing (600/840 dp classes) and smart-class distance viewing."
        )
    )
}
