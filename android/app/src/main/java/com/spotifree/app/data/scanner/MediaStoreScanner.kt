package com.spotifree.app.data.scanner

import android.content.ContentUris
import android.content.Context
import android.media.MediaMetadataRetriever
import android.os.Build
import android.provider.MediaStore
import android.util.Log
import com.spotifree.app.data.local.MetadataSource
import com.spotifree.app.data.local.SongEntity
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileOutputStream

/**
 * Reads every audio file the OS knows about via MediaStore, and for any file whose ID3 tags are
 * missing or clearly placeholder ("<unknown>", title == raw filename), derives artist/title/album
 * from the file name instead via [FilenameParser]. This is the only step that runs on every scan;
 * it never touches the network - online metadata enrichment happens separately and later.
 */
class MediaStoreScanner(private val context: Context) {

    private val artworkDir: File by lazy {
        File(context.filesDir, "artwork").apply { mkdirs() }
    }

    suspend fun scan(): List<SongEntity> = withContext(Dispatchers.IO) {
        val results = mutableListOf<SongEntity>()

        val collection = MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
        val projection = arrayOf(
            MediaStore.Audio.Media._ID,
            MediaStore.Audio.Media.DISPLAY_NAME,
            MediaStore.Audio.Media.TITLE,
            MediaStore.Audio.Media.ARTIST,
            MediaStore.Audio.Media.ALBUM,
            MediaStore.Audio.Media.DURATION,
            MediaStore.Audio.Media.SIZE,
            MediaStore.Audio.Media.DATE_ADDED,
            MediaStore.Audio.Media.DATE_MODIFIED,
            MediaStore.Audio.Media.DATA,
            MediaStore.Audio.Media.TRACK,
            MediaStore.Audio.Media.YEAR,
        )
        val selection = "${MediaStore.Audio.Media.IS_MUSIC} != 0 AND ${MediaStore.Audio.Media.DURATION} >= 15000"

        context.contentResolver.query(collection, projection, selection, null, null)?.use { cursor ->
            val idCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media._ID)
            val nameCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DISPLAY_NAME)
            val titleCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.TITLE)
            val artistCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ARTIST)
            val albumCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ALBUM)
            val durationCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DURATION)
            val sizeCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.SIZE)
            val dateAddedCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DATE_ADDED)
            val dateModifiedCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DATE_MODIFIED)
            val dataCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DATA)
            val trackCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.TRACK)
            val yearCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.YEAR)

            while (cursor.moveToNext()) {
                try {
                    val id = cursor.getLong(idCol)
                    val displayName = cursor.getString(nameCol) ?: "Unknown ($id).mp3"
                    val rawTitle = cursor.getString(titleCol)
                    val rawArtist = cursor.getString(artistCol)
                    val rawAlbum = cursor.getString(albumCol)
                    val filePath = cursor.getString(dataCol)
                    val contentUri = ContentUris.withAppendedId(collection, id)

                    val nameWithoutExt = displayName.substringBeforeLast('.')
                    val tagsLookUseless = rawArtist.isNullOrBlank() ||
                        rawArtist.equals("<unknown>", ignoreCase = true) ||
                        rawTitle.isNullOrBlank() ||
                        rawTitle.equals(nameWithoutExt, ignoreCase = true)

                    val source: MetadataSource
                    val title: String
                    val artist: String
                    val album: String
                    var trackNumber: Int? = cursor.getInt(trackCol).takeIf { it > 0 }?.let { it % 1000 }

                    if (tagsLookUseless) {
                        val parentFolder = filePath?.let { File(it).parentFile?.name }
                        val grandparentFolder = filePath?.let { File(it).parentFile?.parentFile?.name }
                        val parsed = FilenameParser.parse(displayName, parentFolder, grandparentFolder)
                        source = MetadataSource.FILENAME_GUESS
                        title = parsed.title
                        artist = parsed.artist ?: "Unknown Artist"
                        album = rawAlbum?.takeIf { it.isNotBlank() && !it.equals("<unknown>", true) }
                            ?: parsed.album ?: "Unknown Album"
                        trackNumber = trackNumber ?: parsed.trackNumber
                    } else {
                        source = MetadataSource.EMBEDDED_TAGS
                        title = rawTitle!!.trim()
                        artist = rawArtist!!.trim()
                        album = rawAlbum?.takeIf { it.isNotBlank() }?.trim() ?: "Unknown Album"
                    }

                    val artworkPath = extractEmbeddedArtwork(id, contentUri.toString())

                    results += SongEntity(
                        mediaStoreId = id,
                        contentUriString = contentUri.toString(),
                        filePath = filePath,
                        fileName = displayName,
                        durationMs = cursor.getLong(durationCol),
                        sizeBytes = cursor.getLong(sizeCol),
                        dateAddedSec = cursor.getLong(dateAddedCol),
                        dateModifiedSec = cursor.getLong(dateModifiedCol),
                        title = title,
                        artist = artist,
                        album = album,
                        trackNumber = trackNumber,
                        year = cursor.getInt(yearCol).takeIf { it > 0 },
                        metadataSource = source,
                        artworkPath = artworkPath,
                    )
                } catch (e: Exception) {
                    Log.w(TAG, "Skipping unreadable media row", e)
                }
            }
        }

        results
    }

    private fun extractEmbeddedArtwork(mediaStoreId: Long, contentUri: String): String? {
        val target = File(artworkDir, "embedded_$mediaStoreId.jpg")
        if (target.exists()) return target.absolutePath

        val retriever = MediaMetadataRetriever()
        return try {
            retriever.setDataSource(context, android.net.Uri.parse(contentUri))
            val art = retriever.embeddedPicture ?: return null
            FileOutputStream(target).use { it.write(art) }
            target.absolutePath
        } catch (e: Exception) {
            null
        } finally {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) retriever.close() else retriever.release()
        }
    }

    companion object {
        private const val TAG = "MediaStoreScanner"
    }
}
