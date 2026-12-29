package com.spotifree.app.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.QueueMusic
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.ScrollableTabRow
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.spotifree.app.data.local.PlaylistEntity
import com.spotifree.app.data.repository.AlbumSummary
import com.spotifree.app.data.repository.ArtistSummary
import com.spotifree.app.ui.components.Artwork
import com.spotifree.app.ui.components.SongRow
import com.spotifree.app.ui.viewmodel.LibraryViewModel
import com.spotifree.app.ui.viewmodel.PlayerViewModel

private val tabs = listOf("Músicas", "Playlists", "Álbuns", "Artistas")

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LibraryScreen(
    libraryViewModel: LibraryViewModel,
    playerViewModel: PlayerViewModel,
    onOpenPlaylist: (Long) -> Unit,
    onOpenAlbum: (AlbumSummary) -> Unit,
    onOpenArtist: (ArtistSummary) -> Unit,
) {
    var selectedTab by remember { mutableIntStateOf(0) }
    var showCreatePlaylistDialog by remember { mutableStateOf(false) }

    val songs by libraryViewModel.songs.collectAsState()
    val playlists by libraryViewModel.playlists.collectAsState()
    val albums by libraryViewModel.albums.collectAsState()
    val artists by libraryViewModel.artists.collectAsState()
    val playerState by playerViewModel.state.collectAsState()

    Scaffold(
        topBar = { TopAppBar(title = { Text("A tua biblioteca") }) },
        floatingActionButton = {
            if (selectedTab == 1) {
                FloatingActionButton(onClick = { showCreatePlaylistDialog = true }) {
                    Icon(Icons.Filled.Add, contentDescription = "Nova playlist")
                }
            }
        },
    ) { padding ->
        Column(modifier = Modifier.fillMaxSize().padding(padding)) {
            ScrollableTabRow(selectedTabIndex = selectedTab, edgePadding = 16.dp) {
                tabs.forEachIndexed { index, label ->
                    Tab(
                        selected = selectedTab == index,
                        onClick = { selectedTab = index },
                        text = { Text(label) },
                    )
                }
            }

            when (selectedTab) {
                0 -> SongsTab(songs, playerState.currentSong?.mediaStoreId, playerViewModel, libraryViewModel)
                1 -> PlaylistsTab(playlists, libraryViewModel, onOpenPlaylist)
                2 -> AlbumsTab(albums, onOpenAlbum)
                3 -> ArtistsTab(artists, onOpenArtist)
            }
        }
    }

    if (showCreatePlaylistDialog) {
        CreatePlaylistDialog(
            onDismiss = { showCreatePlaylistDialog = false },
            onCreate = { name ->
                libraryViewModel.createPlaylist(name)
                showCreatePlaylistDialog = false
            },
        )
    }
}

@Composable
private fun SongsTab(
    songs: List<com.spotifree.app.data.local.SongEntity>,
    activeSongId: Long?,
    playerViewModel: PlayerViewModel,
    libraryViewModel: LibraryViewModel,
) {
    LazyColumn {
        items(songs, key = { it.mediaStoreId }) { song ->
            SongRow(
                song = song,
                isActive = song.mediaStoreId == activeSongId,
                onClick = { playerViewModel.playQueue(songs, songs.indexOf(song)) },
                onToggleFavorite = { libraryViewModel.toggleFavorite(song) },
            )
        }
    }
}

@Composable
private fun PlaylistsTab(
    playlists: List<PlaylistEntity>,
    libraryViewModel: LibraryViewModel,
    onOpenPlaylist: (Long) -> Unit,
) {
    LazyColumn {
        items(playlists, key = { it.id }) { playlist ->
            val coverArt by remember(playlist.id) { libraryViewModel.coverArtForPlaylist(playlist.id) }
                .collectAsState(initial = null)
            val songCount by remember(playlist.id) { libraryViewModel.songCountForPlaylist(playlist.id) }
                .collectAsState(initial = 0)

            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { onOpenPlaylist(playlist.id) }
                    .padding(horizontal = 16.dp, vertical = 12.dp),
            ) {
                if (coverArt != null) {
                    Artwork(path = coverArt, size = 48.dp)
                } else {
                    Icon(
                        imageVector = Icons.Filled.QueueMusic,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                Column(modifier = Modifier.padding(start = 16.dp)) {
                    Text(playlist.name, style = MaterialTheme.typography.bodyLarge)
                    Text(
                        "$songCount músicas",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
        if (playlists.isEmpty()) {
            item {
                Text(
                    "Ainda não tens playlists. Toca em + para criar a primeira.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(24.dp),
                )
            }
        }
    }
}

@Composable
private fun AlbumsTab(albums: List<AlbumSummary>, onOpenAlbum: (AlbumSummary) -> Unit) {
    LazyColumn {
        items(albums, key = { it.name + it.artist }) { album ->
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { onOpenAlbum(album) }
                    .padding(horizontal = 16.dp, vertical = 8.dp),
            ) {
                Artwork(path = album.artworkPath, size = 48.dp)
                Column(modifier = Modifier.padding(start = 16.dp)) {
                    Text(album.name, style = MaterialTheme.typography.bodyLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(
                        "${album.artist} · ${album.songCount} músicas",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
        }
    }
}

@Composable
private fun ArtistsTab(artists: List<ArtistSummary>, onOpenArtist: (ArtistSummary) -> Unit) {
    LazyColumn {
        items(artists, key = { it.name }) { artist ->
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { onOpenArtist(artist) }
                    .padding(horizontal = 16.dp, vertical = 8.dp),
            ) {
                Artwork(path = artist.artworkPath, size = 48.dp, cornerRadius = 24.dp)
                Column(modifier = Modifier.padding(start = 16.dp)) {
                    Text(artist.name, style = MaterialTheme.typography.bodyLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(
                        "${artist.songCount} músicas · ${artist.albumCount} álbuns",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
    }
}

@Composable
private fun CreatePlaylistDialog(onDismiss: () -> Unit, onCreate: (String) -> Unit) {
    var name by remember { mutableStateOf("") }
    androidx.compose.material3.AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Nova playlist") },
        text = {
            androidx.compose.material3.OutlinedTextField(
                value = name,
                onValueChange = { name = it },
                label = { Text("Nome") },
                singleLine = true,
            )
        },
        confirmButton = {
            androidx.compose.material3.TextButton(onClick = { onCreate(name) }, enabled = name.isNotBlank()) {
                Text("Criar")
            }
        },
        dismissButton = {
            androidx.compose.material3.TextButton(onClick = onDismiss) { Text("Cancelar") }
        },
    )
}
