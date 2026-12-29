package com.spotifree.app.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey

/**
 * One row per audio file found on the device via MediaStore.
 *
 * [mediaStoreId] is MediaStore's own `_ID` column, which is stable for a given file on a given
 * device, so it doubles as our primary key and lets re-scans upsert instead of duplicating rows.
 *
 * Metadata resolution order (cheapest/most-trustworthy first), reflected by [metadataSource]:
 * 1. Embedded ID3 tags read straight from the file (MediaMetadataRetriever).
 * 2. A guess parsed out of the file name ("Artist - Title.mp3" etc.) when tags are missing.
 * 3. An iTunes Search API match, applied only when it's found once we have network - this is the
 *    only step that ever touches the network; everything else (browsing, search, playback) works
 *    fully offline against this table.
 */
@Entity(tableName = "songs")
data class SongEntity(
    @PrimaryKey val mediaStoreId: Long,
    val contentUriString: String,
    val filePath: String?,
    val fileName: String,
    val durationMs: Long,
    val sizeBytes: Long,
    val dateAddedSec: Long,
    val dateModifiedSec: Long,

    val title: String,
    val artist: String,
    val album: String,
    val trackNumber: Int? = null,
    val year: Int? = null,

    val metadataSource: MetadataSource = MetadataSource.FILENAME_GUESS,
    val enrichmentAttempted: Boolean = false,
    val enrichmentSucceeded: Boolean = false,

    /** Local cache file path for cover art, either extracted from ID3 or downloaded from iTunes. */
    val artworkPath: String? = null,

    val isFavorite: Boolean = false,
    val playCount: Int = 0,
    val lastPlayedAtMs: Long? = null,
)

enum class MetadataSource {
    EMBEDDED_TAGS,
    FILENAME_GUESS,
    ITUNES_MATCH,
}
