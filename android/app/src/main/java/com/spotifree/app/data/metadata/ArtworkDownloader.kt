package com.spotifree.app.data.metadata

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import java.io.File

class ArtworkDownloader(context: Context, private val client: OkHttpClient = OkHttpClient()) {

    private val artworkDir: File = File(context.filesDir, "artwork").apply { mkdirs() }

    /** Downloads [url] and caches it to disk, returning the local path, or null on any failure. */
    suspend fun download(mediaStoreId: Long, url: String): String? = withContext(Dispatchers.IO) {
        val target = File(artworkDir, "itunes_$mediaStoreId.jpg")
        try {
            val request = Request.Builder().url(url).build()
            client.newCall(request).execute().use { response ->
                if (!response.isSuccessful) return@withContext null
                val body = response.body ?: return@withContext null
                target.outputStream().use { out -> body.byteStream().copyTo(out) }
            }
            target.absolutePath
        } catch (e: Exception) {
            null
        }
    }
}
