package com.spotifree.app.ui.navigation

object Destinations {
    const val HOME = "home"
    const val SEARCH = "search"
    const val LIBRARY = "library"
    const val NOW_PLAYING = "now_playing"
    const val ALBUM_DETAIL = "album_detail"
    const val ARTIST_DETAIL = "artist_detail"
    const val PLAYLIST_DETAIL_ARG = "playlistId"
    const val PLAYLIST_DETAIL = "playlist_detail/{$PLAYLIST_DETAIL_ARG}"

    fun playlistDetail(playlistId: Long) = "playlist_detail/$playlistId"
}
