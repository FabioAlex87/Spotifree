# Keep kotlinx.serialization models used for iTunes API responses
-keepattributes *Annotation*, InnerClasses
-keep,includedescriptorclasses class com.spotifree.app.data.remote.**$$serializer { *; }
-keepclassmembers class com.spotifree.app.data.remote.** {
    *** Companion;
}
-keepclasseswithmembers class com.spotifree.app.data.remote.** {
    kotlinx.serialization.KSerializer serializer(...);
}

# Room
-keep class androidx.room.RoomDatabase
