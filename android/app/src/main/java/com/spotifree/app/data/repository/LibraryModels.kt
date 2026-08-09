package com.spotifree.app.data.repository

import com.spotifree.app.data.local.SongEntity

data class AlbumSummary(
    val name: String,
    val artist: String,
    val artworkPath: String?,
    val songs: List<SongEntity>,
) {
    val songCount: Int get() = songs.size
}

data class ArtistSummary(
    val name: String,
    val artworkPath: String?,
    val songs: List<SongEntity>,
) {
    val songCount: Int get() = songs.size
    val albumCount: Int get() = songs.map { it.album }.distinct().size
}

fun List<SongEntity>.toAlbumSummaries(): List<AlbumSummary> =
    groupBy { it.album to it.artist }
        .map { (key, songs) ->
            AlbumSummary(
                name = key.first,
                artist = key.second,
                artworkPath = songs.firstOrNull { it.artworkPath != null }?.artworkPath,
                songs = songs.sortedBy { it.trackNumber ?: Int.MAX_VALUE },
            )
        }
        .sortedBy { it.name.lowercase() }

fun List<SongEntity>.toArtistSummaries(): List<ArtistSummary> =
    groupBy { it.artist }
        .map { (name, songs) ->
            ArtistSummary(
                name = name,
                artworkPath = songs.firstOrNull { it.artworkPath != null }?.artworkPath,
                songs = songs,
            )
        }
        .sortedBy { it.name.lowercase() }
