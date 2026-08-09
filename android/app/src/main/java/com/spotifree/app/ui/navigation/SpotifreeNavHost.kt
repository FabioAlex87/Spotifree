package com.spotifree.app.ui.navigation

import androidx.compose.runtime.Composable
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.navArgument
import com.spotifree.app.ui.screens.AlbumDetailScreen
import com.spotifree.app.ui.screens.ArtistDetailScreen
import com.spotifree.app.ui.screens.HomeScreen
import com.spotifree.app.ui.screens.LibraryScreen
import com.spotifree.app.ui.screens.NowPlayingScreen
import com.spotifree.app.ui.screens.PlaylistDetailScreen
import com.spotifree.app.ui.screens.SearchScreen
import com.spotifree.app.ui.viewmodel.LibraryViewModel
import com.spotifree.app.ui.viewmodel.PlayerViewModel

@Composable
fun SpotifreeNavHost(
    navController: NavHostController,
    libraryViewModel: LibraryViewModel,
    playerViewModel: PlayerViewModel,
) {
    NavHost(navController = navController, startDestination = Destinations.HOME) {
        composable(Destinations.HOME) {
            HomeScreen(
                libraryViewModel = libraryViewModel,
                playerViewModel = playerViewModel,
                onOpenPlaylist = { navController.navigate(Destinations.playlistDetail(it)) },
            )
        }
        composable(Destinations.SEARCH) {
            SearchScreen(libraryViewModel = libraryViewModel, playerViewModel = playerViewModel)
        }
        composable(Destinations.LIBRARY) {
            LibraryScreen(
                libraryViewModel = libraryViewModel,
                playerViewModel = playerViewModel,
                onOpenPlaylist = { navController.navigate(Destinations.playlistDetail(it)) },
                onOpenAlbum = {
                    libraryViewModel.selectAlbum(it)
                    navController.navigate(Destinations.ALBUM_DETAIL)
                },
                onOpenArtist = {
                    libraryViewModel.selectArtist(it)
                    navController.navigate(Destinations.ARTIST_DETAIL)
                },
            )
        }
        composable(
            route = Destinations.PLAYLIST_DETAIL,
            arguments = listOf(navArgument(Destinations.PLAYLIST_DETAIL_ARG) { type = NavType.LongType }),
        ) { backStackEntry ->
            val playlistId = backStackEntry.arguments?.getLong(Destinations.PLAYLIST_DETAIL_ARG) ?: return@composable
            PlaylistDetailScreen(
                playlistId = playlistId,
                libraryViewModel = libraryViewModel,
                playerViewModel = playerViewModel,
                onBack = { navController.popBackStack() },
            )
        }
        composable(Destinations.ALBUM_DETAIL) {
            AlbumDetailScreen(
                libraryViewModel = libraryViewModel,
                playerViewModel = playerViewModel,
                onBack = { navController.popBackStack() },
            )
        }
        composable(Destinations.ARTIST_DETAIL) {
            ArtistDetailScreen(
                libraryViewModel = libraryViewModel,
                playerViewModel = playerViewModel,
                onBack = { navController.popBackStack() },
            )
        }
        composable(Destinations.NOW_PLAYING) {
            NowPlayingScreen(
                playerViewModel = playerViewModel,
                libraryViewModel = libraryViewModel,
                onCollapse = { navController.popBackStack() },
            )
        }
    }
}
