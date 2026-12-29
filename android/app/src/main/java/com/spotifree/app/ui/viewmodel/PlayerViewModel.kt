package com.spotifree.app.ui.viewmodel

import androidx.lifecycle.ViewModel
import com.spotifree.app.data.local.SongEntity
import com.spotifree.app.di.AppContainer
import com.spotifree.app.playback.PlayerController
import com.spotifree.app.playback.PlayerUiState
import kotlinx.coroutines.flow.StateFlow

class PlayerViewModel : ViewModel() {

    private val controller: PlayerController = AppContainer.playerController

    val state: StateFlow<PlayerUiState> = controller.state

    fun playQueue(songs: List<SongEntity>, startIndex: Int) = controller.playQueue(songs, startIndex)
    fun togglePlayPause() = controller.togglePlayPause()
    fun skipNext() = controller.skipNext()
    fun skipPrevious() = controller.skipPrevious()
    fun seekTo(positionMs: Long) = controller.seekTo(positionMs)
    fun toggleShuffle() = controller.toggleShuffle()
    fun cycleRepeatMode() = controller.cycleRepeatMode()
}
