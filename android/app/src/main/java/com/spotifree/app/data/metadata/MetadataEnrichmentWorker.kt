package com.spotifree.app.data.metadata

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.spotifree.app.data.local.MetadataSource
import com.spotifree.app.data.local.SongEntity
import com.spotifree.app.data.local.SpotifreeDatabase
import com.spotifree.app.data.remote.NetworkModule
import kotlinx.coroutines.delay
import retrofit2.HttpException
import java.io.IOException

/**
 * Background job that looks up the songs we couldn't confidently tag locally against the iTunes
 * Search API, replacing filename-guessed title/artist/album with the matched track and caching
 * cover art for playback screens. Runs only under a network constraint (see EnrichmentScheduler)
 * and is entirely optional: the library is fully usable offline before and if it never runs.
 */
class MetadataEnrichmentWorker(
    appContext: Context,
    params: WorkerParameters,
) : CoroutineWorker(appContext, params) {

    private val db = SpotifreeDatabase.get(appContext)
    private val api = NetworkModule.iTunesApi
    private val artworkDownloader = ArtworkDownloader(appContext)

    override suspend fun doWork(): Result {
        val batch = db.songDao().getSongsPendingEnrichment(BATCH_SIZE)
        if (batch.isEmpty()) return Result.success()

        for (song in batch) {
            try {
                val query = buildQuery(song)
                if (query.isBlank()) {
                    db.songDao().update(song.copy(enrichmentAttempted = true, enrichmentSucceeded = false))
                    continue
                }

                val response = api.search(query)
                val match = response.results.firstOrNull()
                db.songDao().update(applyMatch(song, match))
                delay(REQUEST_SPACING_MS)
            } catch (e: HttpException) {
                if (e.code() == 403 || e.code() == 429) {
                    // Rate limited - stop this run, everything left unattempted retries next time.
                    return Result.retry()
                }
                db.songDao().update(song.copy(enrichmentAttempted = true, enrichmentSucceeded = false))
            } catch (e: IOException) {
                return Result.retry()
            }
        }

        val remaining = db.songDao().getSongsPendingEnrichment(1)
        return if (remaining.isNotEmpty()) Result.retry() else Result.success()
    }

    private suspend fun applyMatch(
        song: SongEntity,
        match: com.spotifree.app.data.remote.ITunesTrack?,
    ): SongEntity {
        if (match == null) {
            return song.copy(enrichmentAttempted = true, enrichmentSucceeded = false)
        }

        val artworkPath = match.highResArtworkUrl
            ?.let { artworkDownloader.download(song.mediaStoreId, it) }
            ?: song.artworkPath

        // Filename-guessed metadata is low-confidence, so a real match replaces it outright.
        // Embedded-tag metadata is already trustworthy, so we only ever add missing artwork to it.
        return if (song.metadataSource == MetadataSource.FILENAME_GUESS) {
            song.copy(
                title = match.trackName?.takeIf { it.isNotBlank() } ?: song.title,
                artist = match.artistName?.takeIf { it.isNotBlank() } ?: song.artist,
                album = match.collectionName?.takeIf { it.isNotBlank() } ?: song.album,
                artworkPath = artworkPath,
                metadataSource = MetadataSource.ITUNES_MATCH,
                enrichmentAttempted = true,
                enrichmentSucceeded = true,
            )
        } else {
            song.copy(
                artworkPath = artworkPath,
                enrichmentAttempted = true,
                enrichmentSucceeded = true,
            )
        }
    }

    private fun buildQuery(song: SongEntity): String {
        val artist = song.artist.takeIf { it.isNotBlank() && it != "Unknown Artist" }
        val title = song.title.takeIf { it.isNotBlank() }
        return listOfNotNull(artist, title).joinToString(" ")
    }

    companion object {
        private const val BATCH_SIZE = 20
        private const val REQUEST_SPACING_MS = 800L
    }
}
