package com.spotifree.app.data.local

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import kotlinx.coroutines.flow.Flow

@Dao
interface SongDao {

    @Query("SELECT * FROM songs ORDER BY title COLLATE NOCASE ASC")
    fun observeAll(): Flow<List<SongEntity>>

    @Query("SELECT * FROM songs WHERE isFavorite = 1 ORDER BY title COLLATE NOCASE ASC")
    fun observeFavorites(): Flow<List<SongEntity>>

    @Query("SELECT * FROM songs ORDER BY dateAddedSec DESC LIMIT :limit")
    fun observeRecentlyAdded(limit: Int = 20): Flow<List<SongEntity>>

    @Query("SELECT * FROM songs WHERE lastPlayedAtMs IS NOT NULL ORDER BY lastPlayedAtMs DESC LIMIT :limit")
    fun observeRecentlyPlayed(limit: Int = 20): Flow<List<SongEntity>>

    @Query(
        """
        SELECT * FROM songs
        WHERE title LIKE '%' || :query || '%'
           OR artist LIKE '%' || :query || '%'
           OR album LIKE '%' || :query || '%'
        ORDER BY title COLLATE NOCASE ASC
        """
    )
    fun search(query: String): Flow<List<SongEntity>>

    @Query("SELECT * FROM songs WHERE mediaStoreId = :id")
    suspend fun getById(id: Long): SongEntity?

    @Query("SELECT * FROM songs WHERE mediaStoreId IN (:ids)")
    suspend fun getByIds(ids: List<Long>): List<SongEntity>

    @Query("SELECT mediaStoreId FROM songs")
    suspend fun getAllIds(): List<Long>

    @Query("SELECT * FROM songs WHERE enrichmentAttempted = 0 LIMIT :limit")
    suspend fun getSongsPendingEnrichment(limit: Int = 25): List<SongEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(song: SongEntity)

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insertAllIgnoringExisting(songs: List<SongEntity>): List<Long>

    @Update
    suspend fun update(song: SongEntity)

    @Query("UPDATE songs SET isFavorite = :favorite WHERE mediaStoreId = :id")
    suspend fun setFavorite(id: Long, favorite: Boolean)

    @Query(
        """
        UPDATE songs SET playCount = playCount + 1, lastPlayedAtMs = :playedAtMs
        WHERE mediaStoreId = :id
        """
    )
    suspend fun markPlayed(id: Long, playedAtMs: Long)

    @Query("DELETE FROM songs WHERE mediaStoreId IN (:ids)")
    suspend fun deleteByIds(ids: List<Long>)

    @Delete
    suspend fun delete(song: SongEntity)

    @Query("SELECT COUNT(*) FROM songs")
    fun observeCount(): Flow<Int>
}

@Dao
interface PlaylistDao {

    @Query("SELECT * FROM playlists ORDER BY createdAtMs DESC")
    fun observeAll(): Flow<List<PlaylistEntity>>

    @Query("SELECT * FROM playlists WHERE id = :id")
    fun observeById(id: Long): Flow<PlaylistEntity?>

    @Insert
    suspend fun insert(playlist: PlaylistEntity): Long

    @Update
    suspend fun update(playlist: PlaylistEntity)

    @Query("DELETE FROM playlists WHERE id = :id")
    suspend fun delete(id: Long)

    @Query(
        """
        SELECT songs.* FROM songs
        INNER JOIN playlist_song_cross_ref AS ref ON songs.mediaStoreId = ref.songId
        WHERE ref.playlistId = :playlistId
        ORDER BY ref.position ASC
        """
    )
    fun observeSongsForPlaylist(playlistId: Long): Flow<List<SongEntity>>

    @Query("SELECT COALESCE(MAX(position), -1) + 1 FROM playlist_song_cross_ref WHERE playlistId = :playlistId")
    suspend fun nextPosition(playlistId: Long): Int

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun addSongToPlaylist(ref: PlaylistSongCrossRef)

    @Query("DELETE FROM playlist_song_cross_ref WHERE playlistId = :playlistId AND songId = :songId")
    suspend fun removeSongFromPlaylist(playlistId: Long, songId: Long)

    @Query("SELECT COUNT(*) FROM playlist_song_cross_ref WHERE playlistId = :playlistId")
    fun observeSongCount(playlistId: Long): Flow<Int>

    @Query(
        """
        SELECT artworkPath FROM songs
        INNER JOIN playlist_song_cross_ref AS ref ON songs.mediaStoreId = ref.songId
        WHERE ref.playlistId = :playlistId AND artworkPath IS NOT NULL
        ORDER BY ref.position ASC LIMIT 1
        """
    )
    fun observeCoverArt(playlistId: Long): Flow<String?>
}
