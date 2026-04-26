package com.authservice.demo.android.ui.playground

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.ArrowBack
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Dashboard
import androidx.compose.material.icons.outlined.Description
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.GridView
import androidx.compose.material.icons.outlined.Inbox
import androidx.compose.material.icons.outlined.Layers
import androidx.compose.material.icons.outlined.Menu
import androidx.compose.material.icons.outlined.Notifications
import androidx.compose.material.icons.outlined.Palette
import androidx.compose.material.icons.outlined.PlayArrow
import androidx.compose.material.icons.outlined.Science
import androidx.compose.material.icons.outlined.TextFields
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.NavigationDrawerItem
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.rememberDrawerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.unit.dp
import com.authservice.demo.android.ui.components.ThemeControls
import com.authservice.demo.android.ui.nav.PlaygroundSlugs
import com.authservice.demo.android.ui.playground.pages.ColorsPage
import com.authservice.demo.android.ui.playground.pages.ComponentsPage
import com.authservice.demo.android.ui.playground.pages.DataPage
import com.authservice.demo.android.ui.playground.pages.FeedbackPage
import com.authservice.demo.android.ui.playground.pages.FormsPage
import com.authservice.demo.android.ui.playground.pages.MotionPage
import com.authservice.demo.android.ui.playground.pages.ObservabilityPage
import com.authservice.demo.android.ui.playground.pages.OverlaysPage
import com.authservice.demo.android.ui.playground.pages.PatternsPage
import com.authservice.demo.android.ui.playground.pages.TypographyPage
import kotlinx.coroutines.launch

private data class PlaygroundEntry(
    val slug: String,
    val label: String,
    val icon: ImageVector,
    val section: Section,
) {
    enum class Section(val label: String) {
        Foundations("Foundations"),
        Components("Components"),
        Patterns("Patterns"),
        Observability("Observability"),
    }
}

private val Entries = listOf(
    PlaygroundEntry(PlaygroundSlugs.OVERVIEW, "Overview", Icons.Outlined.Dashboard, PlaygroundEntry.Section.Foundations),
    PlaygroundEntry(PlaygroundSlugs.TYPOGRAPHY, "Typography", Icons.Outlined.TextFields, PlaygroundEntry.Section.Foundations),
    PlaygroundEntry(PlaygroundSlugs.COLORS, "Colors", Icons.Outlined.Palette, PlaygroundEntry.Section.Foundations),
    PlaygroundEntry(PlaygroundSlugs.MOTION, "Motion", Icons.Outlined.PlayArrow, PlaygroundEntry.Section.Foundations),
    PlaygroundEntry(PlaygroundSlugs.COMPONENTS, "Components", Icons.Outlined.GridView, PlaygroundEntry.Section.Components),
    PlaygroundEntry(PlaygroundSlugs.FORMS, "Forms", Icons.Outlined.Edit, PlaygroundEntry.Section.Components),
    PlaygroundEntry(PlaygroundSlugs.FEEDBACK, "Feedback", Icons.Outlined.Notifications, PlaygroundEntry.Section.Components),
    PlaygroundEntry(PlaygroundSlugs.OVERLAYS, "Overlays", Icons.Outlined.Layers, PlaygroundEntry.Section.Components),
    PlaygroundEntry(PlaygroundSlugs.DATA, "Data", Icons.Outlined.Inbox, PlaygroundEntry.Section.Components),
    PlaygroundEntry(PlaygroundSlugs.PATTERNS, "Patterns", Icons.Outlined.AutoAwesome, PlaygroundEntry.Section.Patterns),
    PlaygroundEntry(PlaygroundSlugs.OBSERVABILITY, "Observability", Icons.Outlined.Science, PlaygroundEntry.Section.Observability),
)

