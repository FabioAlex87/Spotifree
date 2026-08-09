package com.spotifree.app.playback

import android.content.ComponentName
import android.content.Context
import androidx.media3.common.Player
import androidx.media3.session.MediaController
import androidx.media3.session.SessionToken
import com.google.common.util.concurrent.MoreExecutors
import com.spotifree.app.data.local.SongEntity
import com.spotifree.app.data.repository.MusicRepository
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class PlayerUiState(
    val queue: List<SongEntity> = emptyList(),
    val currentIndex: Int = -1,
    val isPlaying: Boolean = false,
    val positionMs: Long = 0L,
    val durationMs: Long = 0L,
    val shuffleEnabled: Boolean = false,
    val repeatMode: Int = Player.REPEAT_MODE_OFF,
    val isConnected: Boolean = false,
) {
    val currentSong: SongEntity? get() = queue.getOrNull(currentIndex)
}

/**
 * Thin wrapper around a [MediaController] connected to [PlaybackService], exposing a Compose
 * friendly [StateFlow] instead of Media3's listener callbacks directly.
 */
class PlayerController(
    private val context: Context,
    private val repository: MusicRepository,
    private val scope: CoroutineScope,
) {
    private var controller: MediaController? = null
    private var positionTicker: Job? = null

    private val _state = MutableStateFlow(PlayerUiState())
    val state: StateFlow<PlayerUiState> = _state.asStateFlow()

    fun connect() {
        if (controller != null) return
        val sessionToken = SessionToken(context, ComponentName(context, PlaybackService::class.java))
        val future = MediaController.Builder(context, sessionToken).buildAsync()
        future.addListener(
            {
                controller = future.get().also { attachListener(it) }
                _state.update { it.copy(isConnected = true) }
            },
            MoreExecutors.directExecutor(),
        )
    }

    fun release() {
        positionTicker?.cancel()
        controller?.release()
        controller = null
    }

    private fun attachListener(mediaController: MediaController) {
        mediaController.addListener(object : Player.Listener {
            override fun onIsPlayingChanged(isPlaying: Boolean) {
                _state.update { it.copy(isPlaying = isPlaying) }
                if (isPlaying) startPositionTicker() else positionTicker?.cancel()
            }

            override fun onMediaItemTransition(mediaItem: androidx.media3.common.MediaItem?, reason: Int) {
                val index = mediaController.currentMediaItemIndex
                _state.update { it.copy(currentIndex = index, positionMs = 0L) }
                _state.value.currentSong?.let { song ->
                    scope.launch { repository.markPlayed(song.mediaStoreId) }
                }
            }

            override fun onShuffleModeEnabledChanged(shuffleModeEnabled: Boolean) {
                _state.update { it.copy(shuffleEnabled = shuffleModeEnabled) }
            }

            override fun onRepeatModeChanged(repeatMode: Int) {
                _state.update { it.copy(repeatMode = repeatMode) }
            }

            override fun onPlaybackStateChanged(playbackState: Int) {
                _state.update { it.copy(durationMs = mediaController.duration.coerceAtLeast(0)) }
            }
        })
    }

    private fun startPositionTicker() {
        positionTicker?.cancel()
        positionTicker = scope.launch {
            while (true) {
                controller?.let { c ->
                    _state.update {
                        it.copy(positionMs = c.currentPosition.coerceAtLeast(0), durationMs = c.duration.coerceAtLeast(0))
                    }
                }
                delay(500)
            }
        }
    }

    /** Replaces the queue and starts playback at [startIndex]. */
    fun playQueue(songs: List<SongEntity>, startIndex: Int) {
        val c = controller ?: return
        _state.update { it.copy(queue = songs, currentIndex = startIndex) }
        c.setMediaItems(songs.map { it.toMediaItem() }, startIndex, 0L)
        c.prepare()
        c.play()
    }

    fun togglePlayPause() {
        val c = controller ?: return
        if (c.isPlaying) c.pause() else c.play()
    }

    fun skipNext() = controller?.seekToNextMediaItem()
    fun skipPrevious() = controller?.seekToPreviousMediaItem()
    fun seekTo(positionMs: Long) {
        controller?.seekTo(positionMs)
        _state.update { it.copy(positionMs = positionMs) }
    }

    fun toggleShuffle() {
        val c = controller ?: return
        c.shuffleModeEnabled = !c.shuffleModeEnabled
    }

    fun cycleRepeatMode() {
        val c = controller ?: return
        c.repeatMode = when (c.repeatMode) {
            Player.REPEAT_MODE_OFF -> Player.REPEAT_MODE_ALL
            Player.REPEAT_MODE_ALL -> Player.REPEAT_MODE_ONE
            else -> Player.REPEAT_MODE_OFF
        }
    }

    fun playSongAt(index: Int) = controller?.seekTo(index, 0L)
}
