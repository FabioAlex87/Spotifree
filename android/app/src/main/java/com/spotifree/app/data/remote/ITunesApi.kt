package com.spotifree.app.data.remote

import retrofit2.http.GET
import retrofit2.http.Query

/**
 * iTunes Search API - free, no API key required. Used only to enrich local files (better
 * artist/title/album spelling + cover art) when a network is available; never required for
 * playback or browsing.
 * https://performance-partners.apple.com/search-api
 */
interface ITunesApi {
    @GET("search")
    suspend fun search(
        @Query("term") term: String,
        @Query("entity") entity: String = "song",
        @Query("limit") limit: Int = 3,
    ): ITunesSearchResponse
}
