package io.torchbridge

import android.content.Context
import android.media.AudioManager

object AudioVolume {
    fun percent(context: Context): Int? = runCatching {
        val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
        val max = audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC)
        if (max <= 0) null else ((audio.getStreamVolume(AudioManager.STREAM_MUSIC) * 100f / max).toInt()).coerceIn(0, 100)
    }.getOrNull()

    fun adjust(context: Context, delta: Int): Boolean {
        if (delta !in -1..1 || delta == 0) return false
        return runCatching {
            val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            if (audio.isVolumeFixed) return false
            audio.adjustStreamVolume(AudioManager.STREAM_MUSIC, if (delta > 0) AudioManager.ADJUST_RAISE else AudioManager.ADJUST_LOWER, 0)
        }.isSuccess
    }
}