@Composable
fun PlaygroundScaffold(onBack: () -> Unit) {
    var activeSlug by remember { mutableStateOf(PlaygroundSlugs.OVERVIEW) }
    val widthDp = LocalConfiguration.current.screenWidthDp
    val useRail = widthDp >= 600

    if (useRail) {
        Scaffold(
            topBar = {
                TopAppBar(
                    title = { Text("Playground") },
                    navigationIcon = {
                        IconButton(onClick = onBack) {
                            Icon(Icons.Outlined.ArrowBack, contentDescription = "Back")
                        }
                    },
                    actions = { ThemeControls() },
                )
            },
        ) { padding ->
            Row(modifier = Modifier.fillMaxSize().padding(padding)) {
                NavigationRail {
                    Entries.forEach { entry ->
                        NavigationRailItem(
                            selected = entry.slug == activeSlug,
                            onClick = { activeSlug = entry.slug },
                            icon = { Icon(entry.icon, contentDescription = null) },
                            label = { Text(entry.label, style = MaterialTheme.typography.labelSmall) },
                        )
                    }
                }
                Box(modifier = Modifier.weight(1f).fillMaxSize()) {
                    PlaygroundContent(slug = activeSlug)
                }
            }
        }
    } else {
        val drawerState = rememberDrawerState(initialValue = androidx.compose.material3.DrawerValue.Closed)
        val scope = rememberCoroutineScope()

        ModalNavigationDrawer(
            drawerState = drawerState,
            drawerContent = {
                ModalDrawerSheet {
                    PlaygroundEntry.Section.entries.forEach { section ->
                        Text(
                            section.label,
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.padding(start = 16.dp, top = 16.dp),
                        )
                        Entries.filter { it.section == section }.forEach { entry ->
                            NavigationDrawerItem(
                                icon = { Icon(entry.icon, contentDescription = null) },
                                label = { Text(entry.label) },
                                selected = entry.slug == activeSlug,
                                onClick = {
                                    activeSlug = entry.slug
                                    scope.launch { drawerState.close() }
                                },
                                modifier = Modifier.padding(horizontal = 8.dp),
                            )
                        }
                    }
                }
            },
        ) {
            Scaffold(
                topBar = {
                    TopAppBar(
                        title = { Text("Playground") },
                        navigationIcon = {
                            IconButton(onClick = onBack) {
                                Icon(Icons.Outlined.ArrowBack, contentDescription = "Back")
                            }
                        },
                        actions = {
                            ThemeControls()
                            IconButton(onClick = { scope.launch { drawerState.open() } }) {
                                Icon(Icons.Outlined.Menu, contentDescription = "Menu")
                            }
                        },
                    )
                },
            ) { padding ->
                Box(modifier = Modifier.padding(padding).fillMaxSize()) {
                    PlaygroundContent(slug = activeSlug)
                }
            }
        }
    }
}

@Composable
private fun PlaygroundContent(slug: String) {
    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        when (slug) {
            PlaygroundSlugs.OVERVIEW -> PlaygroundIndex()
            PlaygroundSlugs.TYPOGRAPHY -> TypographyPage()
            PlaygroundSlugs.COLORS -> ColorsPage()
            PlaygroundSlugs.MOTION -> MotionPage()
            PlaygroundSlugs.COMPONENTS -> ComponentsPage()
            PlaygroundSlugs.FORMS -> FormsPage()
            PlaygroundSlugs.FEEDBACK -> FeedbackPage()
            PlaygroundSlugs.OVERLAYS -> OverlaysPage()
            PlaygroundSlugs.DATA -> DataPage()
            PlaygroundSlugs.PATTERNS -> PatternsPage()
            PlaygroundSlugs.OBSERVABILITY -> ObservabilityPage()
            else -> PlaygroundIndex()
        }
    }
}

@Composable
private fun PlaygroundIndex() {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp), modifier = Modifier.fillMaxWidth()) {
        Text("Playground", style = MaterialTheme.typography.headlineSmall)
        Text(
            "Reference catalog for everything reusable in the app.",
            style = MaterialTheme.typography.bodyLarge,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        PlaygroundEntry.Section.entries.forEach { section ->
            Text(section.label.uppercase(), style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
            Entries.filter { it.section == section && it.slug != PlaygroundSlugs.OVERVIEW }.forEach { entry ->
                Text("• ${entry.label}", style = MaterialTheme.typography.bodyMedium)
            }
        }
    }
}
