package com.spotifree.app.data.remote

import kotlinx.serialization.Serializable

@Serializable
data class ITunesSearchResponse(
    val resultCount: Int = 0,
    val results: List<ITunesTrack> = emptyList(),
)

@Serializable
data class ITunesTrack(
    val trackName: String? = null,
    val artistName: String? = null,
    val collectionName: String? = null,
    val artworkUrl100: String? = null,
    val trackTimeMillis: Long? = null,
    val primaryGenreName: String? = null,
    val releaseDate: String? = null,
) {
    /** iTunes only serves small thumbnails by default; this URL trick asks for a bigger crop. */
    val highResArtworkUrl: String?
        get() = artworkUrl100?.replace("100x100bb", "600x600bb")
}
