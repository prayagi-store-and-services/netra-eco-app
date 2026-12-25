package com.prayagi.netraeco

import android.app.Application
import android.graphics.Bitmap
import android.graphics.Canvas
import androidx.activity.ComponentActivity
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollToKey
import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/**
 * Real store screens in both appearances, and the appearance control itself.
 * The PNGs under build/outputs are the visual evidence for the 1.3.5 preview.
 */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w360dp-h800dp-xxhdpi", sdk = [34], application = Application::class)
class ThemeLookScreenshotTest {
    @get:Rule val rule = createAndroidComposeRule<ComponentActivity>()
    private val catalog = """{"upcoming":[{"id":"future-one","name":"Future Alpha","type":"Planned","summary":"Not released"}]}"""
    private val currentApp = CatalogApp("fixture", "Current Alpha", "Utility", "Released fixture", "", "test.fixture", "", "")
    private val secondApp = CatalogApp("second", "Current Beta", "Security", "Released fixture", "", "test.second", "", "")

    private fun show(mode: ThemeMode, onModeChange: (ThemeMode) -> Unit = {}) {
        rule.setContent {
            NetraTheme(mode) {
                EcoScreen(0,
                    catalogLoader = { listOf(AppRow(currentApp, null, null), AppRow(secondApp, null, null)) },
                    textLoader = { if (it == Net.CATALOG_URL) catalog else null },
                    selfChecker = { "Fixture checked" to null },
                    themeMode = mode,
                    onThemeModeChange = onModeChange)
            }
        }
        rule.waitUntil(10000) { rule.onAllNodesWithText("Search apps").fetchSemanticsNodes().isNotEmpty() }
        rule.waitForIdle()
    }

    private fun shot(name: String) = rule.runOnIdle {
        val view = rule.activity.window.decorView
        val bitmap = Bitmap.createBitmap(view.width, view.height, Bitmap.Config.ARGB_8888)
        view.draw(Canvas(bitmap))
        File("build/outputs/theme-$name.png").apply { parentFile.mkdirs() }.outputStream().use {
            assertTrue(bitmap.compress(Bitmap.CompressFormat.PNG, 100, it))
        }
        bitmap.recycle()
    }

    @Test fun lightAppearance() {
        show(ThemeMode.Light)
        shot("light")
        rule.onNodeWithTag("current-list").performScrollToKey("l-fixture")
        shot("light-list")
    }

    @Test fun darkAppearance() {
        show(ThemeMode.Dark)
        shot("dark")
        rule.onNodeWithTag("current-list").performScrollToKey("l-fixture")
        shot("dark-list")
    }

    @Test fun darkAppearanceShowsTheSameApps() {
        show(ThemeMode.Dark)
        rule.onNodeWithTag("current-list").performScrollToKey("l-fixture")
        rule.onNodeWithText("Current Alpha").assertExists()
        rule.onNodeWithTag("current-list").performScrollToKey("section-controls")
        rule.onNodeWithText("Theme: Dark").assertExists()
    }

    @Test fun controlAsksForTheNextAppearance() {
        var picked: ThemeMode? = null
        show(ThemeMode.System) { picked = it }
        rule.onNodeWithTag("current-list").performScrollToKey("section-controls")
        rule.onNodeWithTag("theme-toggle").performClick()
        assertEquals(ThemeMode.Light, picked)
    }

    @Test fun savedAppearanceComesBackAndUnknownValueFallsBackToSystem() {
        val context = org.robolectric.RuntimeEnvironment.getApplication()
        assertEquals(ThemeMode.System, ThemeMode.load(context))
        ThemeMode.save(context, ThemeMode.Dark)
        assertEquals(ThemeMode.Dark, ThemeMode.load(context))
        assertEquals(ThemeMode.System, ThemeMode.Dark.next())
        assertEquals(ThemeMode.Light, ThemeMode.System.next())
        assertTrue(ThemeMode.Light.isDark(false) == false)
        assertTrue(ThemeMode.System.isDark(true))
    }
}
