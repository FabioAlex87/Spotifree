package com.spotifree.app.playback

import android.net.Uri
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import com.spotifree.app.data.local.SongEntity
import java.io.File

fun SongEntity.toMediaItem(): MediaItem {
    val artworkUri = artworkPath?.let { Uri.fromFile(File(it)) }
    val metadata = MediaMetadata.Builder()
        .setTitle(title)
        .setArtist(artist)
        .setAlbumTitle(album)
        .apply { artworkUri?.let { setArtworkUri(it) } }
        .build()

    return MediaItem.Builder()
        .setMediaId(mediaStoreId.toString())
        .setUri(contentUriString)
        .setMediaMetadata(metadata)
        .build()
}
