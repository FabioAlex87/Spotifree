package com.spotifree.app.data.scanner

data class ParsedFilename(
    val title: String,
    val artist: String?,
    val album: String?,
    val trackNumber: Int?,
)

/**
 * Best-effort extraction of artist/title/album/track number out of a raw audio file name, for the
 * (common, in personal collections) case where ID3 tags are missing or useless ("Track 01",
 * "<unknown>", etc). Handles the file-naming conventions people actually rip/download music with:
 *
 *  - "Artist - Title.mp3"
 *  - "Artist - Album - Title.mp3"
 *  - "01 - Artist - Title.mp3" / "01. Title.mp3" / "01 Title.mp3"
 *  - "Artist_-_Title.mp3" (underscore-separated)
 *  - "Title (Official Video) [Lyrics].mp3" (noise tags stripped)
 *
 * Falls back to folder names ("Music/Artist/Album/01 Title.mp3") when the file name alone doesn't
 * contain a separator, since that's the other extremely common organization scheme.
 */
object FilenameParser {

    private val trackNumberPrefix = Regex("""^\s*\(?(\d{1,3})\)?[\s.\-_]+""")

    private val noiseTagPatterns = listOf(
        Regex("""\[(official\s*(video|audio|music\s*video)?|lyrics?( video)?|mv|hq|hd|explicit)\]""", RegexOption.IGNORE_CASE),
        Regex("""\((official\s*(video|audio|music\s*video)?|lyrics?( video)?|mv|hq|hd)\)""", RegexOption.IGNORE_CASE),
    )

    private val separatorRegex = Regex("""\s*[-–—]\s*""")

    fun parse(displayName: String, parentFolder: String? = null, grandparentFolder: String? = null): ParsedFilename {
        var name = displayName.substringBeforeLast('.').trim()
        name = name.replace('_', ' ')

        var trackNumber: Int? = null
        trackNumberPrefix.find(name)?.let { match ->
            trackNumber = match.groupValues[1].toIntOrNull()
            name = name.removeRange(match.range).trim()
        }

        for (pattern in noiseTagPatterns) {
            name = name.replace(pattern, "").trim()
        }
        name = name.replace(Regex("""\s{2,}"""), " ").trim()

        val parts = name.split(separatorRegex).map { it.trim() }.filter { it.isNotEmpty() }

        val (title, artist, album) = when (parts.size) {
            0 -> Triple(displayName.substringBeforeLast('.'), null, null)
            1 -> Triple(parts[0], null, null)
            2 -> Triple(parts[1], parts[0], null)
            else -> Triple(parts[2], parts[0], parts[1])
        }

        val resolvedArtist = artist ?: grandparentFolder?.takeIf { isUsableFolderHint(it) }
        val resolvedAlbum = album ?: parentFolder?.takeIf { isUsableFolderHint(it) }

        return ParsedFilename(
            title = title.ifBlank { displayName.substringBeforeLast('.') },
            artist = resolvedArtist,
            album = resolvedAlbum,
            trackNumber = trackNumber,
        )
    }

    /** Filters out generic/system folder names ("Music", "Download", "sdcard", ...) as hints. */
    private fun isUsableFolderHint(folder: String): Boolean {
        val generic = setOf(
            "music", "audio", "download", "downloads", "sdcard", "storage",
            "mp3", "songs", "media", "0", "emulated",
        )
        return folder.isNotBlank() && folder.lowercase() !in generic
    }
}
