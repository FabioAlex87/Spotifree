package com.spotifree.app.ui.screens

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.spotifree.app.ui.components.Artwork
import com.spotifree.app.ui.components.SongRow
import com.spotifree.app.ui.viewmodel.LibraryViewModel
import com.spotifree.app.ui.viewmodel.PlayerViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ArtistDetailScreen(libraryViewModel: LibraryViewModel, playerViewModel: PlayerViewModel, onBack: () -> Unit) {
    val artist by libraryViewModel.selectedArtist.collectAsState()
    val playerState by playerViewModel.state.collectAsState()
    val current = artist ?: return

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(current.name) },
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Voltar")
                    }
                },
            )
        },
    ) { padding ->
        LazyColumn(modifier = Modifier.fillMaxSize().padding(padding)) {
            item {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    modifier = Modifier.fillMaxWidth().padding(24.dp),
                ) {
                    Artwork(path = current.artworkPath, size = 160.dp, cornerRadius = 80.dp)
                    Text(
                        current.name,
                        style = MaterialTheme.typography.headlineMedium,
                        modifier = Modifier.padding(top = 16.dp),
                    )
                    Text(
                        "${current.songCount} músicas · ${current.albumCount} álbuns",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Row(modifier = Modifier.padding(top = 16.dp)) {
                        Button(onClick = { playerViewModel.playQueue(current.songs, 0) }) {
                            Icon(Icons.Filled.PlayArrow, contentDescription = null)
                            Text(" Tocar tudo")
                        }
                    }
                }
            }
            items(current.songs, key = { it.mediaStoreId }) { song ->
                SongRow(
                    song = song,
                    isActive = song.mediaStoreId == playerState.currentSong?.mediaStoreId,
                    onClick = { playerViewModel.playQueue(current.songs, current.songs.indexOf(song)) },
                    onToggleFavorite = { libraryViewModel.toggleFavorite(song) },
                )
            }
        }
    }
}
