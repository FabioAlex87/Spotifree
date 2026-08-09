package com.spotifree.app.data.local

import androidx.room.TypeConverter

class Converters {
    @TypeConverter
    fun fromMetadataSource(value: MetadataSource): String = value.name

    @TypeConverter
    fun toMetadataSource(value: String): MetadataSource =
        runCatching { MetadataSource.valueOf(value) }.getOrDefault(MetadataSource.FILENAME_GUESS)
}
