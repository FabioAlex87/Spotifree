package com.spotifree.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.foundation.layout.Column
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.LibraryMusic
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.navigation.NavDestination.Companion.hierarchy
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.spotifree.app.di.AppContainer
import com.spotifree.app.ui.components.MiniPlayer
import com.spotifree.app.ui.components.PermissionGate
import com.spotifree.app.ui.navigation.Destinations
import com.spotifree.app.ui.navigation.SpotifreeNavHost
import com.spotifree.app.ui.theme.SpotifreeTheme
import com.spotifree.app.ui.viewmodel.LibraryViewModel
import com.spotifree.app.ui.viewmodel.PlayerViewModel

class MainActivity : ComponentActivity() {

    private val libraryViewModel: LibraryViewModel by viewModels()
    private val playerViewModel: PlayerViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        AppContainer.playerController.connect()

        setContent {
            SpotifreeTheme {
                Surface {
                    PermissionGate(onGranted = { libraryViewModel.refreshLibrary() }) {
                        SpotifreeApp(libraryViewModel, playerViewModel)
                    }
                }
            }
        }
    }
}

private val bottomTabs = listOf(
    Triple(Destinations.HOME, "Início", Icons.Filled.Home),
    Triple(Destinations.SEARCH, "Procurar", Icons.Filled.Search),
    Triple(Destinations.LIBRARY, "Biblioteca", Icons.Filled.LibraryMusic),
)

@Composable
private fun SpotifreeApp(libraryViewModel: LibraryViewModel, playerViewModel: PlayerViewModel) {
    val navController = rememberNavController()
    val backStackEntry by navController.currentBackStackEntryAsState()
    val currentRoute = backStackEntry?.destination?.route
    val playerState by playerViewModel.state.collectAsState()

    Scaffold(
        bottomBar = {
            if (currentRoute != Destinations.NOW_PLAYING) {
                Column {
                    MiniPlayer(
                        state = playerState,
                        onClick = { navController.navigate(Destinations.NOW_PLAYING) },
                        onPlayPause = { playerViewModel.togglePlayPause() },
                        onSkipNext = { playerViewModel.skipNext() },
                    )
                    NavigationBar {
                        bottomTabs.forEach { (route, label, icon) ->
                            val selected = backStackEntry?.destination?.hierarchy?.any { it.route == route } == true
                            NavigationBarItem(
                                selected = selected,
                                onClick = {
                                    navController.navigate(route) {
                                        popUpTo(navController.graph.findStartDestination().id) { saveState = true }
                                        launchSingleTop = true
                                        restoreState = true
                                    }
                                },
                                icon = { Icon(icon, contentDescription = label) },
                                label = { Text(label) },
                            )
                        }
                    }
                }
            }
        },
    ) { padding ->
        Surface(modifier = Modifier.padding(padding)) {
            SpotifreeNavHost(
                navController = navController,
                libraryViewModel = libraryViewModel,
                playerViewModel = playerViewModel,
            )
        }
    }
}
