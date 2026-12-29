package com.spotifree.app.data.repository

import android.content.Context
import com.spotifree.app.data.local.PlaylistDao
import com.spotifree.app.data.local.PlaylistEntity
import com.spotifree.app.data.local.PlaylistSongCrossRef
import com.spotifree.app.data.local.SongDao
import com.spotifree.app.data.local.SongEntity
import com.spotifree.app.data.local.SpotifreeDatabase
import com.spotifree.app.data.metadata.EnrichmentScheduler
import com.spotifree.app.data.scanner.MediaStoreScanner
import kotlinx.coroutines.flow.Flow

class MusicRepository(
    private val context: Context,
    private val songDao: SongDao,
    private val playlistDao: PlaylistDao,
    private val scanner: MediaStoreScanner,
) {

    val allSongs: Flow<List<SongEntity>> = songDao.observeAll()
    val favorites: Flow<List<SongEntity>> = songDao.observeFavorites()
    val recentlyAdded: Flow<List<SongEntity>> = songDao.observeRecentlyAdded()
    val recentlyPlayed: Flow<List<SongEntity>> = songDao.observeRecentlyPlayed()
    val libraryCount: Flow<Int> = songDao.observeCount()
    val playlists: Flow<List<PlaylistEntity>> = playlistDao.observeAll()

    fun search(query: String): Flow<List<SongEntity>> = songDao.search(query)

    suspend fun getSong(id: Long): SongEntity? = songDao.getById(id)

    /** Rescans MediaStore, upserting new files, dropping ones no longer on disk, then kicks off
     *  background metadata enrichment for anything that still needs it. Safe to call repeatedly. */
    suspend fun refreshLibrary(): Int {
        val scanned = scanner.scan()
        val existingIds = songDao.getAllIds().toSet()
        val scannedIds = scanned.map { it.mediaStoreId }.toSet()

        val newSongs = scanned.filter { it.mediaStoreId !in existingIds }
        if (newSongs.isNotEmpty()) {
            songDao.insertAllIgnoringExisting(newSongs)
        }

        val removedIds = existingIds - scannedIds
        if (removedIds.isNotEmpty()) {
            songDao.deleteByIds(removedIds.toList())
        }

        EnrichmentScheduler.runSoon(context)
        return newSongs.size
    }

    suspend fun toggleFavorite(song: SongEntity) {
        songDao.setFavorite(song.mediaStoreId, !song.isFavorite)
    }

    suspend fun markPlayed(songId: Long) {
        songDao.markPlayed(songId, System.currentTimeMillis())
    }

    // Playlists

    fun songsForPlaylist(playlistId: Long): Flow<List<SongEntity>> =
        playlistDao.observeSongsForPlaylist(playlistId)

    fun songCountForPlaylist(playlistId: Long): Flow<Int> = playlistDao.observeSongCount(playlistId)

    fun coverArtForPlaylist(playlistId: Long): Flow<String?> = playlistDao.observeCoverArt(playlistId)

    suspend fun createPlaylist(name: String, description: String? = null): Long =
        playlistDao.insert(PlaylistEntity(name = name, description = description))

    suspend fun renamePlaylist(playlist: PlaylistEntity, newName: String) {
        playlistDao.update(playlist.copy(name = newName))
    }

    suspend fun deletePlaylist(playlistId: Long) {
        playlistDao.delete(playlistId)
    }

    suspend fun addSongToPlaylist(playlistId: Long, songId: Long) {
        val position = playlistDao.nextPosition(playlistId)
        playlistDao.addSongToPlaylist(PlaylistSongCrossRef(playlistId, songId, position))
    }

    suspend fun removeSongFromPlaylist(playlistId: Long, songId: Long) {
        playlistDao.removeSongFromPlaylist(playlistId, songId)
    }

    companion object {
        @Volatile private var instance: MusicRepository? = null

        fun get(context: Context): MusicRepository =
            instance ?: synchronized(this) {
                instance ?: run {
                    val db = SpotifreeDatabase.get(context)
                    MusicRepository(
                        context = context.applicationContext,
                        songDao = db.songDao(),
                        playlistDao = db.playlistDao(),
                        scanner = MediaStoreScanner(context.applicationContext),
                    ).also { instance = it }
                }
            }
    }
}
