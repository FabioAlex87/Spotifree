package com.spotifree.app.di

import android.content.Context
import com.spotifree.app.data.repository.MusicRepository
import com.spotifree.app.playback.PlayerController
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob

/**
 * Minimal hand-rolled service locator - the app is small enough that a DI framework would add
 * more ceremony than it saves. [init] must run once, from [com.spotifree.app.SpotifreeApp].
 */
object AppContainer {

    private lateinit var appContext: Context
    private val appScope = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)

    val repository: MusicRepository by lazy { MusicRepository.get(appContext) }

    val playerController: PlayerController by lazy {
        PlayerController(appContext, repository, appScope)
    }

    fun init(context: Context) {
        appContext = context.applicationContext
    }
}
