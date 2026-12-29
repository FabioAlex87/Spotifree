package com.spotifree.app.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.LibraryMusic
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LargeTopAppBar
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.spotifree.app.data.local.SongEntity
import com.spotifree.app.ui.components.Artwork
import com.spotifree.app.ui.components.SectionHeader
import com.spotifree.app.ui.viewmodel.LibraryViewModel
import com.spotifree.app.ui.viewmodel.PlayerViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    libraryViewModel: LibraryViewModel,
    playerViewModel: PlayerViewModel,
    onOpenPlaylist: (Long) -> Unit,
) {
    val recentlyAdded by libraryViewModel.recentlyAdded.collectAsState()
    val recentlyPlayed by libraryViewModel.recentlyPlayed.collectAsState()
    val favorites by libraryViewModel.favorites.collectAsState()
    val libraryCount by libraryViewModel.libraryCount.collectAsState()
    val isScanning by libraryViewModel.isScanning.collectAsState()

    Scaffold(
        topBar = {
            LargeTopAppBar(
                title = { Text("Boa audição") },
                actions = {
                    IconButton(onClick = { libraryViewModel.refreshLibrary() }) {
                        if (isScanning) {
                            CircularProgressIndicator(modifier = Modifier.padding(12.dp))
                        } else {
                            Icon(Icons.Filled.Refresh, contentDescription = "Atualizar biblioteca")
                        }
                    }
                },
                colors = TopAppBarDefaults.largeTopAppBarColors(
                    containerColor = MaterialTheme.colorScheme.background,
                ),
            )
        },
    ) { padding ->
        if (libraryCount == 0 && !isScanning) {
            EmptyLibraryState(
                modifier = Modifier.padding(padding).fillMaxSize(),
                onScan = { libraryViewModel.refreshLibrary() },
            )
            return@Scaffold
        }

        Column(modifier = Modifier.fillMaxSize().padding(padding)) {
            if (recentlyPlayed.isNotEmpty()) {
                SectionHeader("Retomar")
                SongCarousel(recentlyPlayed) { songs, index ->
                    playerViewModel.playQueue(songs, index)
                }
            }
            if (favorites.isNotEmpty()) {
                SectionHeader("Gostaste")
                SongCarousel(favorites) { songs, index ->
                    playerViewModel.playQueue(songs, index)
                }
            }
            if (recentlyAdded.isNotEmpty()) {
                SectionHeader("Adicionadas recentemente")
                SongCarousel(recentlyAdded) { songs, index ->
                    playerViewModel.playQueue(songs, index)
                }
            }
        }
    }
}

@Composable
private fun SongCarousel(songs: List<SongEntity>, onPlay: (List<SongEntity>, Int) -> Unit) {
    LazyRow(
        contentPadding = PaddingValues(horizontal = 16.dp),
        horizontalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        itemsIndexed(songs, key = { _, song -> song.mediaStoreId }) { index, song ->
            Column(
                modifier = Modifier
                    .width(140.dp)
                    .padding(bottom = 16.dp)
                    .clickable { onPlay(songs, index) },
            ) {
                Artwork(
                    path = song.artworkPath,
                    size = 140.dp,
                    cornerRadius = 8.dp,
                    modifier = Modifier.padding(bottom = 8.dp),
                )
                Text(
                    text = song.title,
                    style = MaterialTheme.typography.bodyMedium,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Text(
                    text = song.artist,
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }
    }
}

@Composable
private fun EmptyLibraryState(modifier: Modifier = Modifier, onScan: () -> Unit) {
    Column(
        modifier = modifier.padding(32.dp),
        horizontalAlignment = androidx.compose.ui.Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Icon(
            imageVector = Icons.Filled.LibraryMusic,
            contentDescription = null,
            tint = MaterialTheme.colorScheme.primary,
        )
        Spacer(modifier = Modifier.padding(8.dp))
        Text(
            "Ainda não encontrámos músicas",
            style = MaterialTheme.typography.titleMedium,
        )
        Text(
            "Toca para procurar ficheiros MP3 no teu telemóvel.",
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(modifier = Modifier.padding(8.dp))
        Row {
            androidx.compose.material3.Button(onClick = onScan) {
                Text("Procurar músicas")
            }
        }
    }
}
