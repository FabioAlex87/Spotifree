package com.spotifree.app.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.spotifree.app.data.local.PlaylistEntity
import com.spotifree.app.data.local.SongEntity
import com.spotifree.app.data.repository.AlbumSummary
import com.spotifree.app.data.repository.ArtistSummary
import com.spotifree.app.data.repository.MusicRepository
import com.spotifree.app.data.repository.toAlbumSummaries
import com.spotifree.app.data.repository.toArtistSummaries
import com.spotifree.app.di.AppContainer
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class LibraryViewModel : ViewModel() {

    private val repository: MusicRepository = AppContainer.repository

    val songs: StateFlow<List<SongEntity>> =
        repository.allSongs.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val favorites: StateFlow<List<SongEntity>> =
        repository.favorites.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val recentlyAdded: StateFlow<List<SongEntity>> =
        repository.recentlyAdded.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val recentlyPlayed: StateFlow<List<SongEntity>> =
        repository.recentlyPlayed.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val libraryCount: StateFlow<Int> =
        repository.libraryCount.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)

    val playlists: StateFlow<List<PlaylistEntity>> =
        repository.playlists.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val albums: StateFlow<List<AlbumSummary>> =
        songs.map { it.toAlbumSummaries() }
            .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val artists: StateFlow<List<ArtistSummary>> =
        songs.map { it.toArtistSummaries() }
            .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    private val _searchQuery = MutableStateFlow("")
    val searchQuery: StateFlow<String> = _searchQuery.asStateFlow()

    val searchResults: StateFlow<List<SongEntity>> = _searchQuery
        .flatMapLatest { query -> if (query.isBlank()) songs else repository.search(query) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    private val _isScanning = MutableStateFlow(false)
    val isScanning: StateFlow<Boolean> = _isScanning.asStateFlow()

    private val _selectedAlbum = MutableStateFlow<AlbumSummary?>(null)
    val selectedAlbum: StateFlow<AlbumSummary?> = _selectedAlbum.asStateFlow()

    private val _selectedArtist = MutableStateFlow<ArtistSummary?>(null)
    val selectedArtist: StateFlow<ArtistSummary?> = _selectedArtist.asStateFlow()

    fun onSearchQueryChanged(query: String) {
        _searchQuery.value = query
    }

    fun selectAlbum(album: AlbumSummary) {
        _selectedAlbum.value = album
    }

    fun selectArtist(artist: ArtistSummary) {
        _selectedArtist.value = artist
    }

    fun refreshLibrary() {
        if (_isScanning.value) return
        viewModelScope.launch {
            _isScanning.value = true
            try {
                repository.refreshLibrary()
            } finally {
                _isScanning.value = false
            }
        }
    }

    fun toggleFavorite(song: SongEntity) {
        viewModelScope.launch { repository.toggleFavorite(song) }
    }

    fun createPlaylist(name: String) {
        if (name.isBlank()) return
        viewModelScope.launch { repository.createPlaylist(name.trim()) }
    }

    fun deletePlaylist(playlistId: Long) {
        viewModelScope.launch { repository.deletePlaylist(playlistId) }
    }

    fun addSongToPlaylist(playlistId: Long, song: SongEntity) {
        viewModelScope.launch { repository.addSongToPlaylist(playlistId, song.mediaStoreId) }
    }

    fun removeSongFromPlaylist(playlistId: Long, song: SongEntity) {
        viewModelScope.launch { repository.removeSongFromPlaylist(playlistId, song.mediaStoreId) }
    }

    fun songsForPlaylist(playlistId: Long) = repository.songsForPlaylist(playlistId)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    fun coverArtForPlaylist(playlistId: Long) = repository.coverArtForPlaylist(playlistId)

    fun songCountForPlaylist(playlistId: Long) = repository.songCountForPlaylist(playlistId)
}
